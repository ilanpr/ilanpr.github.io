export const SIGN_STOPS = [
  {
    id: 'hero',
    label: 'Overview',
    signTitle: 'Portfolio & CV',
    camera: {
      desktop: { position: [0.4, 0.45, 9.6], target: [0.0, 5.2, 0.0], fov: 44 },
      mobile: { position: [0.35, 0.35, 11.2], target: [0.0, 5.05, 0.0], fov: 48 },
    },
    signFocus: [0.0, 4.4, 0.2],
    focusDistance: 9.2,
  },
  {
    id: 'about',
    label: 'About',
    signTitle: 'Ilan Hawwari Prasojo',
    camera: {
      desktop: { position: [-1.85, 5.38, 4.55], target: [0.22, 5.42, 0.35], fov: 38 },
      mobile: { position: [-2.6, 5.1, 4.8], target: [-0.49, 4.8, 0.78], fov: 44 },
    },
    signFocus: [-0.49, 5.45, 0.78],
    focusDistance: 4.1,
    eyebrow: 'Computer Engineering · ITS',
    heading: 'Where hardware meets software and visual craft.',
    summary:
      'Computer Engineering student at Institut Teknologi Sepuluh Nopember (2024 intake, GPA 3.39/4.0). Building embedded systems, AIoT prototypes, mobile apps, and visual media.',
    highlights: [
      'Embedded Systems & AIoT',
      'C, C++, Python, Flutter',
      'Figma, Motion & Visual Design',
    ],
  },
  {
    id: 'engineering',
    label: 'Engineering',
    signTitle: 'AEROSENSE & Systems',
    camera: {
      desktop: { position: [4.15, 4.52, 2.85], target: [1.28, 4.58, 0.08], fov: 38 },
      mobile: { position: [3.6, 4.3, 4.1], target: [0.69, 4.25, 0.67], fov: 44 },
    },
    signFocus: [0.69, 4.6, 0.67],
    focusDistance: 4.1,
    eyebrow: 'Software, Mobile & AIoT',
    heading: 'Systems built from sensors up to interfaces.',
    summary:
      'Prototyping air-quality dashboards, cross-platform Flutter apps, computer vision pipelines, and C++ physics simulations.',
  },
  {
    id: 'design',
    label: 'Design & Motion',
    signTitle: 'Visual & Motion',
    camera: {
      desktop: { position: [-4.95, 3.74, -2.0], target: [-1.09, 3.78, -1.05], fov: 38 },
      mobile: { position: [-5.6, 3.5, -1.55], target: [-0.87, 3.45, -0.23], fov: 44 },
    },
    signFocus: [-0.87, 3.8, -0.23],
    focusDistance: 4.1,
    eyebrow: 'Campus Media & Motion',
    heading: 'Editorial graphics, recaps, and motion studies.',
    summary:
      'Visual direction and motion editing for HIMATEKKOM ITS, MAGE12 ITS Sidecomp, and standalone motion experiments.',
  },
  {
    id: 'cv',
    label: 'Experience & CV',
    signTitle: 'Credentials & Roles',
    camera: {
      desktop: { position: [3.45, 2.94, -3.7], target: [0.22, 2.98, -1.2], fov: 38 },
      mobile: { position: [4.8, 2.7, -3.4], target: [0.72, 2.65, -0.5], fov: 44 },
    },
    signFocus: [0.72, 3.0, -0.5],
    focusDistance: 4.1,
    eyebrow: 'Curriculum Vitae',
    heading: 'Leadership across technical and media teams.',
    summary:
      'Active in ITS department media, side-competition committees, and publication divisions since high school student council.',
  },
  {
    id: 'contact',
    label: 'Contact',
    signTitle: 'Open for Collaboration',
    camera: {
      desktop: { position: [2.95, 2.0, 4.45], target: [1.55, 2.02, 0.48], fov: 38 },
      mobile: { position: [2.45, 1.85, 5.55], target: [0.75, 1.75, 0.72], fov: 44 },
    },
    signFocus: [0.75, 2.05, 0.72],
    focusDistance: 4.2,
    eyebrow: 'Get in Touch',
    heading: 'Open to internships and creative collaborations.',
    summary:
      'Reach out directly by email or browse source code and visual work across GitHub, LinkedIn, and Instagram.',
  },
];

export const PROJECTS = {
  engineering: [
    {
      id: 'aerosense',
      title: 'AEROSENSE',
      category: 'AIoT & Web Dashboard',
      status: 'Prototype · Sample Data',
      summary:
        'Indonesian air-quality monitoring dashboard prototype featuring live sensor visualization, threshold alerts, ESG reporting, and an integrated AERO-BOT assistant.',
      stack: ['JavaScript', 'HTML/CSS', 'Sensor Visualization', 'ESG'],
      repoUrl: 'https://github.com/ilanpr/Aerosense-Website',
      secondaryUrl: 'https://github.com/ilanpr/AEROSENSE-dashboard',
      secondaryLabel: 'Dashboard Fork',
    },
    {
      id: 'spots',
      title: 'Spots Application',
      category: 'Mobile App',
      status: 'In Development · Flutter & Supabase',
      summary:
        'Cross-platform mobile application moving from an earlier web interface into a native-feeling Flutter client backed by Supabase.',
      stack: ['Dart', 'Flutter', 'Supabase'],
      repoUrl: 'https://github.com/ilanpr/Spots-Application',
    },
    {
      id: 'car-detection',
      title: 'Car Detection',
      category: 'Computer Vision',
      status: 'Public Repo',
      summary:
        'Vehicle detection pipeline exploring real-time object recognition and frame inference in Python.',
      stack: ['Python', 'Computer Vision'],
      repoUrl: 'https://github.com/ilanpr/Car-Detection',
    },
    {
      id: 'image-restoration',
      title: 'Image Restoration',
      category: 'Image Processing',
      status: 'Public Repo',
      summary:
        'Image enhancement and restoration experiments comparing classical and learned reconstruction quality.',
      stack: ['Python', 'Image Processing'],
      repoUrl: 'https://github.com/ilanpr/Image-Restoration',
    },
    {
      id: 'collision-project',
      title: 'Collision Project',
      category: 'C++ Physics',
      status: 'Public Repo',
      summary:
        'C++ simulation implementing 2D/rigid-body physics collision response and frame-accurate motion updates.',
      stack: ['C++', 'Physics Simulation'],
      repoUrl: 'https://github.com/ilanpr/Collision-Project',
    },
    {
      id: 'sword-slash-hunter',
      title: 'Sword Slash Hunter',
      category: 'Interactive Game',
      status: 'Public Repo',
      summary:
        'Python game project focused on responsive player input, combat states, and interactive gameplay loops.',
      stack: ['Python', 'Game Loop'],
      repoUrl: 'https://github.com/ilanpr/Sword-Slash-Hunter',
    },
  ],
  design: [
    {
      id: 'himatekkom-anakonda',
      title: 'Anakonda Recap',
      category: 'HIMATEKKOM Visuals',
      type: 'image',
      src: '/assets/anakonda-recap.webp',
      thumb: '/assets/anakonda-recap-thumb.webp',
      summary: 'Event visual recap and editorial layout for HIMATEKKOM ITS.',
      tools: ['Figma', 'Visual Direction'],
    },
    {
      id: 'himatekkom-benchmark',
      title: 'Benchmark Recap',
      category: 'HIMATEKKOM Visuals',
      type: 'image',
      src: '/assets/benchmark-recap.webp',
      thumb: '/assets/benchmark-recap-thumb.webp',
      summary: 'Comparative visit recap design balancing typography and photography.',
      tools: ['Figma', 'Editorial Grid'],
    },
    {
      id: 'himatekkom-risprof',
      title: 'Risprof Center',
      category: 'HIMATEKKOM Visuals',
      type: 'image',
      src: '/assets/risprof-center.webp',
      thumb: '/assets/risprof-center-thumb.webp',
      summary: 'Information graphic and social campaign piece for Risprof Center.',
      tools: ['Figma', 'Social Media'],
    },
    {
      id: 'motion-laptop',
      title: 'Laptop Explainer',
      category: 'Motion Study',
      type: 'video',
      src: '/assets/laptop-explainer.mp4',
      poster: '/assets/laptop-explainer-poster.webp',
      summary: 'Paced product explainer sequence with clean UI transitions.',
      tools: ['Motion Graphics', 'Compositing'],
    },
    {
      id: 'motion-music',
      title: 'Music Player Motion',
      category: 'Motion Study',
      type: 'video',
      src: '/assets/music-player-motion.mp4',
      poster: '/assets/music-player-poster.webp',
      summary: 'Interactive audio interface animation study with rhythmic timing.',
      tools: ['UI Motion', 'After Effects'],
    },
  ],
};

export const CV_DATA = {
  name: 'Ilan Hawwari Prasojo',
  roleLine: 'Computer Engineering Student · Embedded, Software & Visual Design',
  location: 'Surabaya & Malang, Indonesia',
  email: 'ilanprasojo1@gmail.com',
  portrait: '/assets/ilan-portrait.webp',
  summary:
    'Computer Engineering undergraduate at Institut Teknologi Sepuluh Nopember (2024 intake) focused on building systems where hardware meets software, paired with practical experience in UI/UX, publication design, and video editing.',
  education: [
    {
      institution: 'Institut Teknologi Sepuluh Nopember (ITS)',
      program: 'Department of Computer Engineering · GPA 3.39 / 4.0',
      location: 'Surabaya, Indonesia',
      period: '2024 – Present',
    },
    {
      institution: 'SMAN 3 Malang',
      program: 'Mathematics and Natural Sciences (MIPA)',
      location: 'Malang, Indonesia',
      period: 'Graduated 2024',
    },
  ],
  organizations: [
    {
      organization: 'HIMATEKKOM ITS',
      role: 'Staff, Media Informasi',
      location: 'Surabaya, Indonesia',
      period: 'Current',
      details: 'Visual design, social media layouts, and event media coverage for Computer Engineering ITS.',
    },
    {
      organization: 'MAGE12 ITS Sidecomp',
      role: 'Expert Staff',
      location: 'Surabaya, Indonesia',
      period: 'Current',
      details: 'Supporting side-competition operations and creative execution at Multimedia and Game Event 12 ITS.',
    },
    {
      organization: 'PK Bhawikarsu Unggul',
      role: 'Head of Commission 9',
      location: 'Malang, Indonesia',
      period: 'Jan 2023 – Dec 2023',
      details:
        'Managed OSIS/PK social media, website, and annual calendar production; supervised Journalism, Broadcasting, and ICT extracurriculars.',
    },
    {
      organization: 'PK Bhawikarsu Gemilang',
      role: 'Vice Head of Commission 9',
      location: 'Malang, Indonesia',
      period: 'Jan 2022 – Jan 2023',
      details:
        'Co-led OSIS/PK digital media, website maintenance, and supervision of three student media extracurriculars.',
    },
  ],
  committees: [
    {
      event: 'OKKBK Teknik Komputer ITS 2025',
      role: 'Publication & Documentation Staff',
      period: 'Jun 2025 – Aug 2025',
      details: 'Managed Instagram feed design, live event reporting, and visual documentation.',
    },
    {
      event: 'Ini Lho ITS Malang Raya 2025',
      role: 'Publication & Documentation Staff',
      period: 'Nov 2024 – Feb 2025',
      details: 'Produced Instagram creative feeds, visual assets, and event documentation.',
    },
    {
      event: 'Bhawikarsu Championships 2023 & Bedhol Bhawikarsu 2022–2023',
      role: 'Supervisor & Staff, Publication and Documentation',
      period: '2022 – 2023',
      details: 'Directed Instagram visual feeds, event design systems, and division performance.',
    },
    {
      event: 'Smanti Education Festival 2023 & SEMESTA Bhawikarsu 2022/2023',
      role: 'Technical Supervisor / Publication & Documentation',
      period: 'Aug 2022 – May 2023',
      details: 'Oversaw competition technical operations, candidate campaign videos, and full event documentation.',
    },
    {
      event: 'GEN-Y 2022, B-Night 2022 & MPLS 2022',
      role: 'Secretariat Division Supervisor',
      period: 'Jun 2022 – Nov 2022',
      details: 'Designed handbooks, certificates, tickets, committee badges, and sponsorship proposals.',
    },
  ],
  training: ['LKMM Pra-TD V FTEIC (2024)'],
  skills: {
    engineering: ['C', 'C++', 'Python', 'Dart / Flutter', 'JavaScript', 'Embedded & AIoT', 'Git'],
    design: ['Figma', 'Adobe Tools', 'UI/UX Design', 'Motion Graphics', 'Video Editing', 'Documentation'],
  },
  socials: [
    { label: 'GitHub', handle: '@ilanpr', url: 'https://github.com/ilanpr' },
    { label: 'LinkedIn', handle: 'ilanprasojo', url: 'https://www.linkedin.com/in/ilanprasojo/' },
    { label: 'Instagram', handle: '@ilannpr', url: 'https://www.instagram.com/ilannpr/' },
  ],
};
