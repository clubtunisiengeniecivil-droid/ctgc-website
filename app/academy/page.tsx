
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  CheckCircle2,
  DraftingCompass,
  GraduationCap,
  Laptop,
  Layers3,
  Mail,
  Monitor,
  Ruler,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const EMAIL = "clubtunisiengeniecivil@gmail.com";

type Language = "fr" | "en" | "ar";
type Difficulty = "beginner" | "intermediate" | "advanced";
type AccessLevel = "free" | "members" | "premium";

type AcademyCourse = {
  id: string;
  title_fr: string;
  title_en: string;
  title_ar: string | null;
  slug: string;
  description_fr: string | null;
  description_en: string | null;
  description_ar: string | null;
  cover_image_url: string | null;
  difficulty_level: Difficulty;
  access_level: AccessLevel;
  estimated_duration_minutes: number;
  category: {
    name_fr: string;
    name_en: string;
    name_ar: string | null;
  } | null;
};

type AcademyCourseQueryRow = Omit<AcademyCourse, "category"> & {
  category: AcademyCourse["category"] | AcademyCourse["category"][];
};

type AcademyCourseQuery = {
  select: (columns: string) => {
    eq: (column: string, value: string) => {
      order: (column: string, options: { ascending: boolean }) => {
        order: (column: string, options: { ascending: boolean }) => Promise<{
          data: unknown;
          error: { message: string } | null;
        }>;
      };
    };
  };
};

const translations = {
  fr: {
    nav: "CTGC Academy",
    back: "Retour à l'accueil",
    eyebrow: "APPRENDRE · PRATIQUER · PROGRESSER",
    title: "Développez vos compétences en génie civil.",
    subtitle:
      "CTGC Academy est l'initiative de formation du Club Tunisien du Génie Civil. Elle vise à favoriser l'apprentissage technique, le partage des connaissances et le développement des compétences professionnelles.",
    explore: "Découvrir les domaines",
    contact: "Nous contacter",
    introLabel: "APPRENTISSAGE ET FORMATION",
    introTitle: "La connaissance au service de la pratique.",
    introText:
      "Les compétences techniques évoluent constamment. CTGC Academy ambitionne de proposer un environnement d'apprentissage accessible, orienté vers la pratique et adapté aux besoins des étudiants et des jeunes professionnels.",
    domainsTitle: "Nos domaines d'apprentissage",
    domainsText:
      "Un ensemble de domaines complémentaires pour renforcer vos connaissances et développer votre savoir-faire.",
    domains: [
      {
        icon: DraftingCompass,
        title: "Dessin et conception",
        description:
          "Découvrez les outils de dessin technique et de conception utilisés dans les projets de génie civil.",
        topics: ["AutoCAD", "Dessin technique", "Plans d'exécution"],
      },
      {
        icon: Building2,
        title: "Structures et calcul",
        description:
          "Approfondissez les principes de conception, de dimensionnement et d'analyse des structures.",
        topics: ["Béton armé", "Calcul des structures", "Modélisation"],
      },
      {
        icon: Ruler,
        title: "Travaux publics",
        description:
          "Explorez les méthodes et outils liés aux infrastructures, aux routes et aux projets d'aménagement.",
        topics: ["Voirie et réseaux", "Profils et terrassements", "Covadis et Civil 3D"],
      },
      {
        icon: Laptop,
        title: "Outils numériques",
        description:
          "Développez votre maîtrise des logiciels et outils numériques utilisés dans les bureaux d'études et sur chantier.",
        topics: ["Arche", "Excel appliqué", "Outils de productivité"],
      },
      {
        icon: Layers3,
        title: "Construction et chantier",
        description:
          "Comprenez les méthodes d'exécution, l'organisation des travaux et le suivi des opérations.",
        topics: ["Méthodes de construction", "Organisation de chantier", "Suivi des travaux"],
      },
      {
        icon: BookOpen,
        title: "Méthodes et fondamentaux",
        description:
          "Renforcez vos bases scientifiques et techniques pour mieux comprendre les problématiques du génie civil.",
        topics: ["Matériaux", "Géotechnique", "Normes et réglementation"],
      },
    ],
    formatLabel: "FORMATS PÉDAGOGIQUES",
    formatTitle: "Apprendre de différentes manières.",
    formatText:
      "La formation peut prendre plusieurs formes selon les objectifs pédagogiques, les intervenants et les moyens disponibles.",
    formats: [
      {
        icon: Monitor,
        title: "Formations pratiques",
        description:
          "Des séances guidées autour de logiciels, de méthodes et de cas concrets.",
      },
      {
        icon: Users,
        title: "Ateliers et rencontres",
        description:
          "Des moments d'échange avec des étudiants, des ingénieurs et des professionnels.",
      },
      {
        icon: GraduationCap,
        title: "Conférences techniques",
        description:
          "Des présentations pour découvrir des sujets spécialisés et les évolutions du secteur.",
      },
    ],
    methodLabel: "NOTRE APPROCHE",
    methodTitle: "De la théorie à la pratique.",
    methodText:
      "L'objectif est de rapprocher les connaissances académiques des réalités professionnelles à travers une approche progressive.",
    steps: [
      {
        title: "Comprendre",
        description:
          "Acquérir les notions essentielles et comprendre les principes techniques.",
      },
      {
        title: "Pratiquer",
        description:
          "Appliquer les connaissances à travers des exercices et des exemples concrets.",
      },
      {
        title: "Progresser",
        description:
          "Développer son autonomie et consolider ses compétences au fil de l'apprentissage.",
      },
    ],
    coursesLabel: "PROGRAMME DE FORMATION",
    coursesTitle: "Nos formations.",
    coursesText:
      "Découvrez les formations proposées par CTGC Academy et développez vos compétences grâce à des contenus pédagogiques adaptés.",
    noCourses: "Aucune formation n'est actuellement disponible.",
    noCoursesNote:
      "Les nouvelles formations seront publiées ici dès leur validation. Consultez régulièrement cette page pour découvrir les prochains programmes.",
    loadingCourses: "Chargement des formations...",
    coursesError:
      "Impossible de charger les formations. Veuillez réessayer.",
    retry: "Réessayer",
    viewCourse: "Voir la formation",
    courseLevel: "Niveau",
    courseDuration: "Durée",
    free: "Gratuit",
    members: "Membres",
    premium: "Premium",
    beginner: "Débutant",
    intermediate: "Intermédiaire",
    advanced: "Avancé",
    minutes: "min",
    hours: "h",
    certificateTitle: "À propos des attestations",
    certificateText:
      "Les éventuelles attestations de participation dépendront de chaque activité et seront précisées dans son annonce. CTGC Academy ne revendique aucune accréditation ou reconnaissance officielle non confirmée.",
    joinTitle: "Apprenez et évoluez avec la communauté CTGC.",
    joinText:
      "Participez à une communauté qui valorise la formation, le partage des connaissances et l'excellence technique en génie civil.",
    joinButton: "Découvrir l'adhésion",
    contactButton: "Proposer une formation",
    footerText:
      "Club Tunisien du Génie Civil — Construire ensemble l'avenir du génie civil.",
    footerLinks: "Liens utiles",
    about: "À propos",
    departments: "Départements",
    events: "Événements",
    career: "Espace carrière",
    membership: "Adhésion",
    contactLink: "Contact",
  },

  en: {
    nav: "CTGC Academy",
    back: "Back to home",
    eyebrow: "LEARN · PRACTICE · GROW",
    title: "Develop your civil engineering skills.",
    subtitle:
      "CTGC Academy is the training initiative of the Tunisian Civil Engineering Club. It aims to encourage technical learning, knowledge sharing and professional skills development.",
    explore: "Explore learning areas",
    contact: "Contact us",
    introLabel: "LEARNING AND TRAINING",
    introTitle: "Knowledge put into practice.",
    introText:
      "Technical skills are constantly evolving. CTGC Academy aims to provide an accessible, practice-oriented learning environment adapted to the needs of students and young professionals.",
    domainsTitle: "Our learning areas",
    domainsText:
      "A range of complementary fields to strengthen your knowledge and develop practical skills.",
    domains: [
      {
        icon: DraftingCompass,
        title: "Drafting and design",
        description:
          "Discover technical drafting and design tools used in civil engineering projects.",
        topics: ["AutoCAD", "Technical drafting", "Construction drawings"],
      },
      {
        icon: Building2,
        title: "Structures and analysis",
        description:
          "Explore the principles of structural design, analysis and dimensioning.",
        topics: ["Reinforced concrete", "Structural analysis", "Modelling"],
      },
      {
        icon: Ruler,
        title: "Public works",
        description:
          "Explore methods and tools related to infrastructure, roads and development projects.",
        topics: ["Roads and networks", "Profiles and earthworks", "Covadis and Civil 3D"],
      },
      {
        icon: Laptop,
        title: "Digital tools",
        description:
          "Develop your knowledge of software and digital tools used in engineering offices and on construction sites.",
        topics: ["Arche", "Applied Excel", "Productivity tools"],
      },
      {
        icon: Layers3,
        title: "Construction and site work",
        description:
          "Understand execution methods, work organization and construction monitoring.",
        topics: ["Construction methods", "Site organization", "Work supervision"],
      },
      {
        icon: BookOpen,
        title: "Engineering fundamentals",
        description:
          "Strengthen your scientific and technical foundations to better understand civil engineering challenges.",
        topics: ["Materials", "Geotechnics", "Standards and regulations"],
      },
    ],
    formatLabel: "LEARNING FORMATS",
    formatTitle: "Different ways to learn.",
    formatText:
      "Training can take different forms depending on learning objectives, instructors and available resources.",
    formats: [
      {
        icon: Monitor,
        title: "Practical training",
        description:
          "Guided sessions focused on software, methods and real-world examples.",
      },
      {
        icon: Users,
        title: "Workshops and meetings",
        description:
          "Opportunities to exchange ideas with students, engineers and professionals.",
      },
      {
        icon: GraduationCap,
        title: "Technical conferences",
        description:
          "Presentations introducing specialized subjects and developments in the industry.",
      },
    ],
    methodLabel: "OUR APPROACH",
    methodTitle: "From theory to practice.",
    methodText:
      "Our objective is to connect academic knowledge with professional realities through a progressive learning approach.",
    steps: [
      {
        title: "Understand",
        description:
          "Acquire essential knowledge and understand the underlying technical principles.",
      },
      {
        title: "Practice",
        description:
          "Apply your knowledge through exercises and practical examples.",
      },
      {
        title: "Progress",
        description:
          "Develop independence and strengthen your skills throughout the learning process.",
      },
    ],
    coursesLabel: "TRAINING PROGRAMME",
    coursesTitle: "Our courses.",
    coursesText:
      "Explore CTGC Academy courses and develop your skills through structured learning content.",
    noCourses: "There are currently no courses available.",
    noCoursesNote:
      "New courses will appear here once they are published. Check this page regularly for upcoming programmes.",
    loadingCourses: "Loading courses...",
    coursesError: "Unable to load courses. Please try again.",
    retry: "Try again",
    viewCourse: "View course",
    courseLevel: "Level",
    courseDuration: "Duration",
    free: "Free",
    members: "Members",
    premium: "Premium",
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
    minutes: "min",
    hours: "h",
    certificateTitle: "About certificates",
    certificateText:
      "Any participation certificates will depend on the individual activity and will be specified in its announcement. CTGC Academy does not claim unconfirmed accreditation or official recognition.",
    joinTitle: "Learn and grow with the CTGC community.",
    joinText:
      "Join a community that values training, knowledge sharing and technical excellence in civil engineering.",
    joinButton: "Explore membership",
    contactButton: "Propose a training session",
    footerText:
      "Tunisian Civil Engineering Club — Building the future of civil engineering together.",
    footerLinks: "Useful links",
    about: "About",
    departments: "Departments",
    events: "Events",
    career: "Career Hub",
    membership: "Membership",
    contactLink: "Contact",
  },

  ar: {
    nav: "أكاديمية النادي",
    back: "العودة إلى الرئيسية",
    eyebrow: "تعلّم · طبّق · تطوّر",
    title: "طوّر مهاراتك في الهندسة المدنية.",
    subtitle:
      "أكاديمية النادي التونسي للهندسة المدنية هي مبادرة للتكوين تهدف إلى تشجيع التعلم التقني وتبادل المعرفة وتطوير المهارات المهنية.",
    explore: "اكتشف مجالات التعلم",
    contact: "اتصل بنا",
    introLabel: "التعلم والتكوين",
    introTitle: "المعرفة في خدمة التطبيق.",
    introText:
      "تتطور المهارات التقنية باستمرار. تطمح أكاديمية النادي إلى توفير بيئة تعليمية متاحة وعملية تستجيب لاحتياجات الطلبة والمهنيين الشباب.",
    domainsTitle: "مجالات التعلم",
    domainsText:
      "مجموعة من المجالات المتكاملة لتعزيز معارفك وتطوير مهاراتك التطبيقية.",
    domains: [
      {
        icon: DraftingCompass,
        title: "الرسم والتصميم",
        description: "اكتشف أدوات الرسم التقني والتصميم المستخدمة في مشاريع الهندسة المدنية.",
        topics: ["AutoCAD", "الرسم التقني", "مخططات التنفيذ"],
      },
      {
        icon: Building2,
        title: "المنشآت والحساب",
        description: "تعمّق في مبادئ التصميم الإنشائي والحساب وتحليل المنشآت.",
        topics: ["الخرسانة المسلحة", "حساب المنشآت", "النمذجة"],
      },
      {
        icon: Ruler,
        title: "الأشغال العامة",
        description: "اكتشف الطرق والأدوات المتعلقة بالبنية التحتية والطرقات ومشاريع التهيئة.",
        topics: ["الطرقات والشبكات", "المقاطع والأتربة", "Covadis وCivil 3D"],
      },
      {
        icon: Laptop,
        title: "الأدوات الرقمية",
        description: "طوّر معرفتك بالبرمجيات والأدوات الرقمية المستخدمة في مكاتب الدراسات وورشات البناء.",
        topics: ["Arche", "Excel التطبيقي", "أدوات الإنتاجية"],
      },
      {
        icon: Layers3,
        title: "البناء والورشات",
        description: "تعرّف على طرق التنفيذ وتنظيم الأشغال ومتابعة عمليات البناء.",
        topics: ["طرق البناء", "تنظيم الورشة", "متابعة الأشغال"],
      },
      {
        icon: BookOpen,
        title: "الأساسيات الهندسية",
        description: "عزّز معارفك العلمية والتقنية لفهم تحديات الهندسة المدنية.",
        topics: ["المواد", "الجيوتقنية", "المعايير والتشريعات"],
      },
    ],
    formatLabel: "أنماط التعلم",
    formatTitle: "طرق مختلفة للتعلم.",
    formatText: "يمكن أن يتخذ التكوين أشكالاً مختلفة حسب الأهداف التعليمية والمكوّنين والإمكانيات المتاحة.",
    formats: [
      { icon: Monitor, title: "تكوين تطبيقي", description: "حصص موجهة حول البرمجيات والطرق والأمثلة الواقعية." },
      { icon: Users, title: "ورشات ولقاءات", description: "فرص للتبادل مع الطلبة والمهندسين والمهنيين." },
      { icon: GraduationCap, title: "محاضرات تقنية", description: "عروض للتعرف على مواضيع متخصصة وتطورات القطاع." },
    ],
    methodLabel: "منهجيتنا",
    methodTitle: "من النظرية إلى التطبيق.",
    methodText: "هدفنا هو الربط بين المعارف الأكاديمية والواقع المهني من خلال منهجية تعلم تدريجية.",
    steps: [
      { title: "الفهم", description: "اكتساب المعارف الأساسية وفهم المبادئ التقنية." },
      { title: "التطبيق", description: "توظيف المعارف من خلال التمارين والأمثلة التطبيقية." },
      { title: "التطور", description: "تطوير الاستقلالية وتعزيز المهارات خلال مسار التعلم." },
    ],
    coursesLabel: "برنامج التكوين",
    coursesTitle: "الدورات التكوينية.",
    coursesText: "اكتشف الدورات التي تقدمها أكاديمية النادي وطوّر مهاراتك من خلال محتوى تعليمي منظم.",
    noCourses: "لا توجد حالياً دورات متاحة.",
    noCoursesNote: "ستظهر الدورات الجديدة هنا بعد نشرها. تابع هذه الصفحة للاطلاع على البرامج القادمة.",
    loadingCourses: "جارٍ تحميل الدورات...",
    coursesError: "تعذر تحميل الدورات. يرجى المحاولة مجدداً.",
    retry: "إعادة المحاولة",
    viewCourse: "عرض الدورة",
    courseLevel: "المستوى",
    courseDuration: "المدة",
    free: "مجاني",
    members: "للأعضاء",
    premium: "مميز",
    beginner: "مبتدئ",
    intermediate: "متوسط",
    advanced: "متقدم",
    minutes: "دقيقة",
    hours: "ساعة",
    certificateTitle: "بخصوص شهادات المشاركة",
    certificateText: "تخضع شهادات المشاركة المحتملة لطبيعة كل نشاط وسيتم توضيحها في إعلانه. لا تدّعي الأكاديمية أي اعتماد أو اعتراف رسمي غير مؤكد.",
    joinTitle: "تعلّم وتطوّر مع مجتمع النادي.",
    joinText: "انضم إلى مجتمع يثمّن التكوين وتبادل المعرفة والتميز التقني في الهندسة المدنية.",
    joinButton: "اكتشف العضوية",
    contactButton: "اقترح دورة تكوينية",
    footerText: "النادي التونسي للهندسة المدنية — نبني معاً مستقبل الهندسة المدنية.",
    footerLinks: "روابط مفيدة",
    about: "من نحن",
    departments: "الأقسام",
    events: "الفعاليات",
    career: "فضاء المسار المهني",
    membership: "العضوية",
    contactLink: "اتصل بنا",
  },
};

function getErrorDetails(error: unknown) {
  if (error && typeof error === "object") {
    const value = error as Record<string, unknown>;
    return {
      message: value.message,
      code: value.code,
      details: value.details,
      hint: value.hint,
    };
  }

  return { message: String(error) };
}

export default function AcademyPage() {
  const { language } = useLanguage();
  const lang: Language = language === "en" || language === "ar" ? language : "fr";
  const t = translations[lang];
  const isRTL = lang === "ar";

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;
  const ForwardArrow = isRTL ? ArrowLeft : ArrowRight;

  const [courses, setCourses] = useState<AcademyCourse[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const loadCourses = useCallback(async () => {
    setCoursesLoading(true);
    setCoursesError(false);

    try {
      const supabase = createClient();

      const academyTable = (supabase as unknown as {
        from: (table: string) => AcademyCourseQuery;
      }).from("academy_courses");

      const { data, error } = await academyTable
        .select(`
          id,
          title_fr,
          title_en,
          title_ar,
          slug,
          description_fr,
          description_en,
          description_ar,
          cover_image_url,
          difficulty_level,
          access_level,
          estimated_duration_minutes,
          category:academy_categories (
            name_fr,
            name_en,
            name_ar
          )
        `)
        .eq("status", "published")
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (error) throw error;

      const rows = Array.isArray(data) ? (data as AcademyCourseQueryRow[]) : [];
      const normalized: AcademyCourse[] = rows.map((course) => ({
        ...course,
        category: Array.isArray(course.category)
          ? course.category[0] ?? null
          : course.category ?? null,
      }));

      setCourses(normalized);
    } catch (error) {
      console.error(
        "CTGC Academy courses loading error:",
        getErrorDetails(error)
      );
      setCourses([]);
      setCoursesError(true);
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  useEffect(() => {
    // `loadCourses` sets loading/error state before its first `await`. Running
    // it from a microtask (rather than calling it synchronously in the effect
    // body) keeps those updates out of the effect's synchronous render pass,
    // the same way a `fetch(...).then(...)` callback would.
    void Promise.resolve().then(() => loadCourses());
  }, [loadCourses, retryKey]);

  function getCourseTitle(course: AcademyCourse) {
    if (lang === "ar") return course.title_ar || course.title_fr;
    return lang === "en" ? course.title_en : course.title_fr;
  }

  function getCourseDescription(course: AcademyCourse) {
    if (lang === "ar") return course.description_ar || course.description_fr || "";
    return lang === "en"
      ? course.description_en || course.description_fr || ""
      : course.description_fr || "";
  }

  function getCategoryName(course: AcademyCourse) {
    if (!course.category) return null;
    if (lang === "ar") return course.category.name_ar || course.category.name_fr;
    return lang === "en"
      ? course.category.name_en || course.category.name_fr
      : course.category.name_fr;
  }

  function getDuration(minutes: number) {
    if (!minutes || minutes <= 0) return "—";
    if (minutes < 60) return `${minutes} ${t.minutes}`;

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return remaining > 0
      ? `${hours} ${t.hours} ${remaining} ${t.minutes}`
      : `${hours} ${t.hours}`;
  }

  const difficultyLabels: Record<Difficulty, string> = {
    beginner: t.beginner,
    intermediate: t.intermediate,
    advanced: t.advanced,
  };

  const accessLabels: Record<AccessLevel, string> = {
    free: t.free,
    members: t.members,
    premium: t.premium,
  };

  return (
    <main dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC"
              width={48}
              height={48}
              className="h-11 w-11 object-contain"
            />
            <div>
              <p className="text-sm font-black tracking-wide text-[#10284A]">CTGC</p>
              <p className="text-[10px] font-semibold tracking-wider text-slate-500">{t.nav}</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/" className="hidden items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#C49A45] sm:flex">
              <BackArrow size={16} />
              {t.back}
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#10284A] text-white">
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-48 -left-20 h-[28rem] w-[28rem] rounded-full border border-white/10" />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-24 lg:grid-cols-[1.3fr_0.7fr] lg:items-center lg:px-8 lg:py-32">
          <div>
            <p className="mb-6 text-xs font-bold tracking-[0.22em] text-[#E1BD70]">{t.eyebrow}</p>
            <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">{t.title}</h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">{t.subtitle}</p>

            <div className="mt-10 flex flex-wrap gap-4">
              <a href="#domains" className="inline-flex items-center gap-3 rounded-lg bg-[#D4AD61] px-6 py-3.5 text-sm font-bold text-[#10284A] transition hover:bg-[#E6C77F]">
                {t.explore}
                <ForwardArrow size={17} />
              </a>
              <Link href="/contact" className="inline-flex items-center gap-3 rounded-lg border border-white/30 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10">
                {t.contact}
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-5 rounded-3xl border border-[#D4AD61]/30" />
            <div className="relative rounded-3xl border border-white/10 bg-white/[0.06] p-8 shadow-2xl backdrop-blur">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AD61] text-[#10284A]">
                <GraduationCap size={34} />
              </div>
              <p className="mt-8 text-xs font-bold tracking-[0.2em] text-[#D4AD61]">CTGC ACADEMY</p>
              <h2 className="mt-3 text-2xl font-extrabold leading-snug">{t.domainsTitle}</h2>
              <div className="mt-8 grid grid-cols-3 gap-3">
                {[DraftingCompass, Building2, Laptop].map((Icon, index) => (
                  <div key={index} className="flex aspect-square items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#D4AD61]">
                    <Icon size={28} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#B58A3B]">{t.introLabel}</p>
            <h2 className="mt-5 text-3xl font-black leading-tight text-[#10284A] sm:text-4xl">{t.introTitle}</h2>
          </div>
          <p className="text-base leading-8 text-slate-600">{t.introText}</p>
        </div>
      </section>

      <section id="domains" className="bg-slate-50 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="text-3xl font-black text-[#10284A] sm:text-4xl">{t.domainsTitle}</h2>
            <p className="mt-4 leading-7 text-slate-600">{t.domainsText}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {t.domains.map((domain, index) => {
              const Icon = domain.icon;
              return (
                <article key={domain.title} className="group rounded-2xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-[#D4AD61] hover:shadow-xl">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#10284A] text-[#D4AD61] transition group-hover:bg-[#D4AD61] group-hover:text-[#10284A]">
                    <Icon size={27} />
                  </div>
                  <p className="mt-6 text-xs font-bold tracking-widest text-[#B58A3B]">0{index + 1}</p>
                  <h3 className="mt-2 text-xl font-extrabold text-[#10284A]">{domain.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{domain.description}</p>
                  <ul className="mt-6 space-y-3 border-t border-slate-100 pt-5">
                    {domain.topics.map((topic) => (
                      <li key={topic} className="flex items-start gap-2 text-sm text-slate-600">
                        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#B58A3B]" />
                        {topic}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-[#B58A3B]">{t.formatLabel}</p>
          <h2 className="mt-5 text-3xl font-black text-[#10284A] sm:text-4xl">{t.formatTitle}</h2>
          <p className="mt-4 leading-7 text-slate-600">{t.formatText}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {t.formats.map((format) => {
            const Icon = format.icon;
            return (
              <article key={format.title} className="rounded-2xl border border-slate-200 p-7 transition hover:border-[#D4AD61] hover:shadow-lg">
                <Icon size={30} className="text-[#B58A3B]" />
                <h3 className="mt-5 text-xl font-extrabold text-[#10284A]">{format.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{format.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="bg-[#F5F2EB] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#A47A2E]">{t.methodLabel}</p>
            <h2 className="mt-5 text-3xl font-black text-[#10284A] sm:text-4xl">{t.methodTitle}</h2>
            <p className="mt-4 leading-7 text-slate-600">{t.methodText}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {t.steps.map((step, index) => (
              <article key={step.title} className="rounded-2xl border border-[#D9C9A7] bg-white p-7">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#10284A] text-lg font-black text-[#D4AD61]">{index + 1}</div>
                <h3 className="mt-6 text-xl font-extrabold text-[#10284A]">{step.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="courses" className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-[#B58A3B]">{t.coursesLabel}</p>
          <h2 className="mt-5 text-3xl font-black leading-tight text-[#10284A] sm:text-4xl">{t.coursesTitle}</h2>
          <p className="mt-5 max-w-2xl leading-8 text-slate-600">{t.coursesText}</p>
        </div>

        {coursesLoading ? (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-[#B58A3B]" />
            <p className="mt-5 text-sm text-slate-600">{t.loadingCourses}</p>
          </div>
        ) : coursesError ? (
          <div className="mt-12 rounded-2xl border border-red-200 bg-red-50 p-10 text-center">
            <p className="text-sm font-semibold text-red-700">{t.coursesError}</p>
            <button type="button" onClick={() => setRetryKey((value) => value + 1)} className="mt-5 rounded-lg bg-[#10284A] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1B3B64]">
              {t.retry}
            </button>
          </div>
        ) : courses.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#10284A] text-[#D4AD61]">
              <BookOpen size={30} />
            </div>
            <h3 className="mt-6 text-xl font-extrabold text-[#10284A]">{t.noCourses}</h3>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">{t.noCoursesNote}</p>
          </div>
        ) : (
          <div className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => {
              const title = getCourseTitle(course);
              const description = getCourseDescription(course);
              const category = getCategoryName(course);

              return (
                <article key={course.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-[#D4AD61] hover:shadow-xl">
                  <div
                    className="relative flex h-52 items-end overflow-hidden bg-gradient-to-br from-[#10284A] to-[#25496F] p-6"
                    style={course.cover_image_url ? {
                      backgroundImage: `linear-gradient(to top, rgba(16,40,74,.95), rgba(16,40,74,.12)), url("${course.cover_image_url}")`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    } : undefined}
                  >
                    <div className="absolute inset-0 bg-[#10284A]/10 transition group-hover:bg-transparent" />
                    <div className="absolute top-5 flex flex-wrap gap-2">
                      <span className="rounded-full bg-[#D4AD61] px-3 py-1 text-xs font-bold text-[#10284A]">
                        {accessLabels[course.access_level] ?? t.free}
                      </span>
                      {category && (
                        <span className="rounded-full border border-white/30 bg-[#10284A]/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                          {category}
                        </span>
                      )}
                    </div>
                    <div className="relative z-10">
                      <h3 className="text-2xl font-black text-white">{title}</h3>
                    </div>
                  </div>

                  <div className="p-6">
                    <p className="min-h-16 text-sm leading-7 text-slate-600">{description}</p>
                    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 border-t border-slate-100 pt-5 text-xs font-semibold text-slate-500">
                      <span className="flex items-center gap-2">
                        <GraduationCap size={16} className="text-[#B58A3B]" />
                        {t.courseLevel}: {difficultyLabels[course.difficulty_level] ?? t.beginner}
                      </span>
                      <span className="flex items-center gap-2">
                        <BookOpen size={15} className="text-[#B58A3B]" />
                        {getDuration(course.estimated_duration_minutes)}
                      </span>
                    </div>
                    <Link href={`/academy/${encodeURIComponent(course.slug)}`} className="mt-6 flex items-center justify-between rounded-lg bg-[#10284A] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#1B3B64]">
                      {t.viewCourse}
                      <ForwardArrow size={17} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-10 flex gap-4 rounded-xl border border-[#D9C9A7] bg-[#F5F2EB] p-6">
          <GraduationCap className="mt-1 shrink-0 text-[#A47A2E]" size={25} />
          <div>
            <h3 className="font-extrabold text-[#10284A]">{t.certificateTitle}</h3>
            <p className="mt-2 text-sm leading-7 text-slate-600">{t.certificateText}</p>
          </div>
        </div>
      </section>

      <section className="bg-[#10284A] px-5 py-20 text-center text-white lg:py-24">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AD61] text-[#10284A]">
            <GraduationCap size={33} />
          </div>
          <h2 className="mt-7 text-3xl font-black leading-tight sm:text-4xl">{t.joinTitle}</h2>
          <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-300">{t.joinText}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <Link href="/membership" className="inline-flex items-center gap-3 rounded-lg bg-[#D4AD61] px-6 py-3.5 text-sm font-bold text-[#10284A] transition hover:bg-[#E6C77F]">
              {t.joinButton}
              <ForwardArrow size={17} />
            </Link>
            <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(lang === "fr" ? "Proposition de formation - CTGC Academy" : lang === "en" ? "Training proposal - CTGC Academy" : "اقتراح دورة تكوينية - أكاديمية النادي")}`} className="inline-flex items-center gap-3 rounded-lg border border-white/30 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10">
              {t.contactButton}
              <Mail size={17} />
            </a>
          </div>
        </div>
      </section>

      <footer className="bg-[#0A1B32] px-5 py-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Image src="/images/ctgc-logo.png.png" alt="CTGC" width={44} height={44} className="h-10 w-10 object-contain" />
              <span className="text-xl font-black tracking-wider">CTGC</span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">{t.footerText}</p>
          </div>

          <div>
            <h3 className="font-bold text-[#D4AD61]">{t.footerLinks}</h3>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm text-slate-300">
              <Link href="/about" className="hover:text-[#D4AD61]">{t.about}</Link>
              <Link href="/departments" className="hover:text-[#D4AD61]">{t.departments}</Link>
              <Link href="/events" className="hover:text-[#D4AD61]">{t.events}</Link>
              <Link href="/career" className="hover:text-[#D4AD61]">{t.career}</Link>
              <Link href="/membership" className="hover:text-[#D4AD61]">{t.membership}</Link>
              <Link href="/contact" className="hover:text-[#D4AD61]">{t.contactLink}</Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-[#D4AD61]">{t.contactLink}</h3>
            <a href={`mailto:${EMAIL}`} className="mt-5 inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-[#D4AD61]">
              <Mail size={16} />
              {EMAIL}
            </a>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 pt-6 text-center text-xs text-slate-500">
          © 2026 CTGC. {t.footerText}
        </div>
      </footer>
    </main>
  );
}
