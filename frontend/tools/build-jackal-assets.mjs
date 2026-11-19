// Builds the web asset for the Clearpath Jackal 3D viewer (Technology page) from Clearpath's STEP model.
//
// Source: "Download STEP Model Of The Robot" on
//   https://docs.clearpathrobotics.com/docs_robots/outdoor_robots/jackal/integration_jackal/
//   https://cpr-documentation-large-files.s3.us-east-2.amazonaws.com/035611-GEO_1.STEP (27 MB, simplified Jackal J100)
//   The docs site says "© Clearpath Robotics by Rockwell Automation. All rights reserved.": ask Clearpath before
//   public use.
//
// Plus the team's lidar, a Hokuyo UST-10LX with its bracket, on Clearpath's front accessory mount, from Clearpath's
// jackal_description ROS package (BSD-3-Clause licence, https://github.com/jackal/jackal):
//   https://raw.githubusercontent.com/jackal/jackal/noetic-devel/jackal_description/meshes/hokuyo_ust10.stl
//
// Before running, download both files to tools/jackal-source/ (git-ignored): 035611-GEO_1.STEP and hokuyo_ust10.stl.
// Then: yarn build:jackal (the STEP conversion takes about a minute).
//
// Steps: STEP → triangles (occt-import-js, OpenCascade) → drop the parts hidden inside the body (computer, battery,
// motors) → each part: weld → simplify → add the lidar → Z-up → Y-up → robot-model.mjs: stand it on the floor, merge
// the parts with the same look, quantize → meshopt compression; no normals stored.
// Output: public/models/jackal/jackal.glb.
// After a change here, re-render the poster: yarn build, then yarn render:posters (see tools/render-posters.mjs).

import { readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import occtImport from 'occt-import-js'
import * as THREE from 'three'
import { readStl, ready, simplifiedGeometry, writeRobotGlb } from './robot-model.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(root, 'tools/jackal-source/035611-GEO_1.STEP')
const LIDAR = join(root, 'tools/jackal-source/hokuyo_ust10.stl')
// Clearpath's front_mount (jackal.urdf.xacro): 0.12 m ahead of the centre, on the top plate. The STEP model uses the
// same frame as jackal_description (x forward, z up, z = 0 at the bottom of the body), so the lidar goes on top of
// the front accessory plate at x = 0.12, y = 0. The mesh's origin is the bottom of its bracket.
const LIDAR_MOUNT_X = 0.12
const OUT = join(root, 'public/models/jackal')
const OUT_FILE = join(OUT, 'jackal.glb')

// Looks (colour in sRGB). Clearpath's yellow, like the team's Jackal.
const LOOKS = {
  body: { name: 'body', color: '#1c1d1f', metalness: 0.3, roughness: 0.55 },
  plate: { name: 'plate', color: '#3a3d41', metalness: 0.5, roughness: 0.45 },
  yellow: { name: 'yellow', color: '#b87400', metalness: 0.1, roughness: 0.55 }, // darker than the real paint: the viewer's tone mapping lightens it
  rubber: { name: 'rubber', color: '#1a1a1a', metalness: 0, roughness: 0.85 },
  antenna: { name: 'antenna', color: '#141414', metalness: 0.1, roughness: 0.6 },
  metal: { name: 'metal', color: '#9a9da0', metalness: 0.8, roughness: 0.35 },
  detail: { name: 'detail', color: '#2a2b2d', metalness: 0.4, roughness: 0.5 },
  lidar: { name: 'lidar', color: '#2e2f33', metalness: 0.35, roughness: 0.4 },
}

// Size of a part's bounding box in whole millimetres, e.g. '225x60x74' (STEP axes: x forward, y left, z up)
const sizeOf = (box) => {
  const size = box.getSize(new THREE.Vector3())
  return [size.x, size.y, size.z].map((v) => Math.floor(v * 1000)).join('x')
}

// What each part is: its look and how much to simplify it (share of triangles to keep), or null to leave it out.
// Named parts carry their name from the CAD file; the others are told apart by their size.
function classify(name, box) {
  if (/BATTERY|COMPUTER|MOBILITY-CMP2/.test(name)) return null // inside the closed body: never visible
  if (/MOBILITY-CMP1/.test(name)) return { look: LOOKS.rubber, ratio: 0.35 } // wheels
  if (/CHASSIS/.test(name)) return { look: LOOKS.body, ratio: 0.6 }
  if (/TOP-CMP(1|3|4)_/.test(name)) return { look: LOOKS.plate, ratio: 0.6 } // top plate and the two accessory plates
  if (/TOP-CMP(6|7)_/.test(name)) return { look: LOOKS.detail, ratio: 1 }
  if (/TOP-CMP(2|5)_|CHARGE/.test(name)) return { look: LOOKS.metal, ratio: 0.4 } // standoffs, charge port
  if (name) return { look: LOOKS.detail, ratio: 0.4 }

  const size = sizeOf(box)
  if (['225x60x74', '44x427x67'].includes(size)) return { look: LOOKS.yellow, ratio: 1 } // side fenders, front/back bumpers
  if (['14x14x113', '13x13x32'].includes(size)) return { look: LOOKS.antenna, ratio: 0.5 }
  if (['390x64x83', '204x300x76', '22x25x12'].includes(size)) return { look: LOOKS.body, ratio: 0.6 } // lower body panels, corners
  const center = box.getCenter(new THREE.Vector3())
  // Small parts beside the computer, inside the body
  if (center.x > -0.01 && center.x < 0.06 && center.y < -0.1 && center.y > -0.12) return null
  return { look: LOOKS.detail, ratio: 0.3 } // connectors and screws on the back panel
}

async function main() {
  await ready
  const occt = await occtImport()
  console.log('Converting the STEP file (about a minute)…')
  const result = occt.ReadStepFile(new Uint8Array(readFileSync(SOURCE)), {
    linearUnit: 'meter',
    linearDeflectionType: 'bounding_box_ratio',
    linearDeflection: 0.001,
    angularDeflection: 0.5,
  })
  if (!result.success) throw new Error('Could not read the STEP file')

  const zUpToYUp = new THREE.Matrix4().makeRotationX(-Math.PI / 2)
  const groups = new Map()
  let sourceTriangles = 0
  let dropped = 0
  for (const part of result.meshes) {
    const positions = part.attributes.position.array
    const indices = part.index.array
    sourceTriangles += indices.length / 3
    const box = new THREE.Box3().setFromArray(positions)
    const kind = classify(part.name ?? '', box)
    if (!kind) {
      dropped++
      continue
    }
    const geometry = await simplifiedGeometry(positions, indices, { ratio: kind.ratio })
    geometry.applyMatrix4(zUpToYUp)
    if (!groups.has(kind.look)) groups.set(kind.look, [])
    groups.get(kind.look).push(geometry)
  }

  // The lidar, standing on the front accessory plate (TOP-CMP4)
  const frontPlate = result.meshes.find((part) => /TOP-CMP4_/.test(part.name ?? ''))
  if (!frontPlate) throw new Error('Front accessory plate (TOP-CMP4) not found')
  const plateTop = new THREE.Box3().setFromArray(frontPlate.attributes.position.array).max.z
  const lidar = await simplifiedGeometry(readStl(LIDAR).positions, null, { ratio: 1 })
  lidar.applyMatrix4(zUpToYUp.clone().multiply(new THREE.Matrix4().makeTranslation(LIDAR_MOUNT_X, 0, plateTop)))
  groups.set(LOOKS.lidar, [lidar])

  console.log(`Source: ${result.meshes.length} parts, ${sourceTriangles} triangles (${dropped} hidden parts left out), plus the lidar`)
  rmSync(OUT, { recursive: true, force: true })
  await writeRobotGlb(groups, OUT_FILE)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
