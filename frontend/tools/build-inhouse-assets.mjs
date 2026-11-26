// Builds the web asset for the in-house robot's 3D viewer (Technology page) from the team's SolidWorks assembly.
//
// Source: robo_main.STEP (~470 MB, SolidWorks 2025 export), the team's own CAD. It's too big for occt-import-js
// (used for the Jackal), so it goes through two steps:
//   1. tools/step-to-parts.py (Python + native OpenCascade, `python -m pip install cadquery-ocp`) turns the STEP file
//      into triangles per part instance: tools/inhouse-source/robo_main.parts.json + .bin. Slow (minutes), so it only
//      runs again when the STEP file is newer than its output.
//   2. This script sorts the parts into looks by name, leaves out the electronics inside the body, simplifies each
//      part, turns it upright and writes public/models/inhouse/inhouse.glb (robot-model.mjs: standing on the floor,
//      parts with the same look merged, quantized, meshopt-compressed, no normals stored).
//
// Put the STEP file at tools/inhouse-source/robo_main.STEP (git-ignored) or at the repo root (also git-ignored), then
// (without it, the last conversion in tools/inhouse-source/ is reused):
//   yarn build:inhouse      (set PYTHON=path/to/python if `python` isn't the one with cadquery-ocp)
// After a change here, re-render the poster: yarn build, then yarn render:posters (see tools/render-posters.mjs).

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { ready, simplifiedGeometry, writeRobotGlb } from './robot-model.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = [join(root, 'tools/inhouse-source/robo_main.STEP'), join(root, '../robo_main.STEP')].find(existsSync)
const PARTS = join(root, 'tools/inhouse-source/robo_main.parts')
const OUT = join(root, 'public/models/inhouse')
const OUT_FILE = join(OUT, 'inhouse.glb')

// This assembly is modelled Z-up (its 1.58 m height runs along z), so it's turned to three.js' Y-up. Use 'y' for a
// Y-up assembly (SolidWorks' default).
const UP_AXIS = 'z'

// Looks (colour in sRGB), matching the team's SolidWorks render. The colours the designers set in the parts
// (*.SLDPRT appearances, read from the files' moVisualProperties records) are used as is: black HDPE body panels,
// #94b3c4 printed covers and mounts, a white logo and a stainless-steel lifter connector. Parts left uncoloured keep
// SolidWorks' default #cad1ee, as in the render: the aluminium frame and lifter, the OpenArm arms, the mecanum
// wheels and motors. The screen's glass is black in the render (a face colour the parts' records don't carry), and
// the cameras and lidar are dark, as in the render. The CAD colours are set a little darker here because the
// viewer's lighting (and its tone mapping) shows colours lighter than SolidWorks does, e.g. #7f9cac renders close
// to the #94b3c4 of the CAD.
const LOOKS = {
  hdpe: { name: 'hdpe', color: '#3c3f41', metalness: 0, roughness: 0.7 }, // CAD: high density polyethylene, dark grey
  printed: { name: 'printed', color: '#7f9cac', metalness: 0.05, roughness: 0.55 }, // CAD: colour #94b3c4
  logo: { name: 'logo', color: '#ffffff', metalness: 0.05, roughness: 0.4 }, // CAD: colour #ffffff
  stainless: { name: 'stainless', color: '#c6c1bc', metalness: 0.9, roughness: 0.3 }, // CAD: satin stainless steel
  cadDefault: { name: 'cadDefault', color: '#a3a8bd', metalness: 0.3, roughness: 0.45 }, // CAD: SolidWorks default #cad1ee
  screen: { name: 'screen', color: '#08090a', metalness: 0.1, roughness: 0.15 }, // render: black glass
  device: { name: 'device', color: '#1b1c1f', metalness: 0.3, roughness: 0.45 }, // render: dark cameras, lidar
}

// Body panels and printed parts, by part name as in the CAD
const HDPE_PARTS = /^(front_plate|front_side_plate|front_top_plate_final|rear_plate|side_plate_final|bar_left_plate|bar_right_plate)$/
// The covers and mounts coloured #94b3c4 in the CAD, plus wheel_cover and bar_top_cover, left at the default colour
// but shown in the same printed colour so all the covers match
const PRINTED_PARTS =
  /^(arm_box_upper_cover|bar_body_cover|bottom_left_cover|bottom_right_cover|tower_upper_cover|lidar_mount|D455_hinge|D455_mount|wheel_cover|bar_top_cover)$/

// What a part is, from the names along its assembly path (e.g. robo_main / left_wheel / DC_motor): its look and the
// share of triangles to keep, or null to leave it out (the electronics shelves L1–L3 and the fans, inside the body).
// The big detailed parts (OpenArm, wheels, screen, cameras) are cut hardest.
function classify(path) {
  const names = path.slice(1).join(' / ')
  const leaf = path.at(-1) ?? ''
  if (/(^|\/ )L[123]_|fan_subassembly/.test(names)) return null
  if (HDPE_PARTS.test(leaf)) return { look: LOOKS.hdpe, ratio: 0.4 }
  if (PRINTED_PARTS.test(leaf)) return { look: LOOKS.printed, ratio: 0.4 }
  if (/^logo$/.test(leaf)) return { look: LOOKS.logo, ratio: 0.3 }
  if (/arm_lifter_connector/.test(leaf)) return { look: LOOKS.stainless, ratio: 0.4 }
  if (/Display|DFR0506/i.test(names)) return { look: LOOKS.screen, ratio: 0.08 }
  if (/aluminium_extrusion|HST12/i.test(names)) return { look: LOOKS.cadDefault, ratio: 0.2 }
  if (/OpenArm/i.test(names)) return { look: LOOKS.cadDefault, ratio: 0.08 }
  if (/ZED2i|D455|lidar/i.test(leaf)) return { look: LOOKS.device, ratio: 0.12 }
  if (/wheel$/i.test(leaf)) return { look: LOOKS.cadDefault, ratio: 0.15 }
  if (/DC_motor|coupling|motor_bracket|hinge|latch/i.test(leaf)) return { look: LOOKS.cadDefault, ratio: 0.3 }
  console.warn(`  no look for ${names}: shown in the CAD default colour`)
  return { look: LOOKS.cadDefault, ratio: 0.3 }
}

// Converts the STEP file when needed. Without the STEP file, the last conversion (tools/inhouse-source/
// robo_main.parts.*) is used, so the colours and simplification can still be changed after the CAD is removed.
function convertStep() {
  const converted = existsSync(`${PARTS}.json`) && existsSync(`${PARTS}.bin`)
  if (!SOURCE) {
    if (converted) return console.log('robo_main.STEP not found: using the last conversion (tools/inhouse-source/robo_main.parts.*)')
    throw new Error('robo_main.STEP not found: put it in tools/inhouse-source/ or at the repo root')
  }
  if (converted && statSync(`${PARTS}.json`).mtimeMs > statSync(SOURCE).mtimeMs) return
  console.log('Converting the STEP file with OpenCascade (several minutes)…')
  const python = process.env.PYTHON ?? 'python'
  const result = spawnSync(python, [join(root, 'tools/step-to-parts.py'), SOURCE, PARTS], { stdio: 'inherit' })
  if (result.status !== 0) throw new Error('step-to-parts.py failed (is cadquery-ocp installed? See the comment at the top)')
}

async function main() {
  await ready
  convertStep()
  const index = JSON.parse(readFileSync(`${PARTS}.json`, 'utf8'))
  const bin = readFileSync(`${PARTS}.bin`)
  const positions = new Float32Array(bin.buffer, bin.byteOffset, index.vertexCount * 3)
  const indices = new Uint32Array(bin.buffer, bin.byteOffset + index.vertexCount * 12, index.indexCount)

  const toYUp = UP_AXIS === 'z' ? new THREE.Matrix4().makeRotationX(-Math.PI / 2) : new THREE.Matrix4()
  const groups = new Map()
  const counts = { kept: 0, dropped: 0, sourceTriangles: 0 }
  for (const part of index.parts) {
    counts.sourceTriangles += part.indexCount / 3
    const kind = classify(part.path)
    if (!kind) {
      counts.dropped++
      continue
    }
    counts.kept++
    const partPositions = positions.subarray(part.firstVertex * 3, (part.firstVertex + part.vertexCount) * 3)
    const partIndices = indices.subarray(part.firstIndex, part.firstIndex + part.indexCount)
    const geometry = await simplifiedGeometry(partPositions, partIndices, { ratio: kind.ratio })
    geometry.applyMatrix4(toYUp)
    if (!groups.has(kind.look)) groups.set(kind.look, [])
    groups.get(kind.look).push(geometry)
  }

  console.log(`Source: ${index.parts.length} parts, ${counts.sourceTriangles} triangles (${counts.dropped} parts inside the body left out)`)
  rmSync(OUT, { recursive: true, force: true })
  await writeRobotGlb(groups, OUT_FILE)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
