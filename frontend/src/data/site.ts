// `children` = dropdown under the link in the header
export type NavLink = { label: string; href: string; children?: NavLink[] }

// One page per competition, listed in the header's "Competitions" dropdown (newest first).
// `comingSoon` shows a placeholder page until the page is written.
// `paper` adds a Team Description Paper download button: `label`, and `url` = the PDF, e.g. put it in
// frontend/public/papers/ and set url: '/papers/robocup-home-2027-tdp.pdf'. Leave `url` empty until the PDF exists
// (the button shows, disabled, as "PDF coming soon").
// `videoUrl` embeds a YouTube video: the "embed" link from YouTube's Share → Embed (https://www.youtube.com/embed/…).
export type CompetitionEvent = {
  name: string
  href: string
  comingSoon?: boolean
  paper?: { label: string; url?: string }
  videoUrl?: string
}

export const competitionEvents: CompetitionEvent[] = [
  { name: 'ICRA BARN 2026', href: '/competitions/icra-barn-2026', comingSoon: true },
  { name: 'ICRA BARN 2027', href: '/competitions/icra-barn-2027', comingSoon: true },
  {
    name: 'RoboCup@Home 2027',
    href: '/competitions/robocup-home-2027',
    paper: { label: 'Team Description Paper 2027' },
    // Placeholder until the qualification video is up
    videoUrl: 'https://www.youtube.com/embed/zJ1PYqVOYVA?si=Nnz5w4l-EHkUUOnt',
  },
]

export const navLinks: NavLink[] = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about' },
  {
    label: 'Competitions',
    href: '/competitions',
    children: competitionEvents.map((event) => ({ label: event.name, href: event.href })),
  },
  { label: 'Technology', href: '/technology' },
  { label: 'Team', href: '/team' },
  { label: 'Sponsors', href: '/sponsors' },
  { label: 'Join Us', href: '/join' },
  { label: 'Blog', href: '/blog' },
]

// The footer keeps the original four page links
export const footerLinks: NavLink[] = navLinks.slice(0, 4)

export type SocialIcon = 'email' | 'instagram' | 'linkedin' | 'github' | 'website'

export type ContactLink = NavLink & { icon: SocialIcon }

export const githubOrgUrl = 'https://github.com/Team-Robo'

export const teamLinkedinUrl = 'https://www.linkedin.com/company/robo-at-eee/posts/?feedView=all'

// `label` is used as the icon's accessible name and hover tooltip
export const contactLinks: ContactLink[] = [
  { icon: 'email', label: 'Email: teamrobontu@gmail.com', href: 'mailto:teamrobontu@gmail.com' },
  { icon: 'instagram', label: 'Instagram: @robo_at_eee', href: 'https://www.instagram.com/robo_at_eee/' },
  { icon: 'linkedin', label: 'LinkedIn: Robo@EEE', href: teamLinkedinUrl },
  { icon: 'github', label: 'GitHub: Team-Robo', href: githubOrgUrl },
]

// IEEE ICRA BARN Challenge results, one entry per year: the only place to edit them. The Home page's Achievements
// (`benchmarks`) and the Competitions page's results row (`barnResults`, further down) are both built from it, so
// the two pages always say the same thing.
type BarnResult = { year: number; medal: string; result: string; team: string }

const barnHistory: BarnResult[] = [
  { year: 2024, medal: '🥈', result: '2nd Place', team: 'MLDA Robo Team' },
  { year: 2025, medal: '🏅', result: 'Finalist', team: 'MLDA Robo Team' },
  // 3rd overall at the physical finals (Jun 2026)
  { year: 2026, medal: '🥉', result: '3rd Place', team: 'MLDA Robo Team' },
]

const barnNote = (entry: BarnResult) => `as ${entry.team}`

export type Benchmark = { medal: string; result: string; event: string; team: string }

export const benchmarks: Benchmark[] = barnHistory.map((entry) => ({
  medal: entry.medal,
  result: entry.result,
  event: `ICRA BARN ${entry.year}`,
  team: barnNote(entry),
}))

// `description` is shown on the Home page cards and the Technology page; `label`, `specs` (one line per entry) and the
// optional `highlights` (a short title and one sentence each, listed under the description) on the Technology page
export type PlatformHighlight = { title: string; text: string }
export type Platform = { track: string; name: string; description: string; label: string; specs: string[]; highlights?: PlatformHighlight[] }

export const platforms: Platform[] = [
  {
    track: 'RoboCup',
    name: 'In-House Built Robot',
    description:
      'An in-house mobile manipulator being developed for RoboCup@Home, with a modular design supporting integration, maintenance and iterative testing.',
    label: 'RoboCup@Home Custom',
    // Matches the CAD assembly (robo_main.STEP, Nov 2026): two OpenArm arms on a linear lifter, a lidar, a ZED 2i,
    // two RealSense D455 (front plate and arm lifter) and a 48 V 35 Ah battery
    specs: ['Jetson AGX Orin · Mecanum Drive', 'Dual 7-DoF OpenArm · Linear Lifter', '2D Lidar · ZED 2i · 2× RealSense D455', '48 V 35 Ah Battery'],
    // Also from the CAD assembly: aluminium-extrusion frame, three electronics shelves with the team's own circuit
    // boards, the sensors' positions, and the battery (48 V × 35 Ah ≈ 1.7 kWh)
    highlights: [
      {
        title: 'Two arms on a lift',
        text: 'Two 7-DoF OpenArm arms ride on a linear lifter, so both hands rise and lower together to work at a table or reach a shelf.',
      },
      {
        title: 'Eyes at every height',
        text: 'A ZED 2i stereo camera and a touchscreen up top, a RealSense D455 on the arm lift, another at the front and a 2D lidar on the deck.',
      },
      {
        title: 'Built by us, layer by layer',
        text: 'An aluminium-extrusion frame holding three electronics shelves, circuit boards designed by the team and a 48 V 35 Ah battery (about 1.7 kWh).',
      },
    ],
  },
  {
    track: 'RoboCup',
    name: 'Galaxea R1',
    description:
      'A dual-arm mobile robot used as a baseline for integrating perception, manipulation, navigation and human–robot interaction for RoboCup@Home.',
    label: 'RoboCup@Home Baseline',
    specs: ['Livox Mid-360 · Holonomic Base', 'Stereo Depth · 6-DoF Assistive Arm'],
    // From Galaxea's R1 robot description (URDF): 3 steerable wheel modules, 4 torso joints, two 6-DoF arms with
    // grippers, a ZED stereo camera in the head and a RealSense camera on each wrist
    highlights: [
      {
        title: 'Drives in any direction',
        text: 'Three wheels that each steer on their own let it slide sideways, cut diagonally or spin on the spot.',
      },
      {
        title: 'A torso that bends and twists',
        text: 'Four torso joints let it lean, crouch and turn its upper body up to 175° each way, reaching low and high without moving its base.',
      },
      {
        title: 'Two arms, three sets of eyes',
        text: 'Two 6-DoF arms with grippers, a stereo camera in the head and a depth camera on each wrist, so it sees exactly what its hands are doing.',
      },
    ],
  },
  {
    track: 'BARN Challenge',
    name: 'Clearpath Jackal',
    description:
      'Our platform for BARN navigation development, supporting obstacle perception, path planning and motion-control testing in constrained environments.',
    label: 'BARN Challenge Platform',
    specs: ['Jetson AGX Orin · High-torque 4WD', 'Hokuyo UST-10LX · RealSense D435'],
    highlights: [
      {
        title: 'Power for every add-on',
        text: '12 V at 10 A (120 W), plus 24–29 V at 20 A unregulated: enough to run a GPU computer, a LiDAR and cameras all at once.',
      },
      {
        title: '20 kg of payload',
        text: 'Strong enough to carry a more powerful computer, bolted straight onto the mounting plates.',
      },
      {
        title: 'A brain we can upgrade',
        text: 'A standard Mini-ITX board with a PCIe 3.0 x16 slot, so the onboard computer can be swapped out or expanded as our software grows.',
      },
    ],
  },
]

// Competitions page — label/value pairs under each track; `highlight` colours the value in the accent
export type TrackStat = { label: string; value: string; note?: string; highlight?: boolean }

// From barnHistory (above); the latest year is highlighted
export const barnResults: TrackStat[] = barnHistory.map((entry, index) => ({
  label: `${entry.year} Result`,
  value: entry.result,
  note: barnNote(entry),
  highlight: index === barnHistory.length - 1,
}))

export const robocupFocus: TrackStat[] = [
  { label: 'HRI Decodes', value: 'Voice & Gesture', highlight: true },
  { label: 'Manipulation', value: '6-DoF Precision', highlight: true },
  { label: 'Goal Season', value: '2027 Qualification', highlight: true },
]

export type Milestone = { date: string; title: string; description: string; highlight?: boolean }

// Newest first
export const milestones: Milestone[] = [
  {
    date: 'Jun 2027',
    title: 'RoboCup@Home Physical Competition',
    description: 'Compete in the international RoboCup@Home physical competition.',
    highlight: true,
  },
  {
    date: 'May 2027',
    title: 'IEEE ICRA BARN Physical Finals',
    description: 'Compete in the autonomous navigation physical finals at IEEE ICRA.',
  },
  {
    date: 'Apr 2027',
    title: 'ICRA BARN Qualification Submission',
    description: 'Submit final qualification materials and simulation benchmarks for the IEEE ICRA BARN Challenge.',
  },
  {
    date: 'Dec 2026',
    title: 'RoboCup@Home Qualification Submission',
    description: 'Submit the Team Description Paper (TDP), qualification video, and team website to the RoboCup committee.',
  },
  {
    date: 'Aug 2026',
    title: 'Open Recruitment & Expansion',
    description:
      'Conducted an open recruitment drive and ROS 2 workshop, expanding Team Robo to 33 members across software, hardware, and operations.',
  },
  {
    date: 'Jun 2026',
    title: '3rd Place at IEEE ICRA BARN Challenge',
    description:
      'Placed 3rd overall in the 2026 IEEE ICRA BARN Challenge physical finals for autonomous navigation in highly constrained environments.',
  },
  {
    date: 'Apr 2026',
    title: 'Team Independence',
    description:
      'Spun off from MLDA@EEE to operate as an independent robotics team under NTU EEE, simultaneously launching our RoboCup@Home track.',
  },
]

// Team page — Active Members. Department tabs across the top, in this order (advisors last); the first tab opens
// by default. The people themselves come from the backend: see data/teamMembers.ts.
export type TeamDepartment = { id: string; name: string; description: string }

export const teamDepartments: TeamDepartment[] = [
  { id: 'leads', name: 'Leads', description: "Steering the team's vision, strategy and coordination across every department." },
  { id: 'software', name: 'Software', description: 'Building the perception, navigation and manipulation stack that makes our robots autonomous.' },
  { id: 'hardware', name: 'Hardware', description: 'Designing and building the mechanical and embedded systems inside every robot.' },
  { id: 'business', name: 'Business Development', description: 'Building relationships with the sponsors and partners who keep the team competing.' },
  { id: 'finance', name: 'Financial Controller', description: "Managing the team's budget, purchases and sponsorship funds." },
  { id: 'branding', name: 'Branding, Marketing & Website', description: 'Shaping the Team Robo brand across social media, events and this website.' },
  { id: 'advisors', name: 'Advisors', description: 'Faculty and student advisors guiding the team with research expertise and experience.' },
]

// Sponsors page, "Collaborations". Logos come from src/assets/sponsors/ by position (partner-1 = first card, …);
// `mark` is the short wordmark shown in the logo tile when a partner has no logo file; `href` makes the logo and
// name links to the partner's website
export type CorePartner = { name: string; mark: string; description: string; href?: string }

export const corePartners: CorePartner[] = [
  {
    name: 'MLDA@EEE',
    mark: 'MLDA',
    href: 'https://www.ntu.edu.sg/eee/student-life/mlda',
    description:
      'The student club where our team originally incubated. MLDA@EEE supported our early foundation by providing the Clearpath Jackal UGV platform prior to our establishment as an independent competition team.',
  },
  {
    name: 'Garage@EEE',
    mark: 'GARAGE',
    href: 'https://www.garage-eee.com/',
    description:
      'Our collaborating student innovation club, which supports Team Robo under its Advancement Route program and provides the workspace and tool benches for all our mechanical builds, low-level integration, and system validation.',
  },
]

// Sponsor cards — logos come from src/assets/sponsors/ by position (sponsor-1 = first card, …).
// To add a sponsor: add an entry here and a matching sponsor-N.webp logo.
export type Sponsor = { name: string; href?: string }

export const sponsors: Sponsor[] = [
  { name: 'NTU School of Electrical and Electronic Engineering', href: 'https://www.ntu.edu.sg/eee' },
  { name: 'NTU College of Engineering', href: 'https://www.ntu.edu.sg/engineering' },
]

export const sponsorshipEmail = 'teamrobontu@gmail.com'

// Where "Apply to Team Robo Now" goes — swap in the application form URL (e.g. a Google/Microsoft Form) when ready
export const applyUrl = `mailto:teamrobontu@gmail.com?subject=${encodeURIComponent('Application to Team Robo')}`

// Join Us page — FAQ for first-time visitors. Answers that mention roles or eligibility
// should be checked by the team whenever recruitment details change.
// `list` adds a bullet list under the answer (`numbered: true` for 1, 2, 3, …), and `note` a paragraph after it.
export type Faq = { question: string; answer: string; list?: string[]; numbered?: boolean; note?: string }

export const faqs: Faq[] = [
  {
    question: 'What is Team Robo?',
    answer:
      'Team Robo is a student-led robotics competition team in Nanyang Technological University (NTU), backed by School of Electrical and Electronic Engineering (EEE). We build autonomous robots and compete internationally in the IEEE ICRA BARN Challenge (high-speed navigation) and RoboCup@Home (domestic service robots).',
  },
  {
    question: 'Who can join? Do I have to be an EEE student?',
    answer:
      'Any NTU undergraduate is welcome to apply, and every division is open to all majors. Our technical software and hardware teams include students from EEE, MAE, CCDS, and other schools, while our operations, business development, and branding roles welcome students from every background across NTU.',
  },
  {
    question: 'Do I need prior robotics experience?',
    answer:
      'No prior robotics experience is required. We run an introductory ROS 2 fundamentals workshop ahead of our practical recruitment assignment to give newcomers a solid starting point, though basic familiarity with coding, CAD, or general problem-solving is a plus.',
  },
  {
    question: 'What does the selection process look like?',
    answer: 'There are four steps:',
    list: [
      'Publicity & Sign-ups, where interested students register and receive timeline details.',
      'An Introductory Workshop, such as a hands-on crash course on ROS 2 fundamentals to get newcomers started.',
      'A Practical Assignment, tailored tasks for software & hardware team.',
      'A Team Interview with our leads and members to match you with the division that fits you best.',
    ],
    numbered: true,
  },
  {
    question: 'What roles are available?',
    answer: 'We are currently recruiting for the following non-technical and operations roles:',
    list: ['Business Development Member', 'Branding & Marketing Lead', 'Branding & Marketing Member', 'Secretary'],
    note: 'Interested in any of these positions—or looking to contribute to our technical divisions or another role? Reach out to us at teamrobontu@gmail.com.',
  },
  {
    question: 'I have more questions. How can I reach you?',
    answer: 'Email us at teamrobontu@gmail.com. We are happy to chat before you apply!',
  },
]

// News page — newest first. Card images come from src/assets/news/ by position (post-1 = first card, …).
// `href` is where "Read More" goes; posts without one link to the team Instagram, where updates are published.
export type NewsPost = {
  date: string
  readTime: string
  title: string
  summary: string
  href?: string
}

export const newsPosts: NewsPost[] = [
  {
    date: 'Feb 12, 2026',
    readTime: '3 min read',
    title: '🥇 1st Place Dynamic Sim - ICRA BARN 2026',
    summary: 'Team Robo scores record path navigation metrics under dynamic cluttered virtual simulation models.',
  },
  {
    date: 'Jan 28, 2026',
    readTime: '2 min read',
    title: 'Team Robo Officially Launches Under EEE',
    summary: 'Undergraduate Initiative officially rebranded from MLDA@EEE to Team Robo NTU with direct university resource allocation.',
  },
  {
    date: 'Dec 14, 2025',
    readTime: '4 min read',
    title: 'RoboCup@Home Expansion Announced',
    summary: "Academic integration of Prof. Ziwei Wang's Galaxea R1 platform accelerates service manipulation benchmarks.",
  },
  {
    date: 'Nov 10, 2025',
    readTime: '2 min read',
    title: 'Semester 1 Recruitment Now Open',
    summary: 'Looking for ROS2 stack operators, embedded developers, business organizers, and creative layout editors.',
  },
  {
    date: 'Oct 02, 2025',
    readTime: '3 min read',
    title: 'ICRA 2025 Competition Recap',
    summary: 'Detailed report on obstacle path navigation results inside dense dynamic physically unmapped physical models.',
  },
  {
    date: 'Aug 18, 2025',
    readTime: '2 min read',
    title: 'Workshop: Intro to ROS2 Navigation',
    summary: 'Students complete turtlesim by working with TF frames, ros2 nodes, etc.',
  },
]

// Technology page, "Open Source": repositories on the team's GitHub (github.com/Team-Robo), in groups. `repo` is the
// name under Team-Robo; `origin` credits where a copy came from. Descriptions follow each repository's own README.
// Forks of other people's projects aren't listed as cards, only credited in `openSourceForks`.
export type OpenSourceRepo = { repo: string; description: string; language: string; license?: string; origin?: string }
export type OpenSourceGroup = { title: string; description: string; repos: OpenSourceRepo[] }

export const openSourceGroups: OpenSourceGroup[] = [
  {
    title: 'Navigation',
    description: 'Planners and full navigation stacks from our IEEE ICRA BARN Challenge entries, built on ROS and move_base.',
    repos: [
      {
        repo: 'core-mode_switching_mpc_2026',
        description: 'Mode-switching Model Predictive Control local planner for move_base, built with acados for the ICRA BARN Challenge 2026.',
        language: 'C++',
      },
      {
        repo: 'nav-D_Lite',
        description: 'A move_base global planner plugin implementing D* Lite, which replans quickly around unexpected or moving obstacles.',
        language: 'C++',
        license: 'GPL-2.0',
      },
      {
        repo: 'mlda-barn-2024',
        description: 'Our 2nd-place navigation stack for the ICRA BARN Challenge 2024, built as MLDA@EEE.',
        language: 'Python',
        license: 'MIT',
        origin: 'MLDA-NTU/mlda-barn-2024',
      },
      {
        repo: 'mlda-barn-2025',
        description: 'Our finalist solution for the ICRA BARN Challenge 2025, built as MLDA@EEE.',
        language: 'Python',
        license: 'MIT',
        origin: 'MLDA-Robotics/mlda-barn-2025',
      },
      {
        repo: 'nav-barn_architecture_diagrams',
        description: 'Architecture diagrams of our 2025 BARN and DynaBARN navigation stacks.',
        language: 'Diagrams',
      },
    ],
  },
  {
    title: 'Learning ROS 2',
    description: 'Starter kits from our 2026 open recruitment for RoboCup@Home: each one comes with a guide, a code skeleton and a way to test your work.',
    repos: [
      {
        repo: '2026_OpenRecruitment_NavigationSlamAssignment',
        description: 'TurtleBot3 + Nav2 starter kit: write a global path planner in Python or as a C++ Nav2 plugin, then score it with the included benchmark.',
        language: 'Python',
      },
      {
        repo: '2026_OpenRecruitment_PerceptionAssignment',
        description: 'On-demand YOLO detection: a ROS 2 service that finds objects in a single image only when asked.',
        language: 'Python',
      },
      {
        repo: '2026_OpenRecruitment_ManipulatorAssignment',
        description: 'A robot-arm manipulation assignment with a step-by-step tutorial for newcomers.',
        language: 'Python',
      },
    ],
  },
]

// Forks of other people's projects that we build on, credited under the cards
export const openSourceForks: { label: string; upstream: string }[] = [
  { label: 'Jackal packages', upstream: 'jackal/jackal' },
  { label: 'obstacle_detector', upstream: 'tysik/obstacle_detector' },
  { label: 'DynaBARN', upstream: 'aninair1905/DynaBARN' },
  { label: 'BARN Challenge worlds', upstream: 'Daffan/the-barn-challenge' },
]
