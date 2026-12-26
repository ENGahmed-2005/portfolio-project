export type Language = "en" | "ar";
export const email = "ahmedkahlout258@gmail.com";
export const profiles = {
  GitHub: "https://github.com/ENGahmed-2005",
  LinkedIn: "https://www.linkedin.com/in/ahmed-alkahlout/",
  TAQAT: "https://www.taqat-gaza.com/en/talents/%D8%A3%D8%AD%D9%85%D8%AF-%D8%A7%D9%84%D9%83%D8%AD%D9%84%D9%88%D8%AA",
};
export const cvPath = "/media/ahmed-kahlout-cv.pdf";
export const projectSlugs = ["menupilot", "khotwa", "rukza"] as const;
export type ProjectSlug = (typeof projectSlugs)[number];
export const sectionSlugs = ["explore", "process", "experience", "profile"] as const;
export type SectionSlug = (typeof sectionSlugs)[number];
export type PageSlug = ProjectSlug | SectionSlug;

export function pagePath(lang: Language, slug?: PageSlug) {
  const base = lang === "ar" ? "/ar/" : "/";
  if (!slug) return base;
  return base + (isProjectSlug(slug) ? "work/" : "") + slug + "/";
}

export function otherLanguage(lang: Language): Language {
  return lang === "en" ? "ar" : "en";
}

export function isProjectSlug(value: string): value is ProjectSlug {
  return projectSlugs.some((slug) => slug === value);
}

export const copy = {
  en: {
    name: "Ahmed Kahlout", role: "PERN Stack Developer", place: "Gaza, Palestine",
    skip: "Skip to content", nav: "Main navigation", work: "Work", about: "About", contact: "Contact",
    switchLabel: "عرض هذه الصفحة بالعربية", heroOne: "I build web applications", heroTwo: "with purpose.",
    intro: "I’m Ahmed Kahlout, a PERN Stack developer and Computer Systems Engineering student in Gaza. I work with PostgreSQL, Express.js, React and Node.js, alongside Next.js, building dashboards, landing pages and data-backed bilingual web experiences.",
    profileKicker: "Design & development", profileTitle: "Clear decisions. Thoughtful execution.",
    profileSummary: "I work from the problem to the application: clarify the audience and goal, explore distinct visual directions quickly, and refine the result for real screens and real tasks. AI helps me iterate faster; design judgment and verification guide what ships.",
    servicesTitle: "What I do",
    services: [["PERN stack", "PostgreSQL, Express.js, React and Node.js"], ["React & Next.js", "Responsive dashboards and landing pages"], ["REST APIs & data", "Authentication and data-backed workflows"], ["Arabic / English UI", "RTL-aware bilingual experiences"]],
    cv: "Download CV", cvDetail: "English PDF", workCta: "Explore my work", talkCta: "Let’s talk", available: "Open to full-stack and frontend opportunities", workDetail: "Real projects. Clear contributions.", processTitle: "How I work", processSteps: [["01", "Understand", "Clarify the problem, audience and key tasks."], ["02", "Explore", "Use AI-assisted iteration and visual references to compare directions."], ["03", "Refine", "Implement, review responsive layouts and verify interactions."]], evidenceLabel: "Project evidence", proofTitle: "What you’re seeing", proofNote: "Published case study, not a production availability claim.",
    workKicker: "Project index", workTitle: "Selected work", all: "All projects",
    filters: ["Web apps", "Education", "Productivity"], filterLabel: "Filter projects by field",
    openProject: "View project", aboutKicker: "About me", aboutTitle: "Building from Gaza.",
    aboutBody: "I study Computer Systems Engineering at Al-Azhar University in Gaza. My current stack is PERN: PostgreSQL, Express.js, React and Node.js, with Next.js for modern web interfaces. I enjoy building data-backed product flows and dashboards. During the TAQAT program I led frontend work on MenuPilot.",
    aboutEnd: "I enjoy the practical details of interface work, from getting an Arabic layout to read naturally to making a form usable on a small screen.",
    skills: "Tools I work with", journey: "Education & experience",
    milestones: [["Al-Azhar University, Gaza", "Computer Systems Engineering student"], ["TAQAT · MenuPilot", "Frontend team lead during the training/incubator period"], ["Frontend foundations", "120 hours of frontend development training"], ["Advanced frontend coursework", "React, Next.js, ECMAScript and REST API — nearing completion"]],
    contactKicker: "Get in touch", contactTitle: "Let’s work together.",
    contactBody: "Have a web application, landing page or dashboard to build or refine? Let’s discuss the goal and find a practical next step.",
    top: "Back to top", back: "All projects", roleLabel: "My role", techLabel: "Tools & methods",
    context: "The brief", decision: "Interface decisions", screens: "Inside the project",
    next: "Next project", imageOpen: "Open full image", profileLinks: "Find me online",
    title: "Ahmed Kahlout | PERN Stack Developer",
    description: "Ahmed Kahlout is a PERN Stack developer working with PostgreSQL, Express.js, React, Node.js and Next.js. Explore his dashboards, landing pages, bilingual web applications, project case studies and CV.",
  },
  ar: {
    name: "أحمد الكحلوت", role: "مطوّر ويب متكامل (PERN Stack Developer)", place: "غزة، فلسطين",
    skip: "انتقل إلى المحتوى", nav: "التنقل الرئيسي", work: "أعمالي", about: "عنّي", contact: "تواصل",
    switchLabel: "Read this page in English", heroOne: "أبني تطبيقات ويب", heroTwo: "لها هدف.",
    intro: "أنا أحمد الكحلوت، مطوّر PERN Stack وطالب هندسة أنظمة الحاسوب في غزة. أعمل باستخدام PostgreSQL وExpress.js وReact وNode.js، إلى جانب Next.js، لبناء تطبيقات ويب ولوحات تحكم وصفحات هبوط ثنائية اللغة.",
    profileKicker: "التصميم والتطوير", profileTitle: "قرارات واضحة. تنفيذ متقن.",
    profileSummary: "أبدأ من المشكلة وصولًا إلى تطبيق الويب: أحدد الجمهور والهدف، وأستكشف اتجاهات بصرية مختلفة بسرعة، ثم أحسّن النتيجة لتناسب الشاشات والمهام الفعلية. يساعدني الذكاء الاصطناعي على التكرار السريع، وتبقى مراجعة التصميم والتحقق من النتيجة أساس العمل.",
    servicesTitle: "ما الذي أعمل عليه؟",
    services: [["PERN Stack", "PostgreSQL وExpress.js وReact وNode.js"], ["React وNext.js", "لوحات تحكم وصفحات هبوط متجاوبة"], ["REST API والبيانات", "المصادقة وتدفقات البيانات"], ["واجهات عربية وإنجليزية", "تجارب ثنائية اللغة تراعي RTL"]],
    cv: "تنزيل السيرة الذاتية", cvDetail: "PDF بالإنجليزية", workCta: "استكشف أعمالي", talkCta: "لنتحدث", available: "متاح لفرص تطوير الويب المتكامل والواجهات", workDetail: "مشاريع حقيقية ومساهمات واضحة.", processTitle: "كيف أعمل", processSteps: [["٠١", "أفهم", "أحدد المشكلة والجمهور والمهام الأساسية."], ["٠٢", "أستكشف", "أستخدم الذكاء الاصطناعي والمراجع البصرية لمقارنة التصاميم."], ["٠٣", "أحسّن", "أنفذ التصميم وأراجع التجاوب وأتحقق من التفاعلات."]], evidenceLabel: "أدلة المشروع", proofTitle: "ما الذي تشاهده؟", proofNote: "دراسة حالة منشورة، وليست تأكيدًا على جاهزية تشغيل المنتج للعامة.",
    workKicker: "فهرس المشاريع", workTitle: "أعمال مختارة", all: "كل المشاريع",
    filters: ["تطبيقات الويب", "التعليم", "الإنتاجية"], filterLabel: "تصفية المشاريع حسب المجال",
    openProject: "عرض المشروع", aboutKicker: "عنّي", aboutTitle: "أطوّر من غزة.",
    aboutBody: "أدرس هندسة أنظمة الحاسوب في جامعة الأزهر بغزة. أعمل بتقنيات PERN: PostgreSQL وExpress.js وReact وNode.js، إلى جانب Next.js. أهتم بتطبيقات الويب المعتمدة على البيانات ولوحات التحكم، وقدت تطوير واجهات MenuPilot خلال برنامج طاقات.",
    aboutEnd: "أستمتع بتفاصيل الواجهات الصغيرة، مثل ترتيب عناصر الصفحة بما يلائم القراءة بالعربية، وتسهيل تعبئة نموذج على شاشة هاتف.",
    skills: "أدوات أستخدمها", journey: "الدراسة والخبرة",
    milestones: [["جامعة الأزهر، غزة", "طالب هندسة أنظمة الحاسوب"], ["TAQAT · MenuPilot", "قائد فريق الواجهات الأمامية خلال فترة التدريب/الاحتضان"], ["أساسيات الواجهات الأمامية", "أتممت ١٢٠ ساعة تدريب في تطوير الواجهات"], ["تدريب متقدم في الواجهات", "React وNext.js وECMAScript وREST API — أوشكت على الانتهاء"]],
    contactKicker: "للتواصل", contactTitle: "لنعمل معًا.",
    contactBody: "هل لديك تطبيق ويب أو صفحة هبوط أو لوحة تحكم تحتاج تطويرًا؟ دعنا نناقش الهدف ونحدد خطوة عملية واضحة.",
    top: "إلى أعلى الصفحة", back: "كل المشاريع", roleLabel: "دوري", techLabel: "الأدوات والأساليب",
    context: "فكرة المشروع", decision: "قرارات الواجهة", screens: "من داخل المشروع",
    next: "المشروع التالي", imageOpen: "فتح الصورة كاملة", profileLinks: "حساباتي المهنية",
    title: "أحمد الكحلوت | PERN Stack Developer",
    description: "أحمد الكحلوت مطوّر PERN Stack يعمل باستخدام PostgreSQL وExpress.js وReact وNode.js وNext.js. تصفّح تطبيقات الويب ولوحات التحكم ودراسات الحالة والسيرة الذاتية.",
  },
};

interface ProjectText {
  name: string;
  field: string;
  summary: string;
  role: string;
  brief: string;
  decision: string;
  facts: [string, string][];
  alt: [string, string];
  caption: [string, string];
}

interface Project {
  tools: string[];
  images: [string, string];
  size: [[number, number], [number, number]];
  en: ProjectText;
  ar: ProjectText;
}

export const projects: Record<ProjectSlug, Project> = {
  menupilot: {
    tools: ["React", "REST APIs", "RTL"],
    images: ["menupilot-dashboard.webp", "menupilot-menu.webp"], size: [[1600, 1000], [560, 1212]],
    en: {
      name: "MenuPilot", field: "Restaurant operations · In development",
      summary: "A React restaurant experience with a QR menu for guests and an Arabic dashboard for the team preparing their orders.",
      role: "Frontend team lead",
      brief: "MenuPilot was developed during my TAQAT training/incubator period. As Frontend Team Lead, I worked across both sides of the product: a guest at a table browses and orders from a phone, while restaurant staff use a wider dashboard view to follow activity and orders.",
      decision: "The guest menu puts categories, prices and ordering controls together on a narrow screen. The staff dashboard uses a persistent right-hand navigation and groups order information so the team can scan it quickly.",
      facts: [["Project type", "Restaurant web application"], ["My role", "Frontend team lead"], ["Program context", "Developed during TAQAT training/incubator period"], ["Frontend", "React"], ["Focus", "QR menu, ordering flow, staff dashboard, RTL interfaces"]],
      alt: ["Arabic restaurant dashboard with order cards and right-hand navigation", "Mobile restaurant menu showing dishes, prices and category tabs"],
      caption: ["The staff dashboard brings restaurant activity into one view.", "The guest menu is designed to be opened at the table."],
    },
    ar: {
      name: "MenuPilot", field: "إدارة المطاعم · قيد التطوير",
      summary: "تجربة مطاعم مبنية بـ React تجمع قائمة طعام عبر رمز QR للضيوف ولوحة تحكم عربية للفريق الذي يتابع طلباتهم.",
      role: "قائد فريق الواجهات الأمامية",
      brief: "طُوّر MenuPilot خلال فترة تدريبي/احتضاني في TAQAT. بصفتي قائد فريق الواجهات الأمامية، عملت على جانبي المنتج: يتصفّح الضيف القائمة ويطلب من هاتفه، بينما يستخدم طاقم المطعم لوحة أوسع لمتابعة النشاط والطلبات.",
      decision: "تجمع قائمة الضيف الأصناف والأسعار وأدوات الطلب في مساحة تناسب الهاتف. وفي لوحة الموظفين وضعنا التنقّل على اليمين وجمعنا معلومات الطلبات في بطاقات يسهل مسحها بصريًا.",
      facts: [["نوع المشروع", "تطبيق ويب للمطاعم"], ["دوري", "قائد فريق الواجهات الأمامية"], ["سياق البرنامج", "طُوّر خلال فترة التدريب/الاحتضان في TAQAT"], ["الواجهة الأمامية", "React"], ["التركيز", "قائمة QR، تدفق الطلب، لوحة الموظفين، وواجهات RTL"]],
      alt: ["لوحة مطعم بالعربية تحتوي على بطاقات الطلبات وقائمة تنقّل يمينية", "قائمة مطعم على الهاتف تعرض الأطباق والأسعار وتبويبات الأصناف"],
      caption: ["تجمع لوحة الموظفين نشاط المطعم في شاشة واحدة.", "يفتح الضيف القائمة من هاتفه على الطاولة."],
    },
  },
  khotwa: {
    tools: ["Flutter", "Dart", "RTL"],
    images: ["khotwa-home.webp", "khotwa-login.webp"], size: [[516, 1117], [516, 1117]],
    en: {
      name: "Khotwa", field: "Education · Prototype in development",
      summary: "An Arabic educational app prototype for specialists assessing learning needs and planning individual support.",
      role: "Product and interface development",
      brief: "Khotwa began with a request from a school principal and practical requirements shared by a specialist. I developed a prototype to organize assessment, individual plans and progress follow-up. The demonstration uses sample data; it is not a diagnostic tool and plans require specialist review.",
      decision: "The Arabic entry screens introduce the assessment and follow-up flow on a phone. Short labels and wide tap targets keep the steps readable as the specialist moves between tasks.",
      facts: [["Project type", "Educational app prototype"], ["My role", "Product and interface development"], ["Technology", "Flutter and Dart"], ["Focus", "Academic assessment, individual support planning, Arabic mobile workflows"]],
      alt: ["Arabic Khotwa welcome screen introducing learning assessment on a phone", "Arabic sign-in screen in the Khotwa educational prototype"],
      caption: ["The welcome screen introduces the Arabic assessment workflow.", "The prototype’s sign-in screen keeps the form in a single column."],
    },
    ar: {
      name: "خطوة", field: "التعليم · نموذج أولي قيد التطوير",
      summary: "نموذج أولي لتطبيق تعليمي عربي يساعد الأخصائي على تقييم احتياجات التعلّم وإعداد خطة تعليمية فردية.",
      role: "تطوير المنتج والواجهات",
      brief: "بدأ «خطوة» بطلب من مديرة مدرسة ومتطلبات عملية شاركتها مختصة. طوّرت نموذجًا لتنظيم التقييم والخطط الفردية ومتابعة التقدم. تستخدم التجربة بيانات افتراضية؛ التطبيق ليس أداة تشخيص، وتحتاج الخطط مراجعة المختصة واعتمادها.",
      decision: "تعرّف شاشات الدخول الأخصائي بمسار التقييم والمتابعة من الهاتف. استخدمت عبارات قصيرة ومساحات لمس واسعة حتى تبقى الخطوات واضحة عند الانتقال بين المهام.",
      facts: [["نوع المشروع", "نموذج أولي لتطبيق تعليمي"], ["دوري", "تطوير المنتج والواجهات"], ["التقنية", "Flutter وDart"], ["التركيز", "التقييم الأكاديمي، خطط الدعم الفردية، وتدفقات عربية للهاتف"]],
      alt: ["شاشة الترحيب العربية في خطوة وتعرض مدخلًا إلى تقييم التعلّم", "شاشة تسجيل الدخول بالعربية في نموذج خطوة التعليمي"],
      caption: ["تعرّف شاشة الترحيب الأخصائي بمسار التقييم بالعربية.", "يجمع نموذج تسجيل الدخول حقوله في عمود واحد على الهاتف."],
    },
  },
  rukza: {
    tools: ["React", "TypeScript", "Chrome extension"],
    images: ["rukza-study.webp", "rukza-popup.webp"], size: [[1120, 630], [360, 800]],
    en: {
      name: "Rukza", field: "Study tools · In development",
      summary: "A React and TypeScript productivity tool with a bilingual study workspace and browser extension for focus sessions.",
      role: "Product and frontend development",
      brief: "A student can begin with a clear goal and still get distracted. Rukza explores how a study workspace and a Chrome extension can help someone set up a session and find their way back to it.",
      decision: "The study workspace puts the session controls and next action in view. A separate popup design explores how to guide someone back to their task after an interruption.",
      facts: [["Project type", "Study productivity tool"], ["My role", "Product and frontend development"], ["Technology", "React and TypeScript"], ["Focus", "Focus sessions, bilingual study workspace, Chrome extension"]],
      alt: ["Arabic Rukza study workspace with session controls on a dark background", "English interface prototype for the Rukza browser popup"],
      caption: ["The Arabic study workspace in dark mode.", "A design simulation of the browser popup."],
    },
    ar: {
      name: "رُكزة", field: "أدوات دراسة · قيد التطوير",
      summary: "أداة إنتاجية مبنية بـ React وTypeScript تجمع مساحة دراسة ثنائية اللغة وإضافة للمتصفح لتنظيم جلسات التركيز.",
      role: "تطوير المنتج والواجهات الأمامية",
      brief: "قد يبدأ الطالب بهدف واضح ثم يتشتّت أثناء الدراسة. يستكشف «رُكزة» كيف تساعده مساحة دراسة وإضافة لمتصفح Chrome على إعداد جلسته والرجوع إليها بعد الانقطاع.",
      decision: "تجمع مساحة الدراسة أدوات الجلسة والخطوة التالية في مكان واحد. وفي تصميم منفصل للنافذة المصغّرة، جرّبت كيفية إرشاد الطالب للعودة إلى مهمته بعد التشتّت.",
      facts: [["نوع المشروع", "أداة دراسة وإنتاجية"], ["دوري", "تطوير المنتج والواجهات الأمامية"], ["التقنية", "React وTypeScript"], ["التركيز", "جلسات التركيز، مساحة دراسة ثنائية اللغة، وإضافة Chrome"]],
      alt: ["مساحة الدراسة العربية في رُكزة مع أدوات الجلسة على خلفية داكنة", "نموذج بالإنجليزية لتصميم نافذة إضافة رُكزة في المتصفح"],
      caption: ["مساحة الدراسة العربية مع تفعيل المظهر الداكن.", "محاكاة تصميمية للنافذة المصغّرة في المتصفح."],
    },
  },
};


export const linkedWork = [
  { name: "EVAN Restaurant", en: "Restaurant table interface · earlier web project", ar: "واجهة طاولات المطعم · مشروع ويب سابق", url: "https://engahmed-2005.github.io/EVAN-res/", code: "https://github.com/ENGahmed-2005/EVAN-res", live: true },
  { name: "Super Haa Adventure / مغامرة الهاء الخارقة", en: "Interactive Arabic learning game · web demo", ar: "لعبة تعليمية عربية تفاعلية · تجربة ويب", url: "https://engahmed-2005.github.io/gamePlay/", code: "https://github.com/ENGahmed-2005/gamePlay", live: true },
  { name: "Nabta", en: "Team portfolio concept · source code", ar: "فكرة موقع للفريق · الكود المصدري", url: "https://github.com/ENGahmed-2005/nabta", live: false },
  { name: "React JS practice", en: "Frontend learning exercises · source code", ar: "تمارين تعلم الواجهات · الكود المصدري", url: "https://github.com/ENGahmed-2005/react-JS-task", live: false },
  { name: "EVAN Menu", en: "Restaurant menu exercise · source code (web preview unavailable)", ar: "تمرين قائمة مطعم · الكود المصدري (المعاينة غير متاحة)", url: "https://github.com/ENGahmed-2005/evan-menu", live: false },
  { name: "Earlier portfolio", en: "Previous personal website · archived design", ar: "موقعي الشخصي السابق · تصميم سابق", url: "https://engahmed-2005.github.io/portfolio/", code: "https://github.com/ENGahmed-2005/portfolio", live: true },
] as const;
