// 3D robot models shown with RobotViewer (Technology page). Each model is a URDF + .glb meshes in public/models/,
// built by tools/build-r1-assets.mjs (yarn build:r1).

export type RobotMaterial = { color: string; metalness: number; roughness: number }

export type RobotModel = {
  urdfUrl: string
  // Joint values (radians / metres) for the display pose; joints not listed stay at 0
  pose: Record<string, number>
  // Look of each link; links not listed use `defaultMaterial`
  materials: Record<string, RobotMaterial>
  defaultMaterial: RobotMaterial
  // Where the model comes from (not shown on the page at the moment)
  credit: { label: string; href: string }
}

const graphite = { color: '#2c2c2e', metalness: 0.5, roughness: 0.4 }
const silver = { color: '#a9a9ae', metalness: 0.8, roughness: 0.3 }
const black = { color: '#1f1f21', metalness: 0.4, roughness: 0.5 }
const steer = { color: '#2a2a2c', metalness: 0.3, roughness: 0.6 }
const rubber = { color: '#161616', metalness: 0.1, roughness: 0.8 }

// Galaxea R1, from https://github.com/userguide-galaxea/robot_descriptions (r1_description/, commit 72008ea9).
// Pose and colours from r1_handoff/ (r1_display_pose.json, r1_materials.json): arms down, graphite/silver body.
export const galaxeaR1: RobotModel = {
  urdfUrl: '/models/r1/r1.urdf',
  pose: {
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
  },
  materials: {
    base_link: { color: '#6b6b70', metalness: 0.6, roughness: 0.35 },
    steer_motor_link1: steer,
    steer_motor_link2: steer,
    steer_motor_link3: steer,
    wheel_motor_link1: rubber,
    wheel_motor_link2: rubber,
    wheel_motor_link3: rubber,
    torso_link1: graphite,
    torso_link2: graphite,
    torso_link3: graphite,
    torso_link4: { color: '#b4b4b9', metalness: 0.8, roughness: 0.25 }, // chest and shoulders, X logo
    zed_link: { color: '#1b1b1d', metalness: 0.3, roughness: 0.4 }, // head (ZED camera)
    left_arm_base_link: graphite,
    left_arm_link1: graphite,
    left_arm_link2: silver,
    left_arm_link3: silver,
    left_arm_link4: graphite,
    left_arm_link5: black,
    left_arm_link6: black,
    left_realsense_link: { color: '#1f1f21', metalness: 0.3, roughness: 0.5 },
    left_gripper_link: black,
    left_gripper_finger_link1: black,
    left_gripper_finger_link2: black,
    right_arm_base_link: graphite,
    right_arm_link1: graphite,
    right_arm_link2: silver,
    right_arm_link3: silver,
    right_arm_link4: graphite,
    right_arm_link5: black,
    right_arm_link6: black,
    right_realsense_link: { color: '#1f1f21', metalness: 0.3, roughness: 0.5 },
    right_gripper_link: black,
    right_gripper_finger_link1: black,
    right_gripper_finger_link2: black,
  },
  defaultMaterial: graphite,
  credit: { label: '3D model: Galaxea AI (robot_descriptions)', href: 'https://github.com/userguide-galaxea/robot_descriptions' },
}
