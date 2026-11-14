// Builds the web assets for the Galaxea R1 3D viewer (Technology page) from the robot's original URDF + STL files.
//
// Source: https://github.com/userguide-galaxea/robot_descriptions, folder r1_description/,
//         commit 72008ea950a4c9258387d30821a7d8d8a2b588ca (the repo has no LICENSE file: ask Galaxea before public use).
//
// Before running, put that folder at tools/r1-source/ (git-ignored, 32 MB), e.g.:
//   git clone --filter=blob:none --no-checkout --sparse https://github.com/userguide-galaxea/robot_descriptions.git tmp
//   cd tmp && git sparse-checkout set r1_description && git checkout 72008ea950a4c9258387d30821a7d8d8a2b588ca
//   then copy tmp/r1_description to tools/r1-source
// Then: yarn build:r1
//
// For each STL: weld → simplify (meshoptimizer, a ratio per mesh) → quantize → meshopt compression, written to
// public/models/r1/meshes/<link>.glb. No normals are stored: the viewer computes them on load (creased, for a
// crisp CAD look), which also keeps the files small. A trimmed URDF (visuals only, relative .glb paths) goes to
// public/models/r1/r1.urdf.

import { readdirSync, readFileSync, mkdirSync, writeFileSync, rmSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Document, Logger, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { meshopt, quantize, simplify, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(root, 'tools/r1-source')
const OUT = join(root, 'public/models/r1')
// Relative to the URDF: urdf-loader prefixes mesh paths with the URDF's folder, giving /models/r1/meshes/<link>.glb
const URL_PREFIX = 'meshes/'

// Share of triangles to keep per mesh. The big CAD meshes (base, upper arms, forearms) are cut hard; small
// detailed parts (chest with the X logo, grippers, wrist joints) are kept close to the original.
const DEFAULT_RATIO = 0.35
const RATIOS = {
  base_link: 0.1,
  left_arm_link1: 0.1,
  right_arm_link1: 0.1,
  left_arm_link3: 0.15,
  right_arm_link3: 0.15,
  torso_link1: 0.2,
  torso_link2: 0.25,
  torso_link3: 0.25,
  left_arm_base_link: 0.25,
  right_arm_base_link: 0.25,
  left_arm_link2: 0.25,
  right_arm_link2: 0.25,
  left_realsense_link: 0.25,
  right_realsense_link: 0.25,
  wheel_motor_link1: 0.2,
  wheel_motor_link2: 0.2,
  wheel_motor_link3: 0.2,
  torso_link4: 0.85,
  left_arm_link4: 0.45,
  right_arm_link4: 0.45,
  left_arm_link5: 0.45,
  right_arm_link5: 0.45,
  left_arm_link6: 1,
  right_arm_link6: 1,
  left_gripper_link: 0.6,
  right_gripper_link: 0.6,
  left_gripper_finger_link1: 0.4,
  left_gripper_finger_link2: 0.4,
  right_gripper_finger_link1: 0.4,
  right_gripper_finger_link2: 0.4,
}
// Max deviation simplification may introduce, relative to each mesh's size (0.002 = 0.2%)
const MAX_ERROR = 0.002

// Binary STL: 80-byte header, uint32 triangle count, then 50 bytes per triangle (normal, 3 vertices, attribute)
function readStl(path) {
  const buf = readFileSync(path)
  const count = buf.readUInt32LE(80)
  if (buf.length !== 84 + count * 50) throw new Error(`${path} is not a binary STL`)
  const positions = new Float32Array(count * 9)
  for (let t = 0; t < count; t++) {
    const base = 84 + t * 50 + 12
    for (let i = 0; i < 9; i++) positions[t * 9 + i] = buf.readFloatLE(base + i * 4)
  }
  return { positions, triangles: count, bytes: buf.length }
}

function stlToDocument(positions) {
  const doc = new Document().setLogger(new Logger(Logger.Verbosity.WARN))
  const buffer = doc.createBuffer()
  const position = doc.createAccessor().setType('VEC3').setArray(positions).setBuffer(buffer)
  const prim = doc.createPrimitive().setAttribute('POSITION', position)
  const mesh = doc.createMesh().addPrimitive(prim)
  doc.createScene().addChild(doc.createNode().setMesh(mesh))
  return doc
}

const triangleCount = (doc) =>
  doc
    .getRoot()
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((n, p) => n + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0)

async function main() {
  await MeshoptEncoder.ready
  await MeshoptDecoder.ready
  await MeshoptSimplifier.ready
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })

  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(join(OUT, 'meshes'), { recursive: true })

  const rows = []
  for (const file of readdirSync(join(SOURCE, 'meshes')).filter((f) => f.endsWith('.STL')).sort()) {
    const link = file.replace(/\.STL$/, '')
    const stl = readStl(join(SOURCE, 'meshes', file))
    const doc = stlToDocument(stl.positions)
    const ratio = RATIOS[link] ?? DEFAULT_RATIO
    await doc.transform(
      weld(),
      simplify({ simplifier: MeshoptSimplifier, ratio, error: MAX_ERROR }),
      quantize(),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    )
    const glb = await io.writeBinary(doc)
    writeFileSync(join(OUT, 'meshes', `${link}.glb`), glb)
    rows.push({ link, ratio, beforeBytes: stl.bytes, beforeTris: stl.triangles, afterBytes: glb.byteLength, afterTris: triangleCount(doc) })
  }

  // URDF for the web: .glb paths, visuals only (collision and inertial blocks are only used by simulators)
  const urdf = readFileSync(join(SOURCE, 'urdf/r1_v2_1_0.urdf'), 'utf8')
    .replace(/package:\/\/r1_description\/meshes\/([\w-]+)\.STL/g, `${URL_PREFIX}$1.glb`)
    .replace(/\s*<collision>[\s\S]*?<\/collision>/g, '')
    .replace(/\s*<inertial>[\s\S]*?<\/inertial>/g, '')
  writeFileSync(join(OUT, 'r1.urdf'), urdf)

  const kb = (b) => (b / 1024).toFixed(0).padStart(6) + ' KB'
  const sum = (key) => rows.reduce((n, r) => n + r[key], 0)
  console.log('link'.padEnd(28), 'ratio', '   before'.padStart(10), '  tris', '    after'.padStart(10), '  tris')
  for (const r of rows) {
    console.log(r.link.padEnd(28), String(r.ratio).padEnd(5), kb(r.beforeBytes), String(r.beforeTris).padStart(7), kb(r.afterBytes), String(r.afterTris).padStart(6))
  }
  const urdfBytes = statSync(join(OUT, 'r1.urdf')).size
  console.log('-'.repeat(78))
  console.log('TOTAL meshes'.padEnd(34), kb(sum('beforeBytes')), String(sum('beforeTris')).padStart(7), kb(sum('afterBytes')), String(sum('afterTris')).padStart(6))
  console.log(`r1.urdf: ${kb(urdf.length)} (source ${kb(statSync(join(SOURCE, 'urdf/r1_v2_1_0.urdf')).size)})`)
  const total = sum('afterBytes') + urdfBytes
  console.log(`public/models/r1 total: ${(total / 1024 / 1024).toFixed(2)} MB (budget 4 MB), ${sum('afterTris')} triangles (budget ~150k)`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
