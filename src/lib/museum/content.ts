import imgAmanYemen from "@/assets/images/project_aman_yemen_phones_1797203091173.jpg";
import imgDevYemen from "@/assets/images/project_dev_yemen_atlas_1797203088792.jpg";
import imgDrAmjed from "@/assets/images/project_dr_amjed_dental_1797203091975.jpg";
import imgHirex from "@/assets/images/project_hirex_platform_1797203087383.jpg";
import imgNavyDigital from "@/assets/images/project_navy_digital_1797203087372.jpg";
import imgNetworkApk from "@/assets/images/project_network_cinema_apk_1797203091285.jpg";

export type SocialPlatform =
  | "github"
  | "discord"
  | "linkedin"
  | "instagram"
  | "facebook"
  | "whatsapp"
  | "x"
  | "youtube"
  | "telegram"
  | "email";

export interface PortfolioProject {
  id: string;
  title: string;
  slug: string;
  category: string;
  year: string;
  client: string;
  role: string;
  summary: string;
  challenge: string;
  approach: string;
  outcome: string;
  technologies: string[];
  image: string;
  gallery: string[];
  liveUrl: string;
  repoUrl: string;
  plateSubtitle?: string;
}

export interface ExperienceItem {
  period: string;
  role: string;
  organization: string;
  summary: string;
}

export interface SkillGroup {
  id: string;
  title: string;
  focus: string;
  capabilities: string[];
}

export interface ServiceItem {
  id: string;
  title: string;
  summary: string;
  deliverables: string[];
}

export interface SocialLinkItem {
  platform: SocialPlatform;
  label: string;
  handle: string;
  url: string;
}

export interface PortfolioIdentity {
  name: string;
  studioLabel: string;
  brandStatement: string;
  monogram: string;
  headline: string;
  intro: string;
  location: string;
  email: string;
  whatsapp: string;
  availability: string;
  cvUrl: string;
  portraitImage: string;
  closingStatement: string;
}

export interface PortfolioAbout {
  lead: string;
  biography: string[];
  background: string;
  philosophy: string;
  experience: ExperienceItem[];
  achievements: string[];
}

export interface PortfolioContact {
  invitation: string;
  responseNote: string;
  studioHours: string;
}

export interface PortfolioData {
  identity: PortfolioIdentity;
  about: PortfolioAbout;
  projects: PortfolioProject[];
  skills: SkillGroup[];
  services: ServiceItem[];
  socials: SocialLinkItem[];
  contact: PortfolioContact;
  halls: [string, string, string];
}

export const defaultPortfolioData: PortfolioData = {
  identity: {
    name: "THABET ALSOHIPY",
    studioLabel: "CREATIVE TECHNOLOGY STUDIO",
    brandStatement: "DESIGN · DEVELOP · INNOVATE",
    monogram: "TA",
    headline: "Building extraordinary digital experiences.",
    intro:
      "Welcome to the interactive 3D creative technology studio of THABET ALSOHIPY. Scroll or click through the atrium to explore live web platforms, 3D experiences, Android network apps, and enterprise systems.",
    location: "Yemen · Creative Technology Studio & Global Commissions",
    email: "",
    whatsapp: "+9677820446",
    availability: "Available for select commissions & collaborations",
    cvUrl: "",
    portraitImage: "/assets/aistudio/Gemini_Generated_Image_1i6iyf1i6iyf1i6i_e1da2fc0.jpeg",
    closingStatement: "THABET ALSOHIPY — DESIGN · DEVELOP · INNOVATE",
  },
  halls: ["Digital Exhibition", "Sculpture & Intelligence", "Identity & Commissions"],
  projects: [
    {
      id: "yemen-devs",
      title: "Yemen Devs",
      slug: "yemen-devs",
      category: "Developer Community Platform",
      year: "2026",
      client: "Yemeni Tech Community",
      role: "Founder & Lead Full-Stack Developer",
      summary:
        "A dedicated digital ecosystem and community hub connecting Yemeni software engineers, tech creators, and innovators across Yemen and the diaspora through forums, project showcases, and learning paths.",
      challenge:
        "Yemeni developers lacked a unified, modern, Arabic-first platform to share open-source builds, collaborate across cities, and connect with engineering peers.",
      approach:
        "Architected a high-contrast modern web platform featuring structured forums, project directories, technical learning tracks, and fast community onboarding tailored for both desktop and mobile networks.",
      outcome:
        "Launched live at yemen-devs.vercel.app as a recognizable community hub empowering Yemeni tech talent to collaborate and showcase real software.",
      technologies: ["TypeScript", "React", "Tailwind CSS", "Community Architecture", "Vercel"],
      image: "/assets/projects/yemen_devs_og.jpg",
      plateSubtitle: "Yemeni Developers Community Hub",
      gallery: ["/assets/projects/yemen_devs_og.jpg"],
      liveUrl: "https://yemen-devs.vercel.app/",
      repoUrl: "https://github.com/a18286583-alt/Yemen-dev",
    },
    {
      id: "hirex-yemen",
      title: "HIREX Yemen",
      slug: "hirex-yemen",
      category: "Career & Recruitment Platform",
      year: "2026",
      client: "HIREX Initiative",
      role: "Product Designer & Full-Stack Engineer",
      summary:
        "An interactive career and opportunity discovery platform in Yemen connecting ambitious talent with employers, organizations, and specialized roles through an intuitive search and filtering experience.",
      challenge:
        "Job seekers and employers needed a fast, trustworthy, mobile-friendly experience to discover verified opportunities without navigating cluttered boards.",
      approach:
        "Designed a clean brand identity and responsive web platform with smart filtering, structured opportunity cards, and streamlined candidate discovery workflows.",
      outcome:
        "Deployed live on Netlify with crisp performance, clear Arabic UX, and seamless opportunity browsing across devices.",
      technologies: [
        "JavaScript",
        "Modern Web UI",
        "Responsive Design",
        "Search & Filtering",
        "Netlify",
      ],
      image: imgHirex,
      plateSubtitle: "Career & Opportunities Discovery in Yemen",
      gallery: [imgHirex, "/assets/projects/hirex_og.png"],
      liveUrl: "https://hirex-y.netlify.app/",
      repoUrl: "https://github.com/a18286583-alt",
    },
    {
      id: "dr-amjed-dental",
      title: "Dr. Amjed — 3D Digital Dentistry",
      slug: "dr-amjed-dental",
      category: "Interactive 3D & Healthcare",
      year: "2026",
      client: "Dr. Amjed Abdullah Al-Sohipy Clinic",
      role: "3D Web Engineer & UI/UX Designer",
      summary:
        "An interactive 3D digital dental clinic platform for Dr. Amjed Al-Sohipy enabling patients to explore interactive 3D tooth and jaw anatomy, request consultations, and book appointments online with clarity.",
      challenge:
        "Translate clinical dental care into a calm, transparent digital experience where patients immediately understand procedures and book appointments effortlessly.",
      approach:
        "Integrated interactive 3D dental anatomy visualization with an accessible Arabic-first clinic interface, direct booking section (#booking), and mobile-ready performance.",
      outcome:
        "Live medical showcase combining spatial 3D clarity with frictionless online consultation and appointment scheduling.",
      technologies: ["Three.js", "3D Visualization", "TypeScript", "React", "Booking UX", "Vercel"],
      image: imgDrAmjed,
      plateSubtitle: "Interactive 3D Dental Anatomy & Booking",
      gallery: [imgDrAmjed],
      liveUrl: "https://dr-amjed.vercel.app/#booking",
      repoUrl: "https://github.com/a18286583-alt",
    },
    {
      id: "dev-yemen-atlas",
      title: "Tech Atlas — Dev Yemen",
      slug: "dev-yemen-atlas",
      category: "Developer Tools & AI Directory",
      year: "2026",
      client: "Dev Yemen Ecosystem",
      role: "Lead Software Architect",
      summary:
        "An Arabic community platform for open-source coding projects, AI models, ready-to-use developer workspaces, hardware compatibility checks, and an interactive idea lab.",
      challenge:
        "Developers often struggle to evaluate AI tools, match hardware specs to modern dev environments, and discover curated regional coding projects in one place.",
      approach:
        "Built a modular TypeScript web application organizing software projects, AI directories, device compatibility diagnostics, and ready workspace blueprints.",
      outcome:
        "Published live on Vercel with an open-source GitHub repository serving Arabic-speaking builders and engineering students.",
      technologies: ["TypeScript", "React", "AI Directory", "Hardware Diagnostics", "Vercel"],
      image: imgDevYemen,
      plateSubtitle: "Projects · AI Models · Workspaces · Compatibility",
      gallery: [imgDevYemen],
      liveUrl: "https://dev-yemen.vercel.app/",
      repoUrl: "https://github.com/a18286583-alt/dev-yemen",
    },
    {
      id: "navy-digital-alsohipy",
      title: "NAVY DIGITAL — Alsohipy",
      slug: "navy-digital-alsohipy",
      category: "Brand Identity & Web Portfolio",
      year: "2025",
      client: "THABET ALSOHIPY",
      role: "Creative Director & Frontend Engineer",
      summary:
        "A refined personal technical identity and portfolio showcase under NAVY DIGITAL — highlighting modern interface engineering, responsive design systems, and bespoke digital experiences.",
      challenge:
        "Present a personal engineering brand with editorial poise, rapid load speeds, and clean Arabic-English readability across desktop and mobile screens.",
      approach:
        "Crafted a disciplined deep-navy visual system with structured typographic hierarchy, smooth transitions, and crisp project showcase modules.",
      outcome:
        "Shipped live at alsohipy.vercel.app as a signature digital identity showcasing interface craft and modern frontend architecture.",
      technologies: ["React", "TypeScript", "UI/UX Design", "Design Systems", "Vercel"],
      image: imgNavyDigital,
      plateSubtitle: "Technical Identity & Modern Digital Portfolio",
      gallery: [imgNavyDigital],
      liveUrl: "https://alsohipy.vercel.app/",
      repoUrl: "https://github.com/a18286583-alt",
    },
    {
      id: "aman-yemen-phones",
      title: "Aman Yemen — Lost & Found Phones",
      slug: "aman-yemen-phones",
      category: "Security & Civic Web Platform",
      year: "2025",
      client: "Community Protection Initiative",
      role: "Full-Stack Web Developer",
      summary:
        "A dedicated civic protection web platform for reporting, checking, and recovering lost or found smartphones across Yemen using quick device status lookup and community verification.",
      challenge:
        "Recovering lost or stolen smartphones in local markets requires a simple, reliable verification portal that anyone can search in seconds before buying or returning a device.",
      approach:
        "Engineered a clean, high-trust lookup and reporting interface optimized for low-bandwidth mobile connections with clear status feedback and direct reporting flows.",
      outcome:
        "Live at yemen-ph1.netlify.app, offering citizens and phone shops a practical security tool to verify and reunite lost devices with their owners.",
      technologies: ["Web Platform", "IMEI Lookup UX", "Responsive Arabic UI", "Netlify"],
      image: imgAmanYemen,
      plateSubtitle: "Lost & Found Smartphone Verification Platform",
      gallery: [imgAmanYemen],
      liveUrl: "https://yemen-ph1.netlify.app/",
      repoUrl: "https://github.com/a18286583-alt",
    },
    {
      id: "network-cinema-cafe-apk",
      title: "Local Network, Cinema & Internet Cafe APK Suite",
      slug: "network-cinema-cafe-apk",
      category: "Android APK & Local Network Portals",
      year: "2025",
      client: "Local Wi-Fi Networks & Internet Cafes",
      role: "Mobile & Network Application Developer",
      summary:
        "A suite of custom Android APK apps and local Wi-Fi portals built for fast browsing, local network movie streaming lounges (Istiraha), and internet cafe hotspot access management.",
      challenge:
        "Local Wi-Fi network subscribers and internet cafe visitors needed lightweight, zero-lag Android apps to browse local entertainment libraries, stream films smoothly, and manage network cards easily.",
      approach:
        "Developed streamlined Android APK clients paired with responsive hotspot portals optimized for local-area servers, instant movie playback, and clean card/session access.",
      outcome:
        "Deployed across local Wi-Fi networks and internet cafes, delivering smooth movie browsing, faster subscriber access, and higher daily engagement.",
      technologies: [
        "Android APK",
        "Wi-Fi Hotspot Portals",
        "Local Media Streaming",
        "MikroTik UI",
        "WebView",
      ],
      image: imgNetworkApk,
      plateSubtitle: "Android APK · Cinema Lounge · Internet Cafe",
      gallery: [imgNetworkApk],
      liveUrl: "",
      repoUrl: "https://github.com/a18286583-alt",
    },
    {
      id: "student-management-system",
      title: "Student Management System",
      slug: "student-management-system",
      category: "Enterprise & Education Software",
      year: "2025",
      client: "Educational Institutions",
      role: "Full-Stack Systems Developer",
      summary:
        "A comprehensive academic administration platform for managing student enrollment, daily attendance tracking, exam grades, class schedules, and instant institutional reporting.",
      challenge:
        "Schools and training institutes needed to replace manual spreadsheets with an organized, accurate system capable of tracking hundreds of student records effortlessly.",
      approach:
        "Built a structured management dashboard with student profiles, attendance logging, automated grade calculations, class scheduling, and exportable academic summaries.",
      outcome:
        "Reduced administrative workload and improved accuracy across attendance, grading, and student performance reporting.",
      technologies: [
        "TypeScript",
        "Database Architecture",
        "Dashboard UI",
        "Academic Reporting",
        "Full-Stack",
      ],
      image: "/assets/projects/student_management_preview.svg",
      plateSubtitle: "Attendance · Grades · Academic Records",
      gallery: ["/assets/projects/student_management_preview.svg"],
      liveUrl: "",
      repoUrl: "https://github.com/a18286583-alt",
    },
  ],
  about: {
    lead: "THABET ALSOHIPY — Creative Technology Studio dedicated to designing, developing, and innovating practical web platforms, interactive 3D experiences, and custom software solutions.",
    biography: [
      "I am Thabet Alsohipy, a creative technologist and full-stack software developer building modern web platforms, interactive 3D browser environments, local network & Android APK solutions, and institutional management systems.",
      "From community ecosystems like Yemen Devs and Tech Atlas to specialized products such as Dr. Amjed 3D Digital Dentistry, HIREX Yemen, Aman Yemen, and local network cinema apps, every project blends strong visual craft with real-world utility.",
    ],
    background:
      "Specialized in TypeScript, React, Three.js / WebGL, UI/UX engineering, Android APK network portals, and full-stack web applications serving clients and communities in Yemen and globally.",
    philosophy:
      "Design with architectural clarity, develop with engineering discipline, and innovate where spatial art meets practical technology.",
    experience: [
      {
        period: "Current",
        role: "Founder & Creative Technologist",
        organization: "THABET ALSOHIPY · Creative Technology Studio",
        summary:
          "Designing and shipping interactive 3D web experiences, community tech platforms, medical booking portals, Android network APK suites, and bespoke management systems.",
      },
    ],
    achievements: [
      "Launched multiple live web platforms including Yemen Devs, Tech Atlas (Dev Yemen), HIREX Yemen, Dr. Amjed 3D Dental, Aman Yemen, and NAVY DIGITAL.",
      "Built custom Android APK applications for local Wi-Fi networks, cinema streaming lounges, and internet cafes, alongside a full Student Management System.",
      "Published open-source repositories on GitHub (@a18286583-alt) including dev-yemen, Yemen-dev, Filefast-share, and Thabet-studio.",
    ],
  },
  skills: [
    {
      id: "development",
      title: "Development",
      focus:
        "Production-grade modern web engineering built for speed, scalability, and clean architecture.",
      capabilities: [
        "TypeScript & Modern JavaScript",
        "React & Component Architecture",
        "Full-Stack Web Applications",
        "API & Database Integration",
        "Performance Optimization",
      ],
    },
    {
      id: "ui-ux",
      title: "UI / UX Design",
      focus:
        "Clarity-driven interfaces, intentional typography, and effortless user journeys across desktop and mobile.",
      capabilities: [
        "Interaction Architecture",
        "Design Systems & Tokens",
        "Responsive & Mobile Ergonomics",
        "Prototyping & Wireframing",
        "Accessible Interface Craft",
      ],
    },
    {
      id: "threejs-webgl",
      title: "Three.js & WebGL",
      focus:
        "Real-time 3D browser environments with physically based materials, lighting, and reflections.",
      capabilities: [
        "Three.js Scene Architecture",
        "PBR Materials & Studio Lighting",
        "Planar & Environment Reflections",
        "Custom GLSL Shaders",
        "Mobile WebGL Optimization",
      ],
    },
    {
      id: "creative-coding",
      title: "Creative Coding",
      focus:
        "Expressive procedural geometry, algorithmic graphics, and interactive spatial installations.",
      capabilities: [
        "Procedural 3D Geometry",
        "Interactive Raycasting & Physics",
        "Canvas & Generative Systems",
        "Scroll-Driven Camera Choreography",
        "Spatial Data Visualization",
      ],
    },
    {
      id: "3d-visualization",
      title: "3D & Visualization",
      focus:
        "Architectural atmospheres, sculptural lighting studies, and photorealistic material direction.",
      capabilities: [
        "Architectural Visualization",
        "Sculptural Form Modeling",
        "Cinematic Camera Composition",
        "Color Grading & Tone Mapping",
        "Interactive Product Showcases",
      ],
    },
    {
      id: "motion-design",
      title: "Motion Design",
      focus:
        "Tactile, weighted transitions and scroll-synchronized animations that make digital spaces feel alive.",
      capabilities: [
        "GSAP Motion Choreography",
        "Spring & Damped Kinematics",
        "Micro-Interaction Design",
        "Cinematic Scene Transitions",
        "Reduced-Motion Accessibility",
      ],
    },
  ],
  services: [
    {
      id: "website-development",
      title: "Website Development",
      summary:
        "High-performance custom websites, studio flagships, and full-stack web platforms engineered with clean TypeScript and responsive precision.",
      deliverables: [
        "Bespoke Brand & Portfolio Sites",
        "Full-Stack React & TypeScript Apps",
        "CMS & Editable Studio Dashboards",
        "SEO, Speed & Mobile Optimization",
      ],
    },
    {
      id: "interactive-3d",
      title: "Interactive 3D Experiences",
      summary:
        "Immersive Three.js and WebGL worlds, virtual showrooms, architectural walkthroughs, and interactive product showcases running directly in the browser.",
      deliverables: [
        "Scroll-Driven 3D Environments",
        "Interactive Product Configurators",
        "Custom Shaders & Realistic Lighting",
        "Cross-Device WebGL Optimization",
      ],
    },
    {
      id: "creative-design",
      title: "Creative Design",
      summary:
        "Distinctive visual direction, geometric brand identity, UI/UX architecture, and cohesive design systems crafted to stand apart from templates.",
      deliverables: [
        "UI/UX & Product Art Direction",
        "Visual Identity & Custom Monograms",
        "Design Systems & Typography",
        "Interactive Prototypes & Motion",
      ],
    },
    {
      id: "digital-solutions",
      title: "Digital Solutions",
      summary:
        "End-to-end technical consulting and custom digital tools—including local network APK apps, streaming portals, and management systems.",
      deliverables: [
        "Android APK & Network Portal Apps",
        "Student & Institutional Systems",
        "Data Visualization Interfaces",
        "Launch Support & Long-Term Scaling",
      ],
    },
  ],
  socials: [
    {
      platform: "github",
      label: "GitHub",
      handle: "@a18286583-alt",
      url: "https://github.com/a18286583-alt",
    },
    {
      platform: "discord",
      label: "Discord",
      handle: "discord.gg/XNrwZXEe",
      url: "https://discord.gg/XNrwZXEe",
    },
    {
      platform: "linkedin",
      label: "LinkedIn",
      handle: "Alostora · Thabet Alsohipy",
      url: "https://ye.linkedin.com/in/alostora-undefined-102548452",
    },
    {
      platform: "instagram",
      label: "Instagram",
      handle: "@th_.al",
      url: "https://www.instagram.com/th_.al?evlk=MTExNDY0bXhqdG15Zw==",
    },
    {
      platform: "facebook",
      label: "Facebook",
      handle: "Thabet Alsohipy",
      url: "https://www.facebook.com/share/1AVSMxUd2q/",
    },
    {
      platform: "whatsapp",
      label: "WhatsApp",
      handle: "+967 7820446",
      url: "https://wa.me/9677820446",
    },
  ],
  contact: {
    invitation:
      "Have an ambitious website, interactive 3D studio, Android network app, or custom management system in mind? Reach out directly via WhatsApp (+967 7820446) or send a message below.",
    responseNote: "Direct response within 1–2 working days.",
    studioHours: "Available globally · Remote & Studio Collaborations",
  },
};

// Midnight Bronze — Luxury Architectural Technology studio material palette
export const scene = {
  wall: "#252624",
  floor: "#17191B",
  stone: "#292A29",
  frame: "#17191B",
  accent: "#A88B65",
  ink: "#E8E3DB",
  mount: "#202120",
};
