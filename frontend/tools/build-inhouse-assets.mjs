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
// Put the STEP file at tools/inhouse-source/robo_main.STEP (git-ignored) or at the repo root (also git-ignored), then:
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

// Looks (colour in sRGB)
const LOOKS = {
  frame: { name: 'frame', color: '#b9bdc3', metalness: 0.85, roughness: 0.35 }, // 2020 aluminium extrusions
  panel: { name: 'panel', color: '#e7e8ea', metalness: 0.1, roughness: 0.5 }, // body plates and covers
  dark: { name: 'dark', color: '#2a2b2e', metalness: 0.3, roughness: 0.55 }, // dark covers and brackets
  metal: { name: 'metal', color: '#8d9095', metalness: 0.8, roughness: 0.35 }, // motors, couplings, hinges
  rubber: { name: 'rubber', color: '#1a1a1a', metalness: 0, roughness: 0.85 }, // wheels
  arm: { name: 'arm', color: '#d8d9dc', metalness: 0.25, roughness: 0.4 }, // OpenArm links
  device: { name: 'device', color: '#1b1c1f', metalness: 0.3, roughness: 0.45 }, // cameras, lidar, screen
  accent: { name: 'accent', color: '#00b8c4', metalness: 0.2, roughness: 0.45 }, // team logo, in the brand cyan
}

// What a part is, from the names along its assembly path (e.g. robo_main / left_wheel / DC_motor): its look and the
// share of triangles to keep, or null to leave it out (the electronics shelves L1–L3 and the fans, inside the body).
// The big detailed parts (OpenArm, wheels, screen, cameras) are cut hardest.
function classify(path) {
  const names = path.slice(1).join(' / ')
  const leaf = path.at(-1) ?? ''
  if (/(^|\/ )L[123]_|fan_subassembly/.test(names)) return null
  if (/logo/i.test(leaf)) return { look: LOOKS.accent, ratio: 0.3 }
  if (/aluminium_extrusion|HST12/i.test(names)) return { look: LOOKS.frame, ratio: 0.2 }
  if (/OpenArm/i.test(names)) return { look: LOOKS.arm, ratio: 0.08 }
  if (/Display|DFR0506/i.test(names)) return { look: LOOKS.device, ratio: 0.08 }
  if (/ZED2i|D455(?!_(hinge|mount))|lidar(?!_mount)/i.test(names)) return { look: LOOKS.device, ratio: 0.12 }
  if (/wheel/i.test(leaf) && !/cover/i.test(leaf)) return { look: LOOKS.rubber, ratio: 0.15 }
  if (/DC_motor|coupling|motor_bracket|hinge|latch/i.test(names)) return { look: LOOKS.metal, ratio: 0.3 }
  if (/wheel_cover|bottom_.*_cover|bar_body_cover|_mount|connector/i.test(leaf)) return { look: LOOKS.dark, ratio: 0.4 }
  return { look: LOOKS.panel, ratio: 0.4 }
}

function convertStep() {
  if (!SOURCE) throw new Error('robo_main.STEP not found: put it in tools/inhouse-source/ or at the repo root')
  const fresh = existsSync(`${PARTS}.json`) && statSync(`${PARTS}.json`).mtimeMs > statSync(SOURCE).mtimeMs
  if (fresh) return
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
