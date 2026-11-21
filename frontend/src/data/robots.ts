// 3D robot models shown with RobotViewer (Technology page). Each model is one .glb in public/models/, already posed
// and coloured, built by a script in tools/ (yarn build:r1, yarn build:jackal, yarn build:inhouse): the pose and the colours live there.

export type RobotModel = {
  url: string
  // Starting view, in radians: around the robot (default -0.5, a 3/4 view from the front) and above it (default 0.12)
  view?: { azimuth?: number; elevation?: number }
  // Where the model comes from: shown as a small "3D model: …" line under the robot's specs on the Technology page.
  // Leave it out for a model the team made itself.
  credits?: { label: string; href: string }[]
}

// Galaxea R1, from https://github.com/userguide-galaxea/robot_descriptions (r1_description/, commit 72008ea9)
export const galaxeaR1: RobotModel = {
  url: '/models/r1/r1.glb',
  credits: [{ label: 'Galaxea AI, robot_descriptions', href: 'https://github.com/userguide-galaxea/robot_descriptions' }],
}

// Clearpath Jackal J100, from Clearpath's simplified STEP model (tools/build-jackal-assets.mjs). Low and wide, so
// it's seen from higher up, showing the top plate.
export const clearpathJackal: RobotModel = {
  url: '/models/jackal/jackal.glb',
  view: { elevation: 0.42 },
  credits: [
    { label: 'Clearpath Robotics, Jackal J100', href: 'https://docs.clearpathrobotics.com/docs_robots/outdoor_robots/jackal/integration_jackal/' },
    { label: 'Hokuyo UST-10LX from jackal_description (BSD-3-Clause)', href: 'https://github.com/jackal/jackal/tree/noetic-devel/jackal_description' },
  ],
}

// The team's own robot, from its SolidWorks assembly (robo_main.STEP, tools/build-inhouse-assets.mjs): no credit line
export const inhouseRobot: RobotModel = {
  url: '/models/inhouse/inhouse.glb',
}
