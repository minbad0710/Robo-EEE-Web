// The 3D part of RobotViewer: three.js + React Three Fiber. Loaded lazily (its own JS chunk), so three.js is only
// downloaded when a viewer is about to scroll into view.
// Galaxea R1 model: https://github.com/userguide-galaxea/robot_descriptions (r1_description/, commit 72008ea9).

import { ContactShadows, OrbitControls } from '@react-three/drei'
import { Canvas, useThree, type RootState } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import URDFLoader, { type URDFRobot } from 'urdf-loader'
import type { RobotMaterial, RobotModel } from '../../data/robots'

export type RobotViewerCanvasProps = {
  model: RobotModel
  // In or near the viewport: off-screen, nothing is drawn
  active: boolean
  autoRotate: boolean
  onReady: () => void
  onError: (error: unknown) => void
}

const FOV = 30
// Starting view: a 3/4 view from the front, slightly above (radians)
const START_AZIMUTH = -0.5
const START_ELEVATION = 0.12

type LoadedRobot = { robot: URDFRobot; height: number; width: number }

// Loads the URDF and its meshes, keeping the link/joint structure so the joints can be posed
function loadRobot(model: RobotModel): Promise<LoadedRobot> {
  return new Promise((resolve, reject) => {
    const manager = new THREE.LoadingManager()
    const gltfLoader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder)
    const urdfLoader = new URDFLoader(manager)
    let robot: URDFRobot | undefined
    let failed = false

    urdfLoader.loadMeshCb = (path, _manager, _material, done) => {
      gltfLoader.load(
        path,
        (gltf) => {
          // The .glb files have no normals (smaller files): creased normals give the crisp CAD look
          gltf.scene.traverse((child) => {
            if (child instanceof THREE.Mesh) child.geometry = toCreasedNormals(child.geometry, Math.PI / 6)
          })
          done(gltf.scene)
        },
        undefined,
        (error) => {
          failed = true
          reject(error)
        },
      )
    }

    manager.onError = (url) => {
      failed = true
      reject(new Error(`Could not load ${url}`))
    }
    manager.onLoad = () => {
      if (failed || !robot) return
      for (const [joint, value] of Object.entries(model.pose)) robot.setJointValue(joint, value)
      applyMaterials(robot, model)

      // URDF is Z-up, three.js is Y-up
      robot.rotation.x = -Math.PI / 2
      robot.updateMatrixWorld(true)
      // Stand it on the floor (y = 0), centred on the origin
      const box = new THREE.Box3().setFromObject(robot)
      const center = box.getCenter(new THREE.Vector3())
      robot.position.set(-center.x, -box.min.y, -center.z)
      const size = box.getSize(new THREE.Vector3())
      resolve({ robot, height: size.y, width: Math.max(size.x, size.z) })
    }

    urdfLoader.load(model.urdfUrl, (loaded) => (robot = loaded), undefined, (error) => {
      failed = true
      reject(error)
    })
  })
}

function applyMaterials(robot: URDFRobot, model: RobotModel) {
  const cache = new Map<RobotMaterial, THREE.MeshStandardMaterial>()
  const materialFor = (spec: RobotMaterial) => {
    if (!cache.has(spec)) cache.set(spec, new THREE.MeshStandardMaterial({ ...spec, side: THREE.DoubleSide }))
    return cache.get(spec)!
  }
  for (const [name, link] of Object.entries(robot.links)) {
    const material = materialFor(model.materials[name] ?? model.defaultMaterial)
    // Only this link's own meshes (its visuals), not the links further down the chain
    for (const child of link.children) {
      if (!('isURDFVisual' in child)) continue
      child.traverse((object) => {
        if (object instanceof THREE.Mesh) object.material = material
      })
    }
  }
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

type SceneProps = Omit<RobotViewerCanvasProps, 'active'> & { onInteract: () => void }

function Scene({ model, autoRotate, onReady, onError, onInteract }: SceneProps) {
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
    camera.position.set(
      target.x + distance * Math.cos(START_ELEVATION) * Math.cos(START_AZIMUTH),
      target.y + distance * Math.sin(START_ELEVATION),
      target.z + distance * Math.cos(START_ELEVATION) * Math.sin(START_AZIMUTH),
    )
    camera.lookAt(target)
    invalidate()
  }, [view, camera, invalidate])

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
        autoRotate={autoRotate}
        autoRotateSpeed={1.2}
        onStart={onInteract}
      />
    </>
  )
}

export default function RobotViewerCanvas({ model, active, autoRotate, onReady, onError }: RobotViewerCanvasProps) {
  const [interacted, setInteracted] = useState(false)
  const rotating = autoRotate && !interacted
  return (
    <Canvas
      className="robot-viewer__canvas"
      // Draw continuously only while it auto-rotates on screen; otherwise only after an interaction or change
      frameloop={active && rotating ? 'always' : 'demand'}
      dpr={[1, 1.5]}
      camera={{ fov: FOV, near: 0.05, far: 50, position: [3, 1.5, 0] }}
      gl={{ alpha: true, antialias: true }}
      onCreated={addEnvironment}
    >
      <Scene model={model} autoRotate={rotating} onReady={onReady} onError={onError} onInteract={() => setInteracted(true)} />
    </Canvas>
  )
}
