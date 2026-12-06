export const SIGN_STOPS = [
  {
    id: 'hero',
    label: 'Overview',
    signTitle: 'Portfolio & CV',
    camera: {
      desktop: { position: [0.45, 0.25, 10.6], target: [0.0, 5.1, 0.0], fov: 44 },
      mobile: { position: [0.35, 0.15, 11.8], target: [0.0, 5.0, 0.0], fov: 48 },
    },
    signFocus: [0.0, 4.4, 0.2],
    focusDistance: 9.2,
  },
  {
    id: 'about',
    label: 'About',
    signTitle: 'Ilan Hawwari Prasojo',
    camera: {
      desktop: { position: [-0.25, 3.6, 4.45], target: [-0.05, 5.48, -0.45], fov: 38 },
      mobile: { position: [-0.85, 3.45, 5.1], target: [-1.4, 5.2, 0.45], fov: 44 },
    },
    signFocus: [-1.4, 5.5, 0.45],
    focusDistance: 4.5,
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
      desktop: { position: [1.05, 2.7, 4.55], target: [2.5, 4.6, 0.1], fov: 38 },
      mobile: { position: [1.1, 2.65, 5.15], target: [1.35, 4.4, 0.48], fov: 44 },
    },
    signFocus: [1.35, 4.62, 0.48],
    focusDistance: 4.5,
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
      desktop: { position: [0.2, 1.8, 4.35], target: [0.05, 3.66, -0.55], fov: 38 },
      mobile: { position: [-0.65, 1.75, 5.0], target: [-1.25, 3.55, 0.55], fov: 44 },
    },
    signFocus: [-1.25, 3.68, 0.55],
    focusDistance: 4.5,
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
      desktop: { position: [1.0, 1.0, 4.45], target: [2.2, 2.88, -0.05], fov: 38 },
      mobile: { position: [0.95, 0.95, 5.05], target: [1.17, 2.75, 0.34], fov: 44 },
    },
    signFocus: [1.17, 2.9, 0.34],
    focusDistance: 4.5,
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
      desktop: { position: [1.3, -0.15, 4.6], target: [2.45, 1.7, -0.05], fov: 38 },
      mobile: { position: [1.15, -0.1, 5.25], target: [1.38, 1.65, 0.38], fov: 44 },
    },
    signFocus: [1.38, 1.72, 0.38],
    focusDistance: 4.2,
    eyebrow: 'Get in Touch',
    heading: 'Open to internships and creative collaborations.',
    summary:
      'Reach out directly by email or browse source code and visual work across GitHub, LinkedIn, and Instagram.',
  },
];

export const SHOWCASE_CARDS = [
  {
    id: 'card-about',
    stopIndex: 1,
    title: 'Ilan Hawwari Prasojo',
    subtitle: 'Computer Engineering · ITS',
    image: '/assets/ilan-portrait.webp',
    accent: '#2563eb',
    tag: 'About',
  },
  {
    id: 'card-engineering',
    stopIndex: 2,
    title: 'Systems & Explainer Motion',
    subtitle: 'AEROSENSE · Spots · C++',
    image: '/assets/laptop-explainer-poster.webp',
    accent: '#eab308',
    tag: 'Engineering',
  },
  {
    id: 'card-anakonda',
    stopIndex: 3,
    title: 'Anakonda Visual Recap',
    subtitle: 'HIMATEKKOM ITS Media',
    image: '/assets/anakonda-recap.webp',
    accent: '#1d4ed8',
    tag: 'Design',
  },
  {
    id: 'card-benchmark',
    stopIndex: 3,
    title: 'ITS Benchmark Recap',
    subtitle: 'Editorial Grid & Print',
    image: '/assets/benchmark-recap.webp',
    accent: '#0284c7',
    tag: 'Editorial',
  },
  {
    id: 'card-risprof',
    stopIndex: 4,
    title: 'Risprof Center Visuals',
    subtitle: 'Campaign & Publication',
    image: '/assets/risprof-center.webp',
    accent: '#7c3aed',
    tag: 'Experience',
  },
  {
    id: 'card-music',
    stopIndex: 5,
    title: 'Music Player Motion UI',
    subtitle: 'Interactive Audio Study',
    image: '/assets/music-player-poster.webp',
    accent: '#10b981',
    tag: 'Contact',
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
