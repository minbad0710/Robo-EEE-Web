// The 3D part of RobotViewer: three.js + React Three Fiber, in its own JS chunk (only pages with a viewer download
// it; RobotViewer starts the download early).
// Galaxea R1 model: https://github.com/userguide-galaxea/robot_descriptions (r1_description/, commit 72008ea9).

import { ContactShadows, OrbitControls } from '@react-three/drei'
import { Canvas, useThree, type RootState } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type { RobotModel } from '../../data/robots'
import { fetchModel } from './modelCache'

export type RobotViewerCanvasProps = {
  model: RobotModel
  onReady: () => void
  onError: (error: unknown) => void
}

const FOV = 30
// Default starting view: a 3/4 view from the front, slightly above (radians); a model can set its own (RobotModel.view)
const START_AZIMUTH = -0.5
const START_ELEVATION = 0.12
// Edges sharper than this stay sharp (crisp CAD look); smoother ones are shaded smooth
const CREASE_ANGLE = Math.PI / 6

type LoadedRobot = { robot: THREE.Group; height: number; width: number }

// The .glb is already posed, coloured and standing on y = 0 (tools/build-r1-assets.mjs). It has no normals, to
// keep it small: they're computed here.
async function loadRobot(model: RobotModel): Promise<LoadedRobot> {
  const data = await fetchModel(model.url)
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, '')
  gltf.scene.updateMatrixWorld(true)
  const robot = new THREE.Group()
  gltf.scene.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    robot.add(new THREE.Mesh(creasedNormals(child.geometry, child.matrixWorld, CREASE_ANGLE), child.material))
    child.geometry.dispose()
  })
  const size = new THREE.Box3().setFromObject(robot).getSize(new THREE.Vector3())
  return { robot, height: size.y, width: Math.max(size.x, size.z) }
}

// Same result as three.js' toCreasedNormals, much faster: it walks the index buffer instead of matching vertices by
// position strings (~0.6 s → a few ms for the R1). Each corner gets the average normal of the triangles around its
// vertex that face within `creaseAngle` of its own triangle. Returns a non-indexed geometry with positions in
// `matrix` space (the quantized .glb positions are scaled back to metres).
function creasedNormals(source: THREE.BufferGeometry, matrix: THREE.Matrix4, creaseAngle: number) {
  const attribute = source.getAttribute('position')
  const vertexCount = attribute.count
  const index = source.getIndex()?.array ?? Uint32Array.from({ length: vertexCount }, (_, i) => i)
  const cornerCount = index.length
  const triangleCount = cornerCount / 3

  const positions = new Float32Array(vertexCount * 3)
  const vertex = new THREE.Vector3()
  for (let i = 0; i < vertexCount; i++) vertex.fromBufferAttribute(attribute, i).applyMatrix4(matrix).toArray(positions, i * 3)

  // Unit normal of each triangle
  const faceNormals = new Float32Array(triangleCount * 3)
  for (let t = 0; t < triangleCount; t++) {
    const a = index[t * 3] * 3
    const b = index[t * 3 + 1] * 3
    const c = index[t * 3 + 2] * 3
    const ux = positions[b] - positions[a], uy = positions[b + 1] - positions[a + 1], uz = positions[b + 2] - positions[a + 2]
    const vx = positions[c] - positions[a], vy = positions[c + 1] - positions[a + 1], vz = positions[c + 2] - positions[a + 2]
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const length = Math.hypot(nx, ny, nz) || 1
    faceNormals[t * 3] = nx / length
    faceNormals[t * 3 + 1] = ny / length
    faceNormals[t * 3 + 2] = nz / length
  }

  // The triangles around each vertex: triangles of vertex v are trianglesOf[start[v] .. start[v + 1])
  const start = new Uint32Array(vertexCount + 1)
  for (let k = 0; k < cornerCount; k++) start[index[k] + 1]++
  for (let v = 0; v < vertexCount; v++) start[v + 1] += start[v]
  const next = start.slice(0, vertexCount)
  const trianglesOf = new Uint32Array(cornerCount)
  for (let k = 0; k < cornerCount; k++) trianglesOf[next[index[k]]++] = (k / 3) | 0

  const creaseDot = Math.cos(creaseAngle)
  const outPositions = new Float32Array(cornerCount * 3)
  const outNormals = new Float32Array(cornerCount * 3)
  for (let k = 0; k < cornerCount; k++) {
    const t = ((k / 3) | 0) * 3
    const v = index[k]
    let nx = 0, ny = 0, nz = 0
    for (let j = start[v]; j < start[v + 1]; j++) {
      const f = trianglesOf[j] * 3
      if (faceNormals[f] * faceNormals[t] + faceNormals[f + 1] * faceNormals[t + 1] + faceNormals[f + 2] * faceNormals[t + 2] > creaseDot) {
        nx += faceNormals[f]
        ny += faceNormals[f + 1]
        nz += faceNormals[f + 2]
      }
    }
    const length = Math.hypot(nx, ny, nz) || 1
    outNormals[k * 3] = nx / length
    outNormals[k * 3 + 1] = ny / length
    outNormals[k * 3 + 2] = nz / length
    outPositions[k * 3] = positions[v * 3]
    outPositions[k * 3 + 1] = positions[v * 3 + 1]
    outPositions[k * 3 + 2] = positions[v * 3 + 2]
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(outPositions, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(outNormals, 3))
  return geometry
}

// RoomEnvironment as the scene's reflections: metal materials look black without an environment map
function addEnvironment({ gl, scene }: RootState) {
  const pmrem = new THREE.PMREMGenerator(gl)
  const room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.04).texture
  scene.environmentIntensity = 0.9
  room.dispose()
  pmrem.dispose()
}

function Scene({ model, onReady, onError }: RobotViewerCanvasProps) {
  const [loaded, setLoaded] = useState<LoadedRobot>()
  const { camera, size, invalidate } = useThree()
  // Latest callbacks, without restarting the load when the parent passes new functions
  const callbacks = useRef({ onReady, onError })
  useEffect(() => {
    callbacks.current = { onReady, onError }
  })

  useEffect(() => {
    let cancelled = false
    loadRobot(model).then(
      (result) => {
        if (cancelled) return
        setLoaded(result)
        callbacks.current.onReady()
      },
      (error) => !cancelled && callbacks.current.onError(error),
    )
    return () => {
      cancelled = true
    }
  }, [model])

  // Frame the whole robot: far enough back for its height and its width at the canvas' aspect ratio
  const view = useMemo(() => {
    if (!loaded) return undefined
    const halfFov = THREE.MathUtils.degToRad(FOV / 2)
    const aspect = size.width / size.height
    const fitHeight = (loaded.height * 0.64) / Math.tan(halfFov)
    const fitWidth = (loaded.width * 0.64) / (Math.tan(halfFov) * aspect)
    const distance = Math.max(fitHeight, fitWidth) + loaded.width / 2
    const target = new THREE.Vector3(0, loaded.height * 0.48, 0)
    return { distance, target }
  }, [loaded, size.width, size.height])

  useEffect(() => {
    if (!view) return
    const { distance, target } = view
    const azimuth = model.view?.azimuth ?? START_AZIMUTH
    const elevation = model.view?.elevation ?? START_ELEVATION
    camera.position.set(
      target.x + distance * Math.cos(elevation) * Math.cos(azimuth),
      target.y + distance * Math.sin(elevation),
      target.z + distance * Math.cos(elevation) * Math.sin(azimuth),
    )
    camera.lookAt(target)
    invalidate()
  }, [view, camera, invalidate, model.view])

  if (!loaded || !view) return null

  return (
    <>
      <directionalLight position={[3, 5, 4]} intensity={1.4} />
      <directionalLight position={[-4, 3, -2]} intensity={0.5} />
      <primitive object={loaded.robot} />
      {/* Soft shadow on the floor; drawn once, since the robot doesn't move (the camera orbits around it) */}
      <ContactShadows position={[0, 0.001, 0]} scale={loaded.width * 3} far={loaded.height * 0.6} blur={2.4} opacity={0.55} frames={1} />
      <OrbitControls
        makeDefault
        target={view.target}
        enablePan={false}
        enableDamping
        minDistance={view.distance * 0.45}
        maxDistance={view.distance * 1.5}
        // Never below the floor, never straight down from the top
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2 - 0.04}
      />
    </>
  )
}

// The robot stays still until someone drags or zooms: frames are only drawn when something changes
export default function RobotViewerCanvas({ model, onReady, onError }: RobotViewerCanvasProps) {
  return (
    <Canvas
      className="robot-viewer__canvas"
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ fov: FOV, near: 0.05, far: 50, position: [3, 1.5, 0] }}
      gl={{ alpha: true, antialias: true }}
      onCreated={addEnvironment}
    >
      <Scene model={model} onReady={onReady} onError={onError} />
    </Canvas>
  )
}
