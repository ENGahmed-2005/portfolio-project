import type { Metadata, MetadataRoute } from "next";
import { copy, isProjectSlug, pagePath, profiles, projects, projectSlugs, sectionSlugs, type Language, type PageSlug, type ProjectSlug, type SectionSlug } from "./portfolio";
import { sections, stops, stopName } from "./sections";

export const siteOrigin = new URL(process.env.SITE_URL || "https://ahmed-kahlout-portfolio.vercel.app").origin;
export const indexable = process.env.VERCEL_ENV !== "preview";
export const absolute = (path: string) => new URL(path, siteOrigin).href;

const projectSeoTitles: Record<ProjectSlug, Record<Language, string>> = {
  menupilot: {
    en: "MenuPilot | React Restaurant Dashboard Case Study | Ahmed Kahlout",
    ar: "MenuPilot | دراسة حالة لوحة مطعم بـ React | أحمد الكحلوت",
  },
  khotwa: {
    en: "Khotwa | Educational App Case Study | Ahmed Kahlout",
    ar: "خطوة | دراسة حالة تطبيق تعليمي | أحمد الكحلوت",
  },
  rukza: {
    en: "Rukza | React Productivity Tool Case Study | Ahmed Kahlout",
    ar: "رُكزة | دراسة حالة أداة إنتاجية بـ React | أحمد الكحلوت",
  },
};

const sectionSeoTitles: Record<SectionSlug, Record<Language, string>> = {
  profile: { en: copy.en.title, ar: copy.ar.title },
  explore: {
    en: "AMK Creative City | Ahmed Al-Kahlout · PERN Developer",
    ar: "AMK Creative City | بورتفوليو أحمد الكحلوت التفاعلي",
  },
  process: {
    en: "Bilingual UI Design Process | Ahmed Kahlout",
    ar: "تصميم واجهات ثنائية اللغة | أحمد الكحلوت",
  },
  experience: {
    en: "Frontend Experience & Education | Ahmed Kahlout",
    ar: "الخبرة والدراسة في تطوير الواجهات | أحمد الكحلوت",
  },
};

const projectSeoDescriptions: Record<ProjectSlug, Record<Language, string>> = {
  menupilot: {
    en: "See how Ahmed Kahlout led frontend work on MenuPilot, a React restaurant product with a QR menu, responsive ordering flow, and Arabic staff dashboard.",
    ar: "تعرّف إلى دور أحمد الكحلوت في قيادة واجهات MenuPilot، وهو منتج مطاعم مبني بـ React يجمع قائمة QR وتدفق طلب متجاوب ولوحة تحكم عربية للموظفين.",
  },
  khotwa: {
    en: "Explore Khotwa, an Arabic educational app prototype for academic assessment, individual support planning, and mobile-first specialist workflows.",
    ar: "استكشف «خطوة»، وهو نموذج أولي لتطبيق تعليمي عربي للتقييم الأكاديمي والتخطيط للدعم الفردي وتجربة أخصائي مصممة للهاتف.",
  },
  rukza: {
    en: "Explore Rukza, a React and TypeScript productivity tool for study focus, bilingual sessions, and a Chrome extension that helps users return to their task.",
    ar: "استكشف «رُكزة»، وهي أداة إنتاجية مبنية بـ React وTypeScript لجلسات التركيز الثنائية وإضافة Chrome تساعد المستخدم على العودة إلى مهمته.",
  },
};

function canonicalSlug(slug?: PageSlug) {
  return slug === "explore" ? undefined : slug;
}
function languageUrls(slug?: PageSlug) {
  const canonical = canonicalSlug(slug);
  return { en: absolute(pagePath("en", canonical)), ar: absolute(pagePath("ar", canonical)), "x-default": absolute(pagePath("en", canonical)) };
}

function seoTitle(lang: Language, slug?: PageSlug) {
  if (!slug) return sectionSeoTitles.explore[lang];
  return isProjectSlug(slug) ? projectSeoTitles[slug][lang] : sectionSeoTitles[slug][lang];
}

function seoDescription(lang: Language, slug?: PageSlug) {
  if (!slug) return sections.explore[lang].description;
  if (slug === "profile") return copy[lang].description;
  return isProjectSlug(slug) ? projectSeoDescriptions[slug][lang] : sections[slug][lang].description;
}

export function pageMetadata(lang: Language, slug?: PageSlug): Metadata {
  const c = copy[lang];
  const project = slug && isProjectSlug(slug) ? projects[slug][lang] : undefined;
  const section = !slug ? sections.explore[lang] : !isProjectSlug(slug) ? sections[slug][lang] : undefined;
  const title = seoTitle(lang, slug);
  const description = seoDescription(lang, slug);
  const url = absolute(pagePath(lang, canonicalSlug(slug)));
  const siteName = lang === "en" ? "Ahmed Kahlout · PERN Stack Portfolio" : "أحمد الكحلوت · معرض أعمال PERN Stack";
  const city = !slug || slug === "explore";
  // Versioned metadata-only cards: do not load them in the game or recruiter UI.
  const image = {
    url: absolute("/social/" + (slug === "profile" ? "profile-pern-v196" : city ? "city-share-v196" : slug) + "-" + lang + ".jpg"),
    width: 1200, height: 630, type: "image/jpeg",
    alt: city ? (lang === "ar" ? "مدينة AMK التفاعلية — لقطة فعلية من اللعبة" : "AMK Creative City — actual game scene") :
      slug === "profile" ? c.name + " · " + c.role : section?.name ?? (project ? project.name + " · " + project.field : c.name + " · " + c.role),
  };

  return {
    metadataBase: new URL(siteOrigin),
    title,
    description,
    authors: [{ name: c.name }],
    creator: c.name,
    alternates: { canonical: url, languages: languageUrls(slug) },
    robots: {
      index: indexable,
      follow: indexable,
      googleBot: { index: indexable, follow: indexable, "max-image-preview": "large", "max-snippet": -1 },
    },
    icons: { icon: { url: "/icon.svg", type: "image/svg+xml" } },
    openGraph: {
      type: project ? "article" : "website",
      title,
      description,
      url,
      siteName,
      locale: lang === "en" ? "en_US" : "ar_PS",
      alternateLocale: lang === "en" ? "ar_PS" : "en_US",
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

function recruiterUrls(){return {en:absolute("/recruiter/"),ar:absolute("/ar/recruiter/"),"x-default":absolute("/recruiter/")}}
export function recruiterMetadata(lang:Language):Metadata{
  const c=copy[lang],title=lang==="ar"?"أحمد الكحلوت | مطوّر PERN Stack · وضع التوظيف":"Ahmed Kahlout | PERN Stack Developer · Recruiter Mode";
  const description=lang==="ar"?"تعرّف إلى مشاريع أحمد الكحلوت ومهارات PERN Stack وتجارب برمجية محلية والسيرة الذاتية دون تحميل المدينة ثلاثية الأبعاد.":"Review Ahmed Kahlout's projects, PERN stack skills, local practice examples and CV without loading the 3D city.";
  const url=recruiterUrls()[lang],image={url:absolute("/social/profile-pern-v196-"+lang+".jpg"),width:1200,height:630,type:"image/jpeg",alt:c.name+" · "+c.role};
  return {metadataBase:new URL(siteOrigin),title,description,authors:[{name:c.name}],creator:c.name,alternates:{canonical:url,languages:recruiterUrls()},robots:{index:indexable,follow:indexable,googleBot:{index:indexable,follow:indexable,"max-image-preview":"large","max-snippet":-1}},icons:{icon:{url:"/icon.svg",type:"image/svg+xml"}},openGraph:{type:"website",title,description,url,siteName:c.name,locale:lang==="en"?"en_US":"ar_PS",alternateLocale:lang==="en"?"ar_PS":"en_US",images:[image]},twitter:{card:"summary_large_image",title,description,images:[{url:image.url,alt:image.alt}]}};
}

export function siteMap(): MetadataRoute.Sitemap {
  const routes: (PageSlug | undefined)[] = [undefined, ...projectSlugs, ...sectionSlugs.filter(slug => slug !== "explore")];
  const pages=routes.flatMap((slug) => (["en", "ar"] as const).map((lang) => ({
    url: absolute(pagePath(lang, slug)),
    alternates: { languages: languageUrls(slug) },
    changeFrequency: "monthly" as const,
    priority: slug ? (isProjectSlug(slug) ? 0.8 : 0.7) : 1,
  })));
  return [...pages,...(["en","ar"] as const).map(lang=>({url:recruiterUrls()[lang],alternates:{languages:recruiterUrls()},changeFrequency:"monthly" as const,priority:.65}))];
}

export function structuredData(lang: Language, slug?: PageSlug) {
  const c = copy[lang];
  const home = absolute(pagePath(lang));
  const person = {
    "@type": "Person",
    "@id": absolute("/#person"),
    name: c.name,
    alternateName: ["Ahmed Kahlout", "Ahmed Al-Kahlout", "Ahmed Alkahlout", "أحمد الكحلوت"],
    url: home,
    jobTitle: c.role,
    description: c.description,
    sameAs: Object.values(profiles),
    image: absolute("/media/ahmed.webp"),
    knowsAbout: ["PostgreSQL", "Express.js", "React", "Node.js", "Next.js", "TypeScript", "JavaScript", "Full-Stack Web Development", "Frontend Development", "REST APIs", "Zustand", "Zod", "React Hook Form", "Responsive Web Design", "Dashboards", "Landing Pages", "RTL Interfaces"],
    knowsLanguage: ["Arabic", "English"],
    affiliation: {
      "@type": "Organization",
      name: "Al-Azhar University, Gaza",
    },
    hasOccupation: {
      "@type": "Occupation",
      name: "PERN Stack Developer",
      skills: "PostgreSQL, Express.js, React, Node.js, Next.js, TypeScript, JavaScript, REST APIs, responsive dashboards, landing pages, bilingual Arabic/English interfaces, RTL UI",
      occupationLocation: {
        "@type": "Country",
        name: "Palestine",
      },
    },
  };

  if (slug === "profile") {
    const profile = absolute(pagePath(lang, "profile"));
    return {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "@id": profile + "#profile",
      url: profile,
      inLanguage: lang,
      name: c.title,
      description: c.description,
      mainEntity: person,
    };
  }

  const url = absolute(pagePath(lang, canonicalSlug(slug)));
  if (!slug || !isProjectSlug(slug)) {
    const city = !slug || slug === "explore";
    if (city) {
      const personId = person["@id"];
      const websiteId = absolute("/#website");
      const cityId = absolute("/#creative-city");
      const cityTitle = "AMK Creative City";
      const cityAbout = sections.explore.en.description;
      return {
        "@context": "https://schema.org",
        "@graph": [
          person,
          {
            "@type": "WebSite",
            "@id": websiteId,
            name: cityTitle,
            alternateName: "Ahmed Al-Kahlout’s interactive portfolio",
            url: absolute("/"),
            inLanguage: ["en", "ar"],
            publisher: { "@id": personId },
          },
          {
            "@type": "CreativeWork",
            "@id": cityId,
            name: cityTitle,
            alternateName: ["مدينة AMK الإبداعية", "AMK Creative City by Ahmed Al-Kahlout"],
            description: cityAbout,
            url: absolute("/"),
            inLanguage: ["en", "ar"],
            creator: { "@id": personId },
            image: absolute("/media/amk-creative-city.webp"),
            genre: "Interactive developer portfolio",
          },
          {
            "@type": "CollectionPage",
            "@id": url,
            url,
            inLanguage: lang,
            name: seoTitle(lang, slug),
            description: seoDescription(lang, slug),
            author: { "@id": personId },
            isPartOf: { "@id": websiteId },
            mainEntity: { "@id": cityId },
            hasPart: [
              { "@type": "WebPage", url: absolute(pagePath(lang, "profile")), name: sections.profile[lang].name },
              ...stops.map(({ id }) => ({
                "@type": "WebPage",
                url: absolute(pagePath(lang, id)),
                name: stopName(lang, id),
              })),
            ],
          },
        ],
      };
    }
    return {
      "@context": "https://schema.org",
      "@type": slug === "experience" ? "AboutPage" : "WebPage",
      "@id": url,
      url,
      inLanguage: lang,
      name: seoTitle(lang, slug),
      description: seoDescription(lang, slug),
      author: person,
    };
  }

  const p = projects[slug][lang];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: seoTitle(lang, slug),
        description: seoDescription(lang, slug),
        inLanguage: lang,
        breadcrumb: { "@id": url + "#breadcrumbs" },
        mainEntity: {
          "@type": "CreativeWork",
          "@id": url + "#project",
          name: p.name,
          description: p.summary,
          url,
          inLanguage: lang,
          contributor: person,
          keywords: projects[slug].tools.join(", "),
          about: p.facts.map(([name, value]) => ({ "@type": "Thing", name, description: value })),
          image: projects[slug].images.map((file) => absolute("/media/" + file)),
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": url + "#breadcrumbs",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: c.name, item: home },
          { "@type": "ListItem", position: 2, name: p.name, item: url },
        ],
      },
    ],
  };
}
