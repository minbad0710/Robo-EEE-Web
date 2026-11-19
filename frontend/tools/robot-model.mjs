// Shared by the robot model builds (build-r1-assets.mjs, build-jackal-assets.mjs): turns posed part geometries into
// one small .glb for RobotViewer.
//   - readStl: a binary STL file's triangles
//   - simplifiedGeometry: weld → simplify (meshoptimizer) one part
//   - writeRobotGlb: stand the robot on the floor (y = 0) centred on the origin, merge the parts with the same look
//     into one mesh with its material, quantize → meshopt compression
// No normals are stored: the viewer computes creased normals on load (fast, see creasedNormals in
// RobotViewerCanvas.tsx). Storing them would make the files ~2.5× bigger, since every crease splits vertices.

import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { Document, Logger, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { meshopt, quantize, simplify, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const ready = Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready])

const quiet = () => new Logger(Logger.Verbosity.WARN)

// Binary STL: 80-byte header, uint32 triangle count, then 50 bytes per triangle (normal, 3 vertices, attribute)
export function readStl(path) {
  const buf = readFileSync(path)
  const count = buf.readUInt32LE(80)
  if (buf.length !== 84 + count * 50) throw new Error(`${path} is not a binary STL`)
  const positions = new Float32Array(count * 9)
  for (let t = 0; t < count; t++) {
    const start = 84 + t * 50 + 12
    for (let i = 0; i < 9; i++) positions[t * 9 + i] = buf.readFloatLE(start + i * 4)
  }
  return { positions, triangles: count, bytes: buf.length }
}

// One part (positions, optional triangle indices) → welded, simplified three.js geometry (indexed, positions only).
// `ratio`: share of triangles to keep; `error`: max deviation allowed, relative to the part's size (0.002 = 0.2%).
export async function simplifiedGeometry(positions, indices, { ratio, error = 0.002 }) {
  const doc = new Document().setLogger(quiet())
  const buffer = doc.createBuffer()
  const prim = doc.createPrimitive().setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer))
  if (indices) prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(indices)).setBuffer(buffer))
  doc.createScene().addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(prim)))
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error }))
  const result = doc.getRoot().listMeshes()[0]?.listPrimitives()[0]
  const geometry = new THREE.BufferGeometry()
  if (!result) return geometry // simplified away entirely
  geometry.setAttribute('position', new THREE.BufferAttribute(result.getAttribute('POSITION').getArray().slice(), 3))
  geometry.setIndex(new THREE.BufferAttribute(result.getIndices().getArray().slice(), 1))
  return geometry
}

const triangles = (prim) => (prim.getIndices()?.getCount() ?? prim.getAttribute('POSITION').getCount()) / 3

// `groups`: Map from a look { name, color (sRGB hex), metalness, roughness } to the posed geometries (Y-up, metres)
// that use it. Writes the .glb and prints a summary.
export async function writeRobotGlb(groups, outFile) {
  await ready
  const parts = [...groups.values()].flat().filter((geometry) => geometry.getIndex()?.count)

  // Stand the robot on the floor (y = 0), centred on the origin
  const box = new THREE.Box3()
  for (const geometry of parts) {
    geometry.computeBoundingBox()
    box.union(geometry.boundingBox)
  }
  const center = box.getCenter(new THREE.Vector3())
  const shift = new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z)

  // One mesh per look. Each part stays welded on its own (indexed), so the viewer's creased normals work per part.
  const doc = new Document().setLogger(quiet())
  const buffer = doc.createBuffer()
  const mesh = doc.createMesh('robot')
  for (const [look, geometries] of groups) {
    const used = geometries.filter((geometry) => geometry.getIndex()?.count)
    if (!used.length) continue
    const merged = mergeGeometries(used.map((geometry) => geometry.applyMatrix4(shift)))
    const color = new THREE.Color(look.color) // converted to linear, as glTF expects
    const material = doc
      .createMaterial(look.name)
      .setBaseColorFactor([color.r, color.g, color.b, 1])
      .setMetallicFactor(look.metalness)
      .setRoughnessFactor(look.roughness)
      .setDoubleSided(true)
    mesh.addPrimitive(
      doc
        .createPrimitive()
        .setMaterial(material)
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(merged.getAttribute('position').array).setBuffer(buffer))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(merged.getIndex().array)).setBuffer(buffer)),
    )
  }
  doc.createScene('robot').addChild(doc.createNode('robot').setMesh(mesh))
  await doc.transform(quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))

  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, await io.writeBinary(doc))

  const prims = mesh.listPrimitives()
  const size = box.getSize(new THREE.Vector3())
  for (const prim of prims) console.log(`  ${prim.getMaterial().getName().padEnd(10)} ${String(triangles(prim)).padStart(7)} triangles`)
  console.log(`${outFile}: ${(statSync(outFile).size / 1024 / 1024).toFixed(2)} MB, ${prims.reduce((n, p) => n + triangles(p), 0)} triangles, ${prims.length} meshes`)
  console.log(`Robot size (m): ${size.x.toFixed(3)} × ${size.y.toFixed(3)} × ${size.z.toFixed(3)} (x × height × z)`)
}
