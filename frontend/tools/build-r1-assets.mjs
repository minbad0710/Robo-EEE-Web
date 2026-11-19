// Builds the web asset for the Galaxea R1 3D viewer (Technology page) from the robot's original URDF + STL files.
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
// Output: one file, public/models/r1/r1.glb, so the browser makes a single request and has little left to do:
//   1. each STL: weld → simplify (meshoptimizer, a ratio per mesh)
//   2. put in place for the display pose (URDF joints, same maths as urdf-loader), Z-up → Y-up
//   3. robot-model.mjs: stand it on the floor, merge the parts with the same look (9 draw calls instead of 34),
//      quantize → meshopt compression; no normals stored
// After a change here, also re-render the poster: yarn build, then yarn render:posters (see tools/render-posters.mjs).

import { readFileSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { readStl, ready, simplifiedGeometry, writeRobotGlb } from './robot-model.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(root, 'tools/r1-source')
const URDF = join(SOURCE, 'urdf/r1_v2_1_0.urdf')
const OUT = join(root, 'public/models/r1')
const OUT_FILE = join(OUT, 'r1.glb')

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

// Display pose: joint values in radians / metres (clamped to the URDF limits); joints not listed stay at 0.
// Arms down by the sides, grippers slightly open.
const POSE = {
  left_arm_joint1: -1.5708,
  right_arm_joint1: 1.5708,
  left_arm_joint2: 0.15,
  right_arm_joint2: 0.15,
  left_arm_joint3: -3.25,
  right_arm_joint3: -3.25,
  left_gripper_finger_joint1: 0.02,
  left_gripper_finger_joint2: 0.02,
  right_gripper_finger_joint1: 0.02,
  right_gripper_finger_joint2: 0.02,
}

// Look of each link (colour in sRGB); links not listed use `graphite`. Graphite/silver body like the real robot.
const graphite = { name: 'graphite', color: '#2c2c2e', metalness: 0.5, roughness: 0.4 }
const silver = { name: 'silver', color: '#a9a9ae', metalness: 0.8, roughness: 0.3 }
const black = { name: 'black', color: '#1f1f21', metalness: 0.4, roughness: 0.5 }
const steer = { name: 'steer', color: '#2a2a2c', metalness: 0.3, roughness: 0.6 }
const rubber = { name: 'rubber', color: '#161616', metalness: 0.1, roughness: 0.8 }
const base = { name: 'base', color: '#6b6b70', metalness: 0.6, roughness: 0.35 }
const chest = { name: 'chest', color: '#b4b4b9', metalness: 0.8, roughness: 0.25 } // chest and shoulders, X logo
const head = { name: 'head', color: '#1b1b1d', metalness: 0.3, roughness: 0.4 } // ZED camera
const camera = { name: 'camera', color: '#1f1f21', metalness: 0.3, roughness: 0.5 } // wrist RealSense cameras
const MATERIALS = {
  base_link: base,
  steer_motor_link1: steer,
  steer_motor_link2: steer,
  steer_motor_link3: steer,
  wheel_motor_link1: rubber,
  wheel_motor_link2: rubber,
  wheel_motor_link3: rubber,
  torso_link4: chest,
  zed_link: head,
  left_arm_link2: silver,
  right_arm_link2: silver,
  left_arm_link3: silver,
  right_arm_link3: silver,
  left_arm_link5: black,
  right_arm_link5: black,
  left_arm_link6: black,
  right_arm_link6: black,
  left_realsense_link: camera,
  right_realsense_link: camera,
  left_gripper_link: black,
  right_gripper_link: black,
  left_gripper_finger_link1: black,
  left_gripper_finger_link2: black,
  right_gripper_finger_link1: black,
  right_gripper_finger_link2: black,
}
const DEFAULT_MATERIAL = graphite

// --- URDF ---------------------------------------------------------------------------------------------------------

const attr = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1]
const tuple = (value, fallback) => (value ? value.trim().split(/\s+/).map(Number) : fallback)
const firstTag = (xml, name) => xml.match(new RegExp(`<${name}\\b[^>]*>`))?.[0]
const blocks = (xml, name) => [...xml.matchAll(new RegExp(`<${name}\\b([^>]*)>([\\s\\S]*?)</${name}>`, 'g'))]

// <origin xyz rpy> as a matrix; rpy applied like urdf-loader (Euler order 'ZYX')
function originMatrix(xml) {
  const tag = firstTag(xml, 'origin') ?? ''
  const [x, y, z] = tuple(attr(tag, 'xyz'), [0, 0, 0])
  const [r, p, yaw] = tuple(attr(tag, 'rpy'), [0, 0, 0])
  const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(r, p, yaw, 'ZYX'))
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), quaternion, new THREE.Vector3(1, 1, 1))
}

function parseUrdf(text) {
  const xml = text.replace(/<!--[\s\S]*?-->/g, '')
  const links = new Map()
  for (const [, attrs, body] of blocks(xml, 'link')) {
    const visuals = blocks(body, 'visual').map(([, , visual]) => {
      const mesh = firstTag(visual, 'mesh')
      if (attr(mesh, 'scale')) throw new Error('Mesh scale is not supported')
      return { matrix: originMatrix(visual), mesh: attr(mesh, 'filename').match(/([\w-]+)\.STL$/)[1] }
    })
    links.set(attr(attrs, 'name'), visuals)
  }
  const joints = blocks(xml, 'joint').map(([, attrs, body]) => {
    const limit = firstTag(body, 'limit') ?? ''
    return {
      name: attr(attrs, 'name'),
      type: attr(attrs, 'type'),
      parent: attr(firstTag(body, 'parent'), 'link'),
      child: attr(firstTag(body, 'child'), 'link'),
      origin: originMatrix(body),
      axis: new THREE.Vector3(...tuple(attr(firstTag(body, 'axis') ?? '', 'xyz'), [1, 0, 0])).normalize(),
      lower: Number(attr(limit, 'lower') ?? 0),
      upper: Number(attr(limit, 'upper') ?? 0),
    }
  })
  return { links, joints }
}

// The joint's own motion for `value`, as urdf-loader does it: revolute/continuous rotate about the axis (revolute
// clamped to its limits), prismatic slides along the axis (clamped), fixed doesn't move
function jointMotion(joint, value) {
  const motion = new THREE.Matrix4()
  if (!value || joint.type === 'fixed') return motion
  const clamped = joint.type === 'continuous' ? value : Math.min(joint.upper, Math.max(joint.lower, value))
  if (joint.type === 'prismatic') return motion.makeTranslation(joint.axis.clone().multiplyScalar(clamped))
  return motion.makeRotationAxis(joint.axis, clamped)
}

// World matrix of every link for the pose, with URDF's Z-up turned into three.js' Y-up
function linkMatrices({ links, joints }, pose) {
  const parentJoint = new Map(joints.map((joint) => [joint.child, joint]))
  const zUpToYUp = new THREE.Matrix4().makeRotationX(-Math.PI / 2)
  const matrices = new Map()
  const matrixOf = (link) => {
    if (matrices.has(link)) return matrices.get(link)
    const joint = parentJoint.get(link)
    const matrix = joint
      ? matrixOf(joint.parent).clone().multiply(joint.origin).multiply(jointMotion(joint, pose[joint.name]))
      : zUpToYUp.clone()
    matrices.set(link, matrix)
    return matrix
  }
  for (const link of links.keys()) matrixOf(link)
  for (const name of Object.keys(pose)) {
    if (!joints.some((joint) => joint.name === name)) throw new Error(`POSE: no joint called ${name}`)
  }
  return matrices
}

// --- Meshes -------------------------------------------------------------------------------------------------------

async function main() {
  await ready
  const urdf = parseUrdf(readFileSync(URDF, 'utf8'))
  const matrices = linkMatrices(urdf, POSE)

  // Every visual, simplified and put in place, grouped by look
  const groups = new Map()
  let sourceBytes = 0
  let sourceTriangles = 0
  const stlFiles = new Set(readdirSync(join(SOURCE, 'meshes')).filter((f) => f.endsWith('.STL')).map((f) => f.replace(/\.STL$/, '')))
  for (const [link, visuals] of urdf.links) {
    for (const visual of visuals) {
      if (!stlFiles.has(visual.mesh)) throw new Error(`Missing mesh ${visual.mesh}.STL`)
      const stl = readStl(join(SOURCE, 'meshes', `${visual.mesh}.STL`))
      sourceBytes += stl.bytes
      sourceTriangles += stl.triangles
      const geometry = await simplifiedGeometry(stl.positions, null, { ratio: RATIOS[visual.mesh] ?? DEFAULT_RATIO, error: MAX_ERROR })
      geometry.applyMatrix4(matrices.get(link).clone().multiply(visual.matrix))
      const look = MATERIALS[link] ?? DEFAULT_MATERIAL
      if (!groups.has(look)) groups.set(look, [])
      groups.get(look).push(geometry)
    }
  }

  console.log(`Source: ${(sourceBytes / 1024 / 1024).toFixed(2)} MB, ${sourceTriangles} triangles`)
  rmSync(OUT, { recursive: true, force: true })
  await writeRobotGlb(groups, OUT_FILE)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
