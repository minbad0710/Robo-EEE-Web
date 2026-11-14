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

export const teamLinkedinUrl = 'https://www.linkedin.com/company/robo-at-eee/posts/?feedView=all'

// `label` is used as the icon's accessible name and hover tooltip
export const contactLinks: ContactLink[] = [
  { icon: 'email', label: 'Email: teamrobontu@gmail.com', href: 'mailto:teamrobontu@gmail.com' },
  { icon: 'instagram', label: 'Instagram: @robo_at_eee', href: 'https://www.instagram.com/robo_at_eee/' },
  { icon: 'linkedin', label: 'LinkedIn: Robo@EEE', href: teamLinkedinUrl },
]

export type Benchmark = { medal: string; result: string; event: string; team: string }

export const benchmarks: Benchmark[] = [
  { medal: '🥈', result: '2nd Place', event: 'ICRA BARN 2024', team: 'as MLDA Robo Team' },
  { medal: '🏅', result: 'Finalist', event: 'ICRA BARN 2025', team: 'as MLDA Robo Team' },
  { medal: '🥇', result: '1st Place (Sim)', event: 'BARN 2026', team: 'as MLDA Robo Team' },
]

// `description` is shown on the Home page cards and the Technology page; `label` and `specs` (one line per entry) on the Technology page
export type Platform = { track: string; name: string; description: string; label: string; specs: string[] }

export const platforms: Platform[] = [
  {
    track: 'BARN Challenge',
    name: 'Clearpath Jackal',
    description:
      'Our platform for BARN navigation development, supporting obstacle perception, path planning and motion-control testing in constrained environments.',
    label: 'BARN Challenge Platform',
    specs: ['Jetson AGX Orin · High-torque 4WD', 'Velodyne VLP-16 · RealSense D435'],
  },
  {
    track: 'RoboCup',
    name: 'Galaxea R1',
    description:
      'A dual-arm mobile robot used as a baseline for integrating perception, manipulation, navigation and human–robot interaction for RoboCup@Home.',
    label: 'RoboCup@Home Baseline',
    specs: ['Galaxea Custom SDK · Holonomic Base', 'Stereo Depth · 6-DoF Assistive Arm'],
  },
  {
    track: 'RoboCup',
    name: 'In-House Built Robot',
    description:
      'An in-house mobile manipulator being developed for RoboCup@Home, with a modular design supporting integration, maintenance and iterative testing.',
    label: 'RoboCup@Home Custom',
    specs: ['Jetson AGX Orin · Mecanum Drive', '7-DoF OpenArm', '2D Lidar · Realsense D455 & D405'],
  },
]

// Competitions page — label/value pairs under each track; `highlight` colours the value in the accent
export type TrackStat = { label: string; value: string; note?: string; highlight?: boolean }

export const barnResults: TrackStat[] = [
  { label: '2024 Result', value: '2nd Place', note: 'as MLDA Robo' },
  { label: '2025 Result', value: 'Finalist', note: 'as MLDA Robo' },
  { label: '2026 Result', value: '3rd Place', note: 'as MLDA Robo', highlight: true },
]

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

// Team page — Active Members. Department tabs across the top, in this order (advisors first). The people
// themselves come from the backend: see data/teamMembers.ts.
export type TeamDepartment = { id: string; name: string; description: string }

export const teamDepartments: TeamDepartment[] = [
  { id: 'advisors', name: 'Advisors', description: 'Faculty and student advisors guiding the team with research expertise and experience.' },
  { id: 'leads', name: 'Leads', description: "Steering the team's vision, strategy and coordination across every department." },
  { id: 'software', name: 'Software', description: 'Building the perception, navigation and manipulation stack that makes our robots autonomous.' },
  { id: 'hardware', name: 'Hardware', description: 'Designing and building the mechanical and embedded systems inside every robot.' },
  { id: 'business', name: 'Business Development', description: 'Building relationships with the sponsors and partners who keep the team competing.' },
  { id: 'finance', name: 'Financial Controller', description: "Managing the team's budget, purchases and sponsorship funds." },
  { id: 'branding', name: 'Branding, Marketing & Website', description: 'Shaping the Team Robo brand across social media, events and this website.' },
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
    title: '🥇 1st Place Dynamic Sim - BARN 2026',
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
