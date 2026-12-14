import type { PortfolioData, PortfolioProject, ServiceItem, SkillGroup } from "./content";

export type StudioLang = "ar" | "en";
export type StudioTheme = "light" | "dark";

export interface BlogArticle {
  id: string;
  date: string;
  category: string;
  readTime: string;
  title: string;
  excerpt: string;
  body: string[];
}

export interface StudioStrings {
  dir: "rtl" | "ltr";
  langSwitchLabel: string;
  langSwitchAria: string;
  themeLightLabel: string;
  themeDarkLabel: string;
  themeToggleAria: string;
  brandSubtitle: string;
  brandHeadline: string;
  nav: {
    home: string;
    works: string;
    about: string;
    skills: string;
    services: string;
    blog: string;
    socials: string;
    contact: string;
    menu: string;
    close: string;
    studioEditor: string;
  };
  intro: {
    exploreCta: string;
    contactCta: string;
    scrollHint: string;
  };
  controls: {
    previous: string;
    next: string;
    hideControls: string;
    showControls: string;
    mapAria: string;
    closePanel: string;
    directoryTitle: string;
  };
  cardAction: {
    project: string;
    about: string;
    skills: string;
    services: string;
    blog: string;
    socials: string;
    contact: string;
  };
  sections: {
    worksKicker: string;
    worksTitle: string;
    worksLead: string;
    manageProjects: string;
    liveDemo: string;
    sourceCode: string;
    viewDetails: string;
    challenge: string;
    approach: string;
    outcome: string;
    client: string;
    category: string;
    role: string;
    year: string;
    technologies: string;
    prevProject: string;
    nextProject: string;
    aboutKicker: string;
    aboutTitle: string;
    backgroundTitle: string;
    philosophyLabel: string;
    experienceTitle: string;
    highlightsTitle: string;
    downloadCv: string;
    editProfile: string;
    skillsKicker: string;
    skillsTitle: string;
    skillsLead: string;
    exploreServices: string;
    viewPortfolio: string;
    servicesKicker: string;
    servicesTitle: string;
    servicesLead: string;
    startProject: string;
    editServices: string;
    blogKicker: string;
    blogTitle: string;
    blogLead: string;
    readArticle: string;
    closeArticle: string;
    socialsKicker: string;
    socialsTitle: string;
    socialsLead: string;
    addInEditor: string;
    configure: string;
    editSocials: string;
    contactKicker: string;
    contactTitle: string;
    studioLabel: string;
    availabilityLabel: string;
    responseLabel: string;
    hoursLabel: string;
    addEmail: string;
    addWhatsapp: string;
    whatsapp: string;
    inquiryTitle: string;
    returnAtrium: string;
  };
  form: {
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    projectLabel: string;
    projectPlaceholder: string;
    send: string;
    sending: string;
    sent: string;
    tryAgain: string;
    errorNote: string;
  };
  kiosk3d: { id: string; label: string }[];
  wallExploreLabel: string;
  stopTitles: {
    about: string;
    aboutDiscipline: string;
    skills: string;
    skillsDiscipline: string;
    services: string;
    servicesDiscipline: string;
    socials: string;
    socialsDiscipline: string;
    contact: string;
    contactDiscipline: string;
  };
  blogArticles: BlogArticle[];
}

const AR_STRINGS: StudioStrings = {
  dir: "rtl",
  langSwitchLabel: "EN",
  langSwitchAria: "Switch to English",
  themeLightLabel: "فاتح",
  themeDarkLabel: "داكن",
  themeToggleAria: "تبديل المظهر الفاتح أو الداكن",
  brandSubtitle: "استوديو التقنية الإبداعية",
  brandHeadline: "نصمّم ونطوّر تجارب رقمية استثنائية.",
  nav: {
    home: "الرئيسية",
    works: "معرض الأعمال",
    about: "من أنا",
    skills: "المهارات",
    services: "الخدمات",
    blog: "المدونة",
    socials: "حساباتي",
    contact: "تواصل معي",
    menu: "القائمة",
    close: "إغلاق",
    studioEditor: "محرر الاستوديو",
  },
  intro: {
    exploreCta: "استكشف أعمالي",
    contactCta: "تواصل معي",
    scrollHint: "مرّر بهدوء للتجول داخل الاستوديو ثلاثي الأبعاد",
  },
  controls: {
    previous: "السابق",
    next: "التالي",
    hideControls: "إخفاء الواجهة",
    showControls: "إظهار الواجهة",
    mapAria: "خريطة التنقل داخل الاستوديو",
    closePanel: "إغلاق اللوحة",
    directoryTitle: "دليل الاستوديو",
  },
  cardAction: {
    project: "عرض تفاصيل المشروع",
    about: "قراءة السيرة",
    skills: "استعراض المهارات",
    services: "استكشاف الخدمات",
    blog: "قراءة المدونة",
    socials: "الحسابات الرسمية",
    contact: "التواصل المباشر",
  },
  sections: {
    worksKicker: "٠٢ · معرض الأعمال التفاعلي",
    worksTitle: "معرض الأعمال",
    worksLead:
      "مشاريع رقمية وتجارب ثلاثية الأبعاد معروضة على شاشات الاستوديو الزجاجية. اختر أي مشروع للانتقال إليه مباشرة واستعراض تفاصيله وتقنياته.",
    manageProjects: "إدارة المشاريع من محرر الاستوديو",
    liveDemo: "معاينة حية",
    sourceCode: "الكود المصدري",
    viewDetails: "التفاصيل",
    challenge: "التحدي",
    approach: "المنهجية والتقنية",
    outcome: "النتيجة",
    client: "العميل",
    category: "التصنيف",
    role: "الدور",
    year: "السنة",
    technologies: "التقنيات المستخدمة",
    prevProject: "المشروع السابق",
    nextProject: "المشروع التالي",
    aboutKicker: "٠٣ · من أنا",
    aboutTitle: "نبذة عن الاستوديو",
    backgroundTitle: "المسيرة والخبرة",
    philosophyLabel: "الفلسفة الإبداعية",
    experienceTitle: "الخبرات العملية",
    highlightsTitle: "أبرز المحطات",
    downloadCv: "تحميل السيرة الذاتية",
    editProfile: "تعديل الملف الشخصي",
    skillsKicker: "٠٤ · المهارات والتقنيات",
    skillsTitle: "المهارات",
    skillsLead:
      "قدرات متكاملة في تطوير الويب الحديث، الرسوميات ثلاثية الأبعاد بـ Three.js و WebGL، وتصميم الواجهات التفاعلية الفاخرة.",
    exploreServices: "استكشاف الخدمات",
    viewPortfolio: "تصفح معرض الأعمال",
    servicesKicker: "٠٥ · خدمات الاستوديو",
    servicesTitle: "الخدمات",
    servicesLead:
      "حلول رقمية متكاملة تجمع بين الهندسة البرمجية الدقيقة، التصميم الإبداعي، والتجارب التفاعلية ثلاثية الأبعاد.",
    startProject: "ابدأ مشروعك",
    editServices: "تعديل الخدمات",
    blogKicker: "٠٦ · المدونة والمقالات التقنية",
    blogTitle: "المدونة",
    blogLead:
      "أفكار ودراسات عملية حول العمارة الرقمية، الإضاءة في WebGL، تصميم واجهات Glassmorphism، وبناء تجارب ويب خالدة.",
    readArticle: "قراءة المقال",
    closeArticle: "العودة للمقالات",
    socialsKicker: "٠٧ · الهوية الرقمية",
    socialsTitle: "الحسابات الاجتماعية",
    socialsLead:
      "القنوات الرسمية لـ THABET ALSOHIPY. يمكنك ربط وتحديث حساباتك الحقيقية في أي وقت من محرر الاستوديو.",
    addInEditor: "أضف الرابط من محرر الاستوديو",
    configure: "إعداد",
    editSocials: "تعديل الروابط في محرر الاستوديو",
    contactKicker: "٠٨ · التواصل والتعاون",
    contactTitle: "تواصل معي",
    studioLabel: "الاستوديو",
    availabilityLabel: "التوفر",
    responseLabel: "سرعة الرد",
    hoursLabel: "نطاق العمل",
    addEmail: "أضف البريد الإلكتروني من المحرر",
    addWhatsapp: "أضف واتساب",
    whatsapp: "واتساب",
    inquiryTitle: "أرسل تفاصيل مشروعك",
    returnAtrium: "العودة للقاعة الرئيسية",
  },
  form: {
    nameLabel: "الاسم",
    namePlaceholder: "الاسم الكامل",
    emailLabel: "البريد الإلكتروني",
    emailPlaceholder: "name@studio.com",
    projectLabel: "تفاصيل المشروع",
    projectPlaceholder: "أخبرني عن الفكرة أو المشروع الذي نرغب ببنائه معاً...",
    send: "إرسال الرسالة",
    sending: "جارٍ الإرسال...",
    sent: "تم إرسال رسالتك بنجاح",
    tryAgain: "إعادة المحاولة",
    errorNote: "تعذر إرسال الرسالة حالياً. يرجى المحاولة مرة أخرى.",
  },
  kiosk3d: [
    { id: "works", label: "Portfolio" },
    { id: "about", label: "About Me" },
    { id: "skills", label: "Skills" },
    { id: "services", label: "Services" },
    { id: "blog", label: "Blog" },
    { id: "contact", label: "Contact" },
  ],
  wallExploreLabel: "استكشف أعمالي",
  stopTitles: {
    about: "من أنا",
    aboutDiscipline: "المنحوتة المركزية والهوية",
    skills: "المهارات والتقنيات",
    skillsDiscipline: "الكرة الرقمية التفاعلية",
    services: "الخدمات",
    servicesDiscipline: "حلول الاستوديو",
    socials: "الحسابات الاجتماعية",
    socialsDiscipline: "القنوات الرسمية",
    contact: "تواصل معي",
    contactDiscipline: "لوحة التواصل المباشر",
  },
  blogArticles: [
    {
      id: "spatial-glassmorphism",
      date: "٢٠٢٦",
      category: "تصميم الواجهات",
      readTime: "٤ دقائق للقراءة",
      title: "هندسة واجهات Glassmorphism فوق المشاهد ثلاثية الأبعاد",
      excerpt:
        "كيف نحقق توازناً بصرياً بين الشفافية الزجاجية الراقية ووضوح القراءة فوق الرخام العاكس والإضاءة المعمارية الفاتحة.",
      body: [
        "نجاح الواجهة الزجاجية لا يعتمد على زيادة التعتيم أو التمويه العشوائي، بل على ضبط طبقات الضوء والحدود الرفيعة والظلال الناعمة بحيث تبدو اللوحات جزءاً طبيعياً من الفراغ المعماري.",
        "في البيئات الفاتحة المضاءة بضوء النهار، يمنح الجمع بين طبقة بيضاء شبه شفافة وحدود مضيئة ونص بحبر داكن عميق تبايناً مريحاً للعين يحافظ على إشراق المشهد ثلاثي الأبعاد خلف الواجهة.",
      ],
    },
    {
      id: "light-luxury-webgl",
      date: "٢٠٢٦",
      category: "Three.js و WebGL",
      readTime: "٥ دقائق للقراءة",
      title: "الإضاءة المعمارية الفاتحة والانعكاسات الواقعية في المتصفح",
      excerpt:
        "تحويل المشاهد ثلاثية الأبعاد إلى فضاءات عاجية مضيئة دون فقدان العمق أو الظلال أو بريق الذهب الشامبانيا.",
      body: [
        "التحدي الأكبر في الثيمات الفاتحة ثلاثية الأبعاد هو تجنب المظهر الأبيض المسطح. الحل يكمن في الموازنة بين ضوء الشمس الطبيعي الدافئ القادم من النوافذ العملاقة، والإضاءة المحيطية الباردة الخفيفة، وخرائط البيئة الانعكاسية للمعادن المصقولة.",
        "عندما تنعكس الحلقات الذهبية والمنحوتة المعدنية بهدوء فوق أرضية الرخام العاجي، يكتسب الفراغ إحساساً ملموساً بالعمق والفخامة دون الحاجة لتوهجات نيون مصطنعة.",
      ],
    },
    {
      id: "calm-scroll-choreography",
      date: "٢٠٢٥",
      category: "تجربة المستخدم",
      readTime: "٣ دقائق للقراءة",
      title: "إيقاع التمرير الطبيعي في المواقع المعمارية ثلاثية الأبعاد",
      excerpt:
        "لماذا تصنع حركة الكاميرا الهادئة والمتزنة فارقاً كبيراً في استكشاف الأعمال الرقمية والشعور بالمكان.",
      body: [
        "الحركة السريعة تفقد الزائر الإحساس بالمقياس المعماري وتجعله يتجاوز التفاصيل قبل تأملها. ضبط استجابة عجلة الفأرة واللمس مع تخميد حركي تدريجي يحوّل التمرير إلى نزهة هادئة داخل الاستوديو.",
        "كل محطة عرض يجب أن تستقبل الكاميرا بانسيابية، بينما تبقى خيارات التنقل السريع عبر القائمة الزجاجية وخريطة المعرض في متناول اليد دائماً.",
      ],
    },
  ],
};

const EN_STRINGS: StudioStrings = {
  dir: "ltr",
  langSwitchLabel: "عربي",
  langSwitchAria: "التبديل إلى العربية",
  themeLightLabel: "Light",
  themeDarkLabel: "Dark",
  themeToggleAria: "Toggle Light or Dark Studio Theme",
  brandSubtitle: "CREATIVE TECHNOLOGY STUDIO",
  brandHeadline: "Building extraordinary digital experiences.",
  nav: {
    home: "Home",
    works: "Portfolio",
    about: "About Me",
    skills: "Skills",
    services: "Services",
    blog: "Blog",
    socials: "Socials",
    contact: "Contact",
    menu: "Menu",
    close: "Close",
    studioEditor: "Studio Editor",
  },
  intro: {
    exploreCta: "Explore My Work",
    contactCta: "Contact Me",
    scrollHint: "Scroll gently to walk through the 3D architectural studio",
  },
  controls: {
    previous: "Previous",
    next: "Next",
    hideControls: "Hide Controls",
    showControls: "Show Controls",
    mapAria: "Studio navigation map",
    closePanel: "Close panel",
    directoryTitle: "Studio Directory",
  },
  cardAction: {
    project: "View Project",
    about: "Read About",
    skills: "View Skills",
    services: "View Services",
    blog: "Read Blog",
    socials: "Open Channels",
    contact: "Contact Studio",
  },
  sections: {
    worksKicker: "02 · Portfolio Exhibition",
    worksTitle: "Portfolio",
    worksLead:
      "Interactive projects displayed across the studio's architectural screens and glass panels. Select any project to inspect details, stack, and live links.",
    manageProjects: "Manage Projects in Studio Editor",
    liveDemo: "Live Demo",
    sourceCode: "Source Code",
    viewDetails: "Details",
    challenge: "Challenge",
    approach: "Approach",
    outcome: "Outcome",
    client: "Client",
    category: "Category",
    role: "Role",
    year: "Year",
    technologies: "Technologies",
    prevProject: "Previous Project",
    nextProject: "Next Project",
    aboutKicker: "03 · About Me",
    aboutTitle: "About Studio",
    backgroundTitle: "Professional Background",
    philosophyLabel: "Creative Philosophy",
    experienceTitle: "Experience",
    highlightsTitle: "Highlights",
    downloadCv: "Download CV",
    editProfile: "Edit Profile",
    skillsKicker: "04 · Skills & Capabilities",
    skillsTitle: "Skills",
    skillsLead:
      "Modern web engineering, Three.js & WebGL spatial environments, creative coding, and refined UI/UX craft.",
    exploreServices: "Explore Services",
    viewPortfolio: "View Portfolio",
    servicesKicker: "05 · Studio Services",
    servicesTitle: "Services",
    servicesLead:
      "Tailored website development, interactive 3D experiences, creative design, and end-to-end digital solutions.",
    startProject: "Start a Project",
    editServices: "Edit Services",
    blogKicker: "06 · Studio Journal",
    blogTitle: "Blog",
    blogLead:
      "Notes and architectural studies on spatial WebGL lighting, refined glassmorphism UI, and interactive web engineering.",
    readArticle: "Read Article",
    closeArticle: "Back to Articles",
    socialsKicker: "07 · Social Identity",
    socialsTitle: "Social Identity",
    socialsLead:
      "Official digital channels for THABET ALSOHIPY. Connect or update your real links anytime in the Studio Editor.",
    addInEditor: "Add your link in Studio Editor",
    configure: "Configure",
    editSocials: "Edit Social Links in Studio Editor",
    contactKicker: "08 · Contact & Collaborations",
    contactTitle: "Contact Me",
    studioLabel: "Studio",
    availabilityLabel: "Availability",
    responseLabel: "Response",
    hoursLabel: "Hours",
    addEmail: "Add Email in Studio Editor",
    addWhatsapp: "Add WhatsApp",
    whatsapp: "WhatsApp",
    inquiryTitle: "Project & Collaboration Inquiry",
    returnAtrium: "Return to Atrium",
  },
  form: {
    nameLabel: "Name",
    namePlaceholder: "Your name",
    emailLabel: "Email",
    emailPlaceholder: "you@studio.com",
    projectLabel: "Project",
    projectPlaceholder: "Tell me about what we are building together...",
    send: "Send Message",
    sending: "Sending...",
    sent: "Message sent",
    tryAgain: "Try again",
    errorNote: "The message could not be sent. Please try again.",
  },
  kiosk3d: [
    { id: "works", label: "Portfolio" },
    { id: "about", label: "About Me" },
    { id: "skills", label: "Skills" },
    { id: "services", label: "Services" },
    { id: "blog", label: "Blog" },
    { id: "contact", label: "Contact" },
  ],
  wallExploreLabel: "Explore My Work",
  stopTitles: {
    about: "About Me",
    aboutDiscipline: "Central Sculpture & Identity",
    skills: "Skills & Technology",
    skillsDiscipline: "Digital Globe",
    services: "Services",
    servicesDiscipline: "Studio Offerings",
    socials: "Social Identity",
    socialsDiscipline: "Official Channels",
    contact: "Contact",
    contactDiscipline: "Studio Directory",
  },
  blogArticles: [
    {
      id: "spatial-glassmorphism",
      date: "2026",
      category: "Interface Craft",
      readTime: "4 min read",
      title: "Designing Architectural Glassmorphism Over 3D Spaces",
      excerpt:
        "Balancing translucent glass depth, subtle white borders, and effortless readability over bright reflective marble.",
      body: [
        "Great glassmorphism is never about heavy blur everywhere. It is about calibrated translucency, crisp hairline rims, and subtle elevation shadows that feel physically anchored to the architecture behind them.",
        "In a luminous ivory studio, pairing soft frosted glass with deep charcoal ink preserves effortless WCAG legibility while letting the sunlight, marble reflections, and golden sculpture breathe.",
      ],
    },
    {
      id: "light-luxury-webgl",
      date: "2026",
      category: "Three.js & WebGL",
      readTime: "5 min read",
      title: "Light Luxury PBR Lighting and Reflections on the Web",
      excerpt:
        "Crafting bright ivory stone, champagne gold, and realistic floor reflections without washing out depth and shadow.",
      body: [
        "Light-toned 3D environments fail when lit uniformly. Real architectural warmth comes from directional daylight through panoramic glazing, bounced indirect fill, and calibrated metallic environment maps.",
        "When suspended champagne-gold rings and a polished central ribbon sculpture reflect cleanly across pale Calacatta marble, the room gains calm monumentality without artificial neon glow.",
      ],
    },
    {
      id: "calm-scroll-choreography",
      date: "2025",
      category: "Interaction Design",
      readTime: "3 min read",
      title: "Natural Scroll Pacing in 3D Architectural Portfolios",
      excerpt:
        "Why measured camera velocity and exponential damping turn web scrolling into a physical gallery walk.",
      body: [
        "Over-sensitive scrolling robs a 3D space of scale. Tuning wheel and touch sensitivity with smooth damping lets visitors absorb architecture, lighting, and exhibits at an unhurried human rhythm.",
        "Combining gentle scroll walking with instant glass navigation and a miniature floor plan gives both atmospheric immersion and direct access to every project.",
      ],
    },
  ],
};

export function getStudioStrings(lang: StudioLang): StudioStrings {
  return lang === "ar" ? AR_STRINGS : EN_STRINGS;
}

const AR_PROJECT_MAP: Record<
  string,
  Pick<
    PortfolioProject,
    "title" | "category" | "client" | "role" | "summary" | "challenge" | "approach" | "outcome"
  >
> = {
  "yemen-devs": {
    title: "Yemen Devs — ملتقى مبرمجي اليمن",
    category: "منصة مجتمع المطورين",
    client: "المجتمع اليمني للمطورين",
    role: "المؤسس ومطور الويب الرئيسي",
    summary:
      "منصة ومجتمع رقمي متكامل يجمع المبرمجين والمبدعين التقنيين اليمنيين في الداخل والمهجر لتبادل الخبرات، استعراض المشاريع البرمجية، والتعلم التعاوني.",
    challenge:
      "حاجة المطورين اليمنيين إلى منصة عربية عصرية وموحدة تتيح التواصل التقني واستعراض المشاريع المفتوحة وبناء شبكة مهنية فاعلة.",
    approach:
      "تطوير منصة ويب عالية الأداء بهوية بصرية تقنية مميزة، تشمل المنتديات، دليل المشاريع، ومسارات التعلم بتجربة سلسة على الجوال وسطح المكتب.",
    outcome:
      "إطلاق المنصة بنجاح على yemen-devs.vercel.app لتصبح نقطة التقاء تقنية فاعلة للمواهب البرمجية اليمنية.",
  },
  "hirex-yemen": {
    title: "HIREX — رحلة اكتشاف الفرص في اليمن",
    category: "منصة التوظيف والفرص المهنية",
    client: "مبادرة HIREX",
    role: "مصمم المنتج ومطور الواجهات",
    summary:
      "منصة تفاعلية لاكتشاف الفرص المهنية والوظائف في اليمن، تربط الكفاءات الطموحة بالشركات والمؤسسات عبر تجربة بحث وتصفية ذكية وسريعة.",
    challenge:
      "تسهيل وصول الباحثين عن العمل إلى فرص موثوقة وواضحة ضمن واجهة منظمة وسريعة الاستجابة على مختلف سرعات الإنترنت.",
    approach:
      "بناء هوية بصرية حديثة وواجهة استخدام عربية مرنة مع بطاقات فرص واضحة وفلاتر بحث دقيقة تسهل التصفح والتقديم.",
    outcome:
      "موقع حي وسريع الاستجابة منشور على Netlify يمنح المستخدمين تجربة واضحة وفعالة لاستكشاف الفرص.",
  },
  "dr-amjed-dental": {
    title: "د. أمجد الصهيبي — طب الأسنان الرقمي ثلاثي الأبعاد",
    category: "تجربة طبية ثلاثية الأبعاد وحجز مواعيد",
    client: "عيادة د. أمجد عبد الله الصهيبي",
    role: "مهندس تجارب 3D ومصمم UI/UX",
    summary:
      "الموقع الطبي التفاعلي للدكتور أمجد عبد الله الصهيبي — يتيح للمرضى استكشاف تشريح الأسنان والفك بشكل ثلاثي الأبعاد، طلب الاستشارات، وحجز المواعيد إلكترونياً بوضوح ودقة.",
    challenge:
      "تقديم تجربة طبية رقمية فاخرة وبسيطة تساعد المريض على فهم حالته وإجراءات العلاج بثقة قبل زيارة العيادة.",
    approach:
      "دمج العرض ثلاثي الأبعاد التفاعلي لتشريح الأسنان مع واجهة عربية هادئة وقسم حجز مواعيد مباشر وسريع التفاعل.",
    outcome:
      "منصة طبية حية تجمع بين الابتكار ثلاثي الأبعاد وسهولة حجز المواعيد والاستشارات للمرضى.",
  },
  "dev-yemen-atlas": {
    title: "أطلس التقنية — Dev Yemen",
    category: "منصة المشاريع والذكاء الاصطناعي",
    client: "منظومة Dev Yemen",
    role: "مهندس معمارية البرمجيات",
    summary:
      "منصة مجتمعية عربية متكاملة للمشاريع البرمجية، دليل نماذج الذكاء الاصطناعي، بيئات العمل الجاهزة، فحص توافق الأجهزة، ومختبر الأفكار التقنية.",
    challenge:
      "تجميع أدوات المطورين ونماذج الذكاء الاصطناعي وفحص توافق الأجهزة في منصة عربية واحدة سهلة الاستخدام والوصول.",
    approach:
      "هندسة تطبيق TypeScript و React معياري يوفر دليلاً منظماً للمشاريع وبيئات التطوير وأدوات تقييم توافق العتاد.",
    outcome:
      "إطلاق المنصة على Vercel مع إتاحة الكود المصدري على GitHub لخدمة المطورين والطلاب التقنيين.",
  },
  "navy-digital-alsohipy": {
    title: "NAVY DIGITAL — معرض ثابت الصهيبي",
    category: "الهوية التقنية ومعرض الأعمال",
    client: "THABET ALSOHIPY",
    role: "مخرج إبداعي ومطور واجهات أمامية",
    summary:
      "الهوية التقنية ومعرض أعمال ثابت الصهيبي تحت علامة NAVY DIGITAL — يستعرض تصميم وتطوير الواجهات الحديثة والتجارب الرقمية المتقنة.",
    challenge:
      "إبراز الهوية التقنية الشخصية بأسلوب بصري أنيق وسريع التحميل مع الحفاظ على وضوح القراءة والتنقل على كل الأجهزة.",
    approach:
      "تصميم نظام بصري متماسك بدرجات الكحلي الداكن واللمسات المعدنية الدافئة مع بنية مكونات نظيفة ومتجاوبة.",
    outcome:
      "موقع شخصي حي على alsohipy.vercel.app يعكس الحرفية في تصميم الواجهات وهندسة الويب الحديثة.",
  },
  "aman-yemen-phones": {
    title: "أمان اليمن — منصة الهواتف المفقودة والمعثور عليها",
    category: "منصة أمنية ومجتمعية",
    client: "مبادرة أمان اليمن",
    role: "مطور ويب متكامل",
    summary:
      "منصة رقمية مخصصة للإبلاغ عن الهواتف المفقودة والمعثور عليها والتحقق من حالة الأجهزة في اليمن بسرعة وموثوقية.",
    challenge:
      "توفير أداة موثوقة وسريعة تتيح للمواطنين ومحلات الهواتف فحص حالة الأجهزة المفقودة وتسهيل إعادتها لأصحابها.",
    approach:
      "تطوير بوابة بحث وإبلاغ عربية مبسطة وخفيفة الحجم تعمل بكفاءة عالية على الهواتف الذكية وتعرض نتائج التحقق بوضوح.",
    outcome:
      "إطلاق المنصة على yemen-ph1.netlify.app كخدمة مجتمعية عملية تعزز الأمان وتساعد في استعادة الهواتف المفقودة.",
  },
  "network-cinema-cafe-apk": {
    title: "تطبيقات الشبكات واستراحة الأفلام ومقهى النت (APK)",
    category: "تطبيقات أندرويد APK وبوابات الشبكات",
    client: "شبكات الواي فاي المحلية ومقاهي الإنترنت",
    role: "مطور تطبيقات أندرويد وبوابات شبكات",
    summary:
      "مجموعة تطبيقات أندرويد APK وبوابات شبكات محلية مصممة لسهولة التصفح، مشاهدة الأفلام عبر استراحة الشبكة المحلية، وإدارة دخول وتصفح مقاهي الإنترنت بسلاسة.",
    challenge:
      "تقديم تجربة استخدام سريعة ومريحة لمشتركي الشبكات المحلية ومقاهي الإنترنت لمشاهدة الأفلام وتصفح خدمات الشبكة دون تعقيد أو بطء.",
    approach:
      "تطوير تطبيقات APK خفيفة وسريعة الاستجابة متكاملة مع السيرفرات المحلية واستراحات الأفلام وصفحات الدخول للشبكات.",
    outcome:
      "تجربة تصفح ومشاهدة سلسة ومستقرة رفعت رضا المستخدمين وسهّلت الوصول لخدمات الشبكة المحلية ومقاهي النت.",
  },
  "student-management-system": {
    title: "نظام إدارة الطلاب",
    category: "أنظمة الإدارة والتعليم",
    client: "المؤسسات التعليمية والمدارس",
    role: "مطور أنظمة متكاملة",
    summary:
      "نظام إداري وأكاديمي متكامل لإدارة بيانات الطلاب، متابعة الحضور والغياب اليومي، رصد الدرجات والنتائج، تنظيم الجداول الدراسية، وإصدار التقارير.",
    challenge:
      "استبدال السجلات الورقية والجداول المتفرقة بنظام رقمي دقيق ومنظم يسهل عمل الإدارة والمعلمين.",
    approach:
      "بناء لوحة تحكم منظمة بقاعدة بيانات مترابطة لإدارة ملفات الطلاب، الحضور، الدرجات، والتقارير الأكاديمية الفورية.",
    outcome:
      "تنظيم العمل الإداري وتقليل الأخطاء وتسريع استخراج الكشوفات والتقارير الطلابية بدقة عالية.",
  },
};

const AR_SKILL_MAP: Record<string, Pick<SkillGroup, "title" | "focus" | "capabilities">> = {
  development: {
    title: "تطوير الويب الحديث",
    focus: "هندسة برمجية متقنة لتطبيقات ومواقع عالية الأداء وقابلة للتوسع.",
    capabilities: [
      "TypeScript و JavaScript الحديثة",
      "تطوير تطبيقات React المتكاملة",
      "هندسة تطبيقات الويب الكاملة",
      "تكامل قواعد البيانات وواجهات API",
      "تحسين الأداء وسرعة التحميل",
    ],
  },
  "ui-ux": {
    title: "تصميم واجهات وتجربة المستخدم",
    focus: "واجهات واضحة وأنيقة بتسلسل بصري مدروس وتجربة سلسة على كل الشاشات.",
    capabilities: [
      "هندسة التفاعل وتجربة المستخدم",
      "أنظمة التصميم وواجهات Glassmorphism",
      "تصميم متجاوب ومريح للمس على الهاتف",
      "دعم العربية RTL واللغات المتعددة",
      "النماذج التفاعلية والهوية البصرية",
    ],
  },
  "threejs-webgl": {
    title: "Three.js و WebGL",
    focus: "بناء بيئات ثلاثية الأبعاد واقعية داخل المتصفح بإضاءة وخامات وانعكاسات فيزيائية.",
    capabilities: [
      "هندسة مشاهد Three.js المعمارية",
      "خامات PBR وإضاءة الاستوديو الواقعية",
      "انعكاسات الرخام والبيئة المحيطة",
      "تخصيص المظللات GLSL",
      "تحسين أداء WebGL على الهواتف",
    ],
  },
  "creative-coding": {
    title: "البرمجة الإبداعية",
    focus: "منحوتات رقمية وتصاميم إجرائية وتجارب مكانية تفاعلية مبتكرة.",
    capabilities: [
      "النمذجة الهندسية الإجرائية ثلاثية الأبعاد",
      "التفاعل المباشر بالـ Raycasting",
      "الرسوميات التوليدية وتقنيات Canvas",
      "تزامن حركة الكاميرا مع التمرير",
      "التصوير التفاعلي للبيانات",
    ],
  },
  "3d-visualization": {
    title: "التصور المعماري ثلاثي الأبعاد",
    focus: "أجواء معمارية راقية ودراسات إضاءة وخامات تجمع بين الفخامة والواقعية.",
    capabilities: [
      "التصور المعماري الداخلي الفاخر",
      "تصميم المنحوتات والتكوينات الفراغية",
      "الإخراج السينمائي لزوايا الكاميرا",
      "توازن الألوان والإضاءة المعمارية",
      "عروض المنتجات التفاعلية",
    ],
  },
  "motion-design": {
    title: "تصميم الحركة التفاعلية",
    focus: "انتقالات هادئة وموزونة تمنح الواجهة والفضاء المعماري إحساساً طبيعياً بالحياة.",
    capabilities: [
      "تحريك الكاميرا والانتقالات الانسيابية",
      "التخميد الفيزيائي الطبيعي للحركة",
      "التفاعلات الدقيقة لعناصر الواجهة",
      "تزامن التمرير مع السرد البصري",
      "احترام تفضيلات تقليل الحركة",
    ],
  },
};

const AR_SERVICE_MAP: Record<string, Pick<ServiceItem, "title" | "summary" | "deliverables">> = {
  "website-development": {
    title: "تطوير المواقع والمنصات",
    summary:
      "تطوير مواقع شخصية ومنصات رقمية متكاملة بأداء فائق، كود نظيف، وتجاوب مثالي مع اللغة العربية والإنجليزية.",
    deliverables: [
      "مواقع هوية شخصية واستوديوهات إبداعية",
      "تطبيقات ويب متكاملة بـ React و TypeScript",
      "لوحات تحكم وتخصيص محتوى مرنة",
      "تحسين محركات البحث والسرعة على الجوال",
    ],
  },
  "interactive-3d": {
    title: "تجارب ثلاثية الأبعاد تفاعلية",
    summary:
      "تصميم وبناء معارض افتراضية واستوديوهات معمارية ثلاثية الأبعاد وعروض طبية ومنتجات تعمل بسلاسة مباشرة داخل المتصفح.",
    deliverables: [
      "جولات معمارية ثلاثية الأبعاد بالتمرير",
      "معارض وعروض منتجات وطبية تفاعلية",
      "إضاءة معمارية وخامات فيزيائية واقعية",
      "ضبط الأداء للهواتف والمتصفحات الحديثة",
    ],
  },
  "creative-design": {
    title: "التصميم الإبداعي والهوية",
    summary:
      "صياغة توجه بصري فاخر، شعارات هندسية مميزة، وواجهات زجاجية Glassmorphism بعيدة عن القوالب التقليدية.",
    deliverables: [
      "تصميم واجهات UI/UX عالية الفخامة",
      "بناء الهوية البصرية والشعارات الهندسية",
      "أنظمة تصميم وتنسيق خطوط احترافية",
      "تصميم الحركة والتفاعلات الدقيقة",
    ],
  },
  "digital-solutions": {
    title: "الحلول التقنية والأنظمة الخاصة",
    summary:
      "تطوير حلول برمجية عملية تشمل تطبيقات الشبكات والأفلام (APK)، أنظمة إدارة الطلاب، والمنصات المجتمعية.",
    deliverables: [
      "تطبيقات أندرويد APK وبوابات الشبكات المحلية",
      "أنظمة إدارة الطلاب والمؤسسات التعليمية",
      "واجهات عرض بيانات ولوحات تحكم تفاعلية",
      "دعم الإطلاق والتطوير المستمر",
    ],
  },
};

/**
 * Localizes default portfolio items to crisp Arabic when `lang === "ar"` while preserving
 * any custom user edits made inside the Studio Editor.
 */
export function localizePortfolioData(data: PortfolioData, lang: StudioLang): PortfolioData {
  if (lang === "en") return data;

  const isDefaultHeadline =
    data.identity.headline === "Building extraordinary digital experiences.";
  const isDefaultIntro = data.identity.intro.startsWith("Welcome to the interactive 3D");
  const isDefaultAvail = data.identity.availability.startsWith("Available for select");

  return {
    ...data,
    identity: {
      ...data.identity,
      headline: isDefaultHeadline ? "نصمّم ونطوّر تجارب رقمية استثنائية." : data.identity.headline,
      intro: isDefaultIntro
        ? "مرحباً بك في الاستوديو التقني ثلاثي الأبعاد لـ THABET ALSOHIPY. مرّر بهدوء للتجول بين المشاريع الحية والتطبيقات والأنظمة."
        : data.identity.intro,
      availability: isDefaultAvail
        ? "متاح لمشاريع مختارة وتعاونات إبداعية"
        : data.identity.availability,
    },
    about: {
      ...data.about,
      lead: data.about.lead.startsWith("THABET ALSOHIPY — Creative Technology Studio")
        ? "THABET ALSOHIPY — استوديو تقنية إبداعية متخصص في تصميم وتطوير المنصات الرقمية، التجارب ثلاثية الأبعاد، وتطبيقات الشبكات والأنظمة الإدارية."
        : data.about.lead,
      biography: data.about.biography[0]?.startsWith("I am Thabet Alsohipy")
        ? [
            "أنا ثابت الصهيبي، مطور تقنية إبداعية وبرمجيات متكاملة، أعمل على بناء منصات ويب حديثة، تجارب تفاعلية ثلاثية الأبعاد، تطبيقات أندرويد APK للشبكات المحلية واستراحات الأفلام، وأنظمة إدارة تعليمية وإدارية.",
            "من المنصات المجتمعية مثل ملتقى مبرمجي اليمن (Yemen Devs) وأطلس التقنية، إلى المشاريع المتخصصة مثل عيادة د. أمجد ثلاثية الأبعاد و HIREX وأمان اليمن و NAVY DIGITAL، يجمع كل عمل بين الفخامة البصرية والفائدة العملية الحقيقية.",
          ]
        : data.about.biography,
      background: data.about.background.startsWith("Specialized in TypeScript")
        ? "متخصص في TypeScript و React و Three.js / WebGL، وتصميم واجهات UI/UX، وتطوير تطبيقات أندرويد APK وبوابات الشبكات والمنصات المتكاملة."
        : data.about.background,
      philosophy: data.about.philosophy.startsWith("Design with architectural clarity")
        ? "التصميم بوضوح معماري، والتطوير بانضباط هندسي، والابتكار حيث يلتقي الفن الفراغي بالتقنية العملية."
        : data.about.philosophy,
      experience: data.about.experience.map((item) =>
        item.role === "Founder & Creative Technologist"
          ? {
              period: "حالياً",
              role: "مؤسس ومطور تقنية إبداعية",
              organization: "THABET ALSOHIPY · استوديو التقنية الإبداعية",
              summary:
                "تصميم وإطلاق تجارب ويب ثلاثية الأبعاد، منصات مجتمعية وتقنية، بوابات حجز طبية، تطبيقات شبكات واستراحات أفلام APK، وأنظمة إدارة طلاب.",
            }
          : item,
      ),
      achievements: data.about.achievements[0]?.startsWith("Launched multiple live web platforms")
        ? [
            "إطلاق عدة منصات ويب حية تشمل Yemen Devs، أطلس التقنية (Dev Yemen)، HIREX اليمن، عيادة د. أمجد ثلاثية الأبعاد، أمان اليمن، و NAVY DIGITAL.",
            "تطوير تطبيقات أندرويد APK مخصصة لشبكات الواي فاي المحلية واستراحات الأفلام ومقاهي الإنترنت، إلى جانب بناء نظام إدارة الطلاب.",
            "نشر مشاريع برمجية مفتوحة المصدر على GitHub (@a18286583-alt) تشمل dev-yemen و Yemen-dev و Filefast-share و Thabet-studio.",
          ]
        : data.about.achievements,
    },
    projects: data.projects.map((p) => {
      const ar = AR_PROJECT_MAP[p.id];
      if (!ar) return p;
      return { ...p, ...ar };
    }),
    skills: data.skills.map((s) => {
      const ar = AR_SKILL_MAP[s.id];
      if (!ar) return s;
      return { ...s, ...ar };
    }),
    services: data.services.map((s) => {
      const ar = AR_SERVICE_MAP[s.id];
      if (!ar) return s;
      return { ...s, ...ar };
    }),
    socials: data.socials.map((soc) => ({
      ...soc,
      handle:
        soc.handle === "Add your link in Studio Editor"
          ? "أضف الرابط من محرر الاستوديو"
          : soc.handle,
    })),
    contact: {
      invitation: data.contact.invitation.startsWith("Have an ambitious website")
        ? "هل لديك فكرة موقع فاخر أو تجربة ثلاثية الأبعاد أو تطبيق شبكة أو نظام إدارة مخصص؟ تواصل معي مباشرة عبر واتساب (+967 7820446) أو أرسل رسالتك أدناه."
        : data.contact.invitation,
      responseNote:
        data.contact.responseNote === "Direct response within 1–2 working days."
          ? "رد مباشر خلال ١ إلى ٢ يوم عمل."
          : data.contact.responseNote,
      studioHours: data.contact.studioHours.startsWith("Available globally")
        ? "متاح عالمياً · تعاون عن بُعد ومشاريع خاصة"
        : data.contact.studioHours,
    },
  };
}
