
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  FileText,
  GraduationCap,
  Lightbulb,
  Mail,
  Network,
  Search,
  Target,
  Users,
} from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const EMAIL = "clubtunisiengeniecivil@gmail.com";

const translations = {
  fr: {
    back: "Retour à l'accueil",
    nav: "Espace carrière",
    eyebrow: "CTGC · CARRIÈRE",
    title: "Construisez votre avenir professionnel.",
    subtitle:
      "Le CTGC accompagne les étudiants et les jeunes professionnels du génie civil dans leur développement, leur préparation au marché du travail et leur découverte du monde professionnel.",
    explore: "Découvrir les ressources",
    contact: "Nous contacter",
    introLabel: "VOTRE AVENIR COMMENCE ICI",
    introTitle: "Transformez vos compétences en opportunités.",
    introText:
      "La transition entre les études et la vie professionnelle demande de la préparation, de la confiance et une bonne connaissance du secteur. Le CTGC souhaite créer un espace qui aide sa communauté à mieux préparer cette étape.",
    servicesTitle: "Développez votre potentiel",
    servicesSubtitle:
      "Des axes d'accompagnement pour mieux préparer votre parcours professionnel.",
    services: [
      {
        icon: FileText,
        title: "CV et portfolio",
        description:
          "Apprenez à présenter vos compétences techniques, vos projets académiques, vos stages et vos expériences dans un CV clair et professionnel.",
        items: ["Structure et rédaction du CV", "Portfolio de projets", "Valorisation des compétences"],
      },
      {
        icon: Search,
        title: "Recherche d'emploi",
        description:
          "Découvrez les méthodes et les ressources utiles pour rechercher un stage, un premier emploi ou une nouvelle opportunité.",
        items: ["Méthodes de recherche", "Préparation des candidatures", "Veille professionnelle"],
      },
      {
        icon: Users,
        title: "Préparation aux entretiens",
        description:
          "Développez votre capacité à présenter votre parcours, expliquer vos compétences et communiquer avec les recruteurs.",
        items: ["Présentation personnelle", "Questions techniques", "Communication professionnelle"],
      },
      {
        icon: GraduationCap,
        title: "Orientation professionnelle",
        description:
          "Explorez les différentes spécialités du génie civil et découvrez les compétences associées aux métiers du secteur.",
        items: ["Bâtiment et structures", "Travaux publics et infrastructures", "Études et ingénierie"],
      },
      {
        icon: Network,
        title: "Réseau professionnel",
        description:
          "Favorisez les échanges entre étudiants, ingénieurs, techniciens, enseignants et acteurs du secteur.",
        items: ["Rencontres professionnelles", "Échanges d'expérience", "Relations avec les entreprises"],
      },
      {
        icon: Lightbulb,
        title: "Compétences et évolution",
        description:
          "Identifiez les compétences techniques et transversales à développer pour progresser dans votre carrière.",
        items: ["Compétences numériques", "Logiciels du génie civil", "Gestion et travail en équipe"],
      },
    ],
    pathsLabel: "LE SECTEUR DU GÉNIE CIVIL",
    pathsTitle: "Un secteur, de nombreuses possibilités.",
    pathsText:
      "Le génie civil regroupe plusieurs domaines complémentaires. Comprendre leurs missions permet de mieux identifier ses intérêts et de construire un projet professionnel cohérent.",
    paths: [
      {
        icon: Building2,
        title: "Bâtiment et structures",
        description: "Conception, calcul, dessin technique, suivi et réalisation des ouvrages.",
      },
      {
        icon: Target,
        title: "Travaux publics",
        description: "Routes, ouvrages d'art, réseaux, aménagements et infrastructures.",
      },
      {
        icon: BriefcaseBusiness,
        title: "Bureaux d'études",
        description: "Études techniques, dimensionnement, conception et assistance aux projets.",
      },
      {
        icon: GraduationCap,
        title: "Recherche et formation",
        description: "Innovation, recherche appliquée, enseignement et transmission des connaissances.",
      },
    ],
    opportunitiesLabel: "OPPORTUNITÉS",
    opportunitiesTitle: "Restez attentifs aux opportunités.",
    opportunitiesText:
      "Le CTGC souhaite faciliter la circulation des informations relatives aux stages, aux offres d'emploi, aux événements professionnels et aux programmes de formation. Les annonces seront publiées lorsqu'elles auront été vérifiées et confirmées.",
    noListings: "Aucune offre vérifiée n'est actuellement publiée dans cet espace.",
    noListingsNote:
      "Revenez consulter cette rubrique pour découvrir les prochaines opportunités communiquées au CTGC.",
    stepsTitle: "Préparez votre parcours",
    steps: [
      {
        title: "Identifiez votre objectif",
        description: "Déterminez le domaine, le métier ou l'expérience que vous souhaitez découvrir.",
      },
      {
        title: "Préparez votre candidature",
        description: "Organisez votre CV, vos projets et les éléments qui démontrent vos compétences.",
      },
      {
        title: "Développez votre réseau",
        description: "Participez aux activités et échangez avec la communauté du génie civil.",
      },
    ],
    joinTitle: "Votre parcours professionnel mérite un réseau solide.",
    joinText:
      "Rejoignez une communauté qui encourage l'apprentissage, les échanges et le développement professionnel dans le génie civil.",
    joinButton: "Découvrir l'adhésion",
    contactButton: "Contacter le CTGC",
    footerText: "Club Tunisien du Génie Civil — Construire ensemble l'avenir du génie civil.",
    footerLinks: "Liens utiles",
    about: "À propos",
    departments: "Départements",
    events: "Événements",
    membership: "Adhésion",
    contactLink: "Contact",
  },
  en: {
    back: "Back to home",
    nav: "Career Hub",
    eyebrow: "CTGC · CAREER",
    title: "Build your professional future.",
    subtitle:
      "CTGC supports civil engineering students and young professionals in developing their skills, preparing for the job market and discovering the professional world.",
    explore: "Explore resources",
    contact: "Contact us",
    introLabel: "YOUR FUTURE STARTS HERE",
    introTitle: "Turn your skills into opportunities.",
    introText:
      "Moving from education into professional life requires preparation, confidence and an understanding of the industry. CTGC aims to create a space that helps its community prepare for this important transition.",
    servicesTitle: "Develop your potential",
    servicesSubtitle:
      "Key areas of support to help you prepare for your professional journey.",
    services: [
      {
        icon: FileText,
        title: "CV and portfolio",
        description:
          "Learn how to present your technical skills, academic projects, internships and experience in a clear, professional CV.",
        items: ["CV structure and writing", "Project portfolio", "Showcasing your skills"],
      },
      {
        icon: Search,
        title: "Job search",
        description:
          "Discover useful methods and resources for finding an internship, your first job or a new professional opportunity.",
        items: ["Job-search methods", "Application preparation", "Professional monitoring"],
      },
      {
        icon: Users,
        title: "Interview preparation",
        description:
          "Improve your ability to present your background, explain your skills and communicate with recruiters.",
        items: ["Personal introduction", "Technical questions", "Professional communication"],
      },
      {
        icon: GraduationCap,
        title: "Career orientation",
        description:
          "Explore civil engineering specializations and discover the skills associated with different industry roles.",
        items: ["Building and structures", "Public works and infrastructure", "Engineering and design"],
      },
      {
        icon: Network,
        title: "Professional networking",
        description:
          "Encourage connections between students, engineers, technicians, educators and industry professionals.",
        items: ["Professional meetings", "Experience sharing", "Company connections"],
      },
      {
        icon: Lightbulb,
        title: "Skills and development",
        description:
          "Identify the technical and transferable skills you need to develop throughout your career.",
        items: ["Digital skills", "Civil engineering software", "Management and teamwork"],
      },
    ],
    pathsLabel: "THE CIVIL ENGINEERING INDUSTRY",
    pathsTitle: "One industry, many possibilities.",
    pathsText:
      "Civil engineering includes several complementary fields. Understanding their responsibilities helps you identify your interests and build a coherent career plan.",
    paths: [
      {
        icon: Building2,
        title: "Building and structures",
        description: "Design, structural analysis, technical drafting and construction supervision.",
      },
      {
        icon: Target,
        title: "Public works",
        description: "Roads, bridges, networks, urban development and infrastructure.",
      },
      {
        icon: BriefcaseBusiness,
        title: "Engineering consultancies",
        description: "Technical studies, structural design, engineering and project support.",
      },
      {
        icon: GraduationCap,
        title: "Research and education",
        description: "Innovation, applied research, teaching and knowledge sharing.",
      },
    ],
    opportunitiesLabel: "OPPORTUNITIES",
    opportunitiesTitle: "Stay informed about opportunities.",
    opportunitiesText:
      "CTGC aims to facilitate access to information about internships, job openings, professional events and training programmes. Announcements will be published when they have been verified and confirmed.",
    noListings: "There are currently no verified opportunities published in this section.",
    noListingsNote:
      "Check this section again to discover future opportunities shared with CTGC.",
    stepsTitle: "Prepare your career journey",
    steps: [
      {
        title: "Define your objective",
        description: "Identify the field, role or experience you want to explore.",
      },
      {
        title: "Prepare your application",
        description: "Organize your CV, projects and evidence of your skills.",
      },
      {
        title: "Build your network",
        description: "Take part in activities and connect with the civil engineering community.",
      },
    ],
    joinTitle: "Your professional journey deserves a strong network.",
    joinText:
      "Join a community that encourages learning, collaboration and professional development in civil engineering.",
    joinButton: "Explore membership",
    contactButton: "Contact CTGC",
    footerText: "Tunisian Civil Engineering Club — Building the future of civil engineering together.",
    footerLinks: "Useful links",
    about: "About",
    departments: "Departments",
    events: "Events",
    membership: "Membership",
    contactLink: "Contact",
  },
  ar: {
    back: "العودة إلى الرئيسية",
    nav: "فضاء المسار المهني",
    eyebrow: "النادي التونسي للهندسة المدنية · المسار المهني",
    title: "ابنِ مستقبلك المهني.",
    subtitle:
      "يسعى النادي التونسي للهندسة المدنية إلى دعم طلبة الهندسة المدنية والمهنيين الشباب في تطوير مهاراتهم والاستعداد لسوق الشغل واكتشاف الحياة المهنية.",
    explore: "اكتشف الموارد",
    contact: "اتصل بنا",
    introLabel: "مستقبلك يبدأ من هنا",
    introTitle: "حوّل مهاراتك إلى فرص.",
    introText:
      "يتطلب الانتقال من الدراسة إلى الحياة المهنية الاستعداد والثقة والمعرفة بقطاع الهندسة المدنية. يهدف النادي إلى توفير فضاء يساعد مجتمعه على الاستعداد لهذه المرحلة.",
    servicesTitle: "طوّر قدراتك",
    servicesSubtitle: "مجالات دعم تساعدك على الاستعداد لمسارك المهني.",
    services: [
      {
        icon: FileText,
        title: "السيرة الذاتية وملف الأعمال",
        description: "تعلّم كيفية تقديم مهاراتك التقنية ومشاريعك الأكاديمية وتربصاتك وخبراتك بطريقة مهنية.",
        items: ["إعداد السيرة الذاتية", "ملف المشاريع", "إبراز المهارات"],
      },
      {
        icon: Search,
        title: "البحث عن عمل",
        description: "اكتشف الطرق والموارد المفيدة للبحث عن تربص أو أول وظيفة أو فرصة مهنية جديدة.",
        items: ["طرق البحث عن عمل", "إعداد الترشحات", "متابعة الفرص المهنية"],
      },
      {
        icon: Users,
        title: "الاستعداد لمقابلات العمل",
        description: "طوّر قدرتك على تقديم مسارك وشرح مهاراتك والتواصل مع مسؤولي الانتداب.",
        items: ["التعريف بالنفس", "الأسئلة التقنية", "التواصل المهني"],
      },
      {
        icon: GraduationCap,
        title: "التوجيه المهني",
        description: "اكتشف اختصاصات الهندسة المدنية والمهارات المطلوبة في مختلف المهن.",
        items: ["البناء والمنشآت", "الأشغال العامة والبنية التحتية", "الدراسات والهندسة"],
      },
      {
        icon: Network,
        title: "العلاقات المهنية",
        description: "شجّع التواصل بين الطلبة والمهندسين والتقنيين والأساتذة ومهنيي القطاع.",
        items: ["اللقاءات المهنية", "تبادل الخبرات", "التواصل مع المؤسسات"],
      },
      {
        icon: Lightbulb,
        title: "المهارات والتطور",
        description: "حدّد المهارات التقنية والشخصية التي تحتاج إلى تطويرها خلال مسارك المهني.",
        items: ["المهارات الرقمية", "برمجيات الهندسة المدنية", "التسيير والعمل الجماعي"],
      },
    ],
    pathsLabel: "قطاع الهندسة المدنية",
    pathsTitle: "قطاع واحد وآفاق متعددة.",
    pathsText:
      "تضم الهندسة المدنية مجالات متكاملة. يساعد فهم مهامها على تحديد اهتماماتك وبناء مشروع مهني واضح.",
    paths: [
      {
        icon: Building2,
        title: "البناء والمنشآت",
        description: "التصميم والحساب الإنشائي والرسم التقني ومتابعة الإنجاز.",
      },
      {
        icon: Target,
        title: "الأشغال العامة",
        description: "الطرقات والجسور والشبكات والتهيئة والبنية التحتية.",
      },
      {
        icon: BriefcaseBusiness,
        title: "مكاتب الدراسات",
        description: "الدراسات التقنية والتصميم والحساب الهندسي ومرافقة المشاريع.",
      },
      {
        icon: GraduationCap,
        title: "البحث والتكوين",
        description: "الابتكار والبحث التطبيقي والتعليم ونقل المعرفة.",
      },
    ],
    opportunitiesLabel: "الفرص المهنية",
    opportunitiesTitle: "تابع الفرص المهنية.",
    opportunitiesText:
      "يسعى النادي إلى تسهيل الوصول إلى المعلومات المتعلقة بالتربصات وعروض الشغل والفعاليات المهنية وبرامج التكوين. سيتم نشر الإعلانات بعد التثبت منها وتأكيدها.",
    noListings: "لا توجد حالياً فرص مؤكدة منشورة في هذا القسم.",
    noListingsNote: "تابع هذا القسم للاطلاع على الفرص القادمة التي يتم مشاركتها مع النادي.",
    stepsTitle: "حضّر مسارك المهني",
    steps: [
      {
        title: "حدّد هدفك",
        description: "اختر المجال أو المهنة أو التجربة التي ترغب في اكتشافها.",
      },
      {
        title: "حضّر ملف ترشحك",
        description: "نظّم سيرتك الذاتية ومشاريعك والأدلة التي تبرز مهاراتك.",
      },
      {
        title: "وسّع شبكة علاقاتك",
        description: "شارك في الأنشطة وتواصل مع مجتمع الهندسة المدنية.",
      },
    ],
    joinTitle: "مسارك المهني يستحق شبكة علاقات قوية.",
    joinText:
      "انضم إلى مجتمع يشجع التعلم والتعاون والتطور المهني في مجال الهندسة المدنية.",
    joinButton: "اكتشف العضوية",
    contactButton: "اتصل بالنادي",
    footerText: "النادي التونسي للهندسة المدنية — نبني معاً مستقبل الهندسة المدنية.",
    footerLinks: "روابط مفيدة",
    about: "من نحن",
    departments: "الأقسام",
    events: "الفعاليات",
    membership: "العضوية",
    contactLink: "اتصل بنا",
  },
};

export default function CareerPage() {
  const { language } = useLanguage();
  const lang = language === "en" || language === "ar" ? language : "fr";
  const t = translations[lang];
  const isRTL = lang === "ar";
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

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
              <p className="text-[10px] font-semibold tracking-wider text-slate-500">
                {t.nav}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/"
              className="hidden items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#C49A45] sm:flex"
            >
              {isRTL ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
              {t.back}
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#10284A] text-white">
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-52 -left-20 h-[30rem] w-[30rem] rounded-full border border-white/10" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-24 lg:grid-cols-[1.3fr_0.7fr] lg:items-center lg:px-8 lg:py-32">
          <div>
            <p className="mb-6 text-xs font-bold tracking-[0.25em] text-[#E1BD70]">
              {t.eyebrow}
            </p>
            <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {t.title}
            </h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
              {t.subtitle}
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <a
                href="#resources"
                className="inline-flex items-center gap-3 rounded-lg bg-[#D4AD61] px-6 py-3.5 text-sm font-bold text-[#10284A] transition hover:bg-[#E6C77F]"
              >
                {t.explore}
                <Arrow size={17} />
              </a>
              <Link
                href="/contact"
                className="inline-flex items-center gap-3 rounded-lg border border-white/30 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
              >
                {t.contact}
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-5 rounded-3xl border border-[#D4AD61]/30" />
            <div className="relative rounded-3xl border border-white/10 bg-white/[0.06] p-8 shadow-2xl backdrop-blur">
              <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AD61] text-[#10284A]">
                <BriefcaseBusiness size={32} />
              </div>
              <p className="text-xs font-bold tracking-[0.2em] text-[#D4AD61]">
                CTGC
              </p>
              <h2 className="mt-3 text-2xl font-extrabold leading-snug">
                {t.pathsTitle}
              </h2>
              <div className="mt-8 space-y-4">
                {[Building2, Target, GraduationCap].map((Icon, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 border-t border-white/10 pt-4"
                  >
                    <Icon className="text-[#D4AD61]" size={21} />
                    <div className="h-2 flex-1 rounded-full bg-white/10">
                      <div
                        className="h-2 rounded-full bg-[#D4AD61]"
                        style={{ width: `${85 - index * 18}%` }}
                      />
                    </div>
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
            <p className="text-xs font-bold tracking-[0.2em] text-[#B58A3B]">
              {t.introLabel}
            </p>
            <h2 className="mt-5 text-3xl font-black leading-tight text-[#10284A] sm:text-4xl">
              {t.introTitle}
            </h2>
          </div>
          <p className="text-base leading-8 text-slate-600">{t.introText}</p>
        </div>
      </section>

      <section id="resources" className="bg-slate-50 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="text-3xl font-black text-[#10284A] sm:text-4xl">
              {t.servicesTitle}
            </h2>
            <p className="mt-4 leading-7 text-slate-600">{t.servicesSubtitle}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {t.services.map((service, index) => {
              const Icon = service.icon;
              return (
                <article
                  key={service.title}
                  className="group rounded-2xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-[#D4AD61] hover:shadow-xl"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#10284A] text-[#D4AD61] transition group-hover:bg-[#D4AD61] group-hover:text-[#10284A]">
                    <Icon size={27} />
                  </div>
                  <p className="mt-6 text-xs font-bold tracking-widest text-[#B58A3B]">
                    0{index + 1}
                  </p>
                  <h3 className="mt-2 text-xl font-extrabold text-[#10284A]">
                    {service.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {service.description}
                  </p>
                  <ul className="mt-6 space-y-3 border-t border-slate-100 pt-5">
                    {service.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                        <CheckCircle2
                          size={16}
                          className="mt-0.5 shrink-0 text-[#B58A3B]"
                        />
                        {item}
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
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#B58A3B]">
              {t.pathsLabel}
            </p>
            <h2 className="mt-5 text-3xl font-black leading-tight text-[#10284A] sm:text-4xl">
              {t.pathsTitle}
            </h2>
            <p className="mt-5 leading-8 text-slate-600">{t.pathsText}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {t.paths.map((path) => {
              const Icon = path.icon;
              return (
                <article
                  key={path.title}
                  className="rounded-2xl border border-slate-200 p-6 transition hover:border-[#D4AD61] hover:shadow-lg"
                >
                  <Icon size={27} className="text-[#B58A3B]" />
                  <h3 className="mt-5 text-lg font-extrabold text-[#10284A]">
                    {path.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {path.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#F5F2EB] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-[#A47A2E]">
                {t.opportunitiesLabel}
              </p>
              <h2 className="mt-5 text-3xl font-black leading-tight text-[#10284A] sm:text-4xl">
                {t.opportunitiesTitle}
              </h2>
              <p className="mt-5 leading-8 text-slate-600">
                {t.opportunitiesText}
              </p>
              <Link
                href="/contact"
                className="mt-8 inline-flex items-center gap-3 rounded-lg bg-[#10284A] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#193D6B]"
              >
                {t.contact}
                <Arrow size={17} />
              </Link>
            </div>

            <div className="rounded-2xl border border-[#D9C9A7] bg-white p-8 shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#F5F2EB] text-[#A47A2E]">
                <BriefcaseBusiness size={27} />
              </div>
              <h3 className="mt-6 text-xl font-extrabold text-[#10284A]">
                {t.noListings}
              </h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                {t.noListingsNote}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-12 text-center text-3xl font-black text-[#10284A] sm:text-4xl">
            {t.stepsTitle}
          </h2>
          <div className="space-y-5">
            {t.steps.map((step, index) => (
              <div
                key={step.title}
                className="flex gap-5 rounded-2xl border border-slate-200 p-6"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#10284A] text-lg font-black text-[#D4AD61]">
                  {index + 1}
                </div>
                <div>
                  <h3 className="font-extrabold text-[#10284A]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-600">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#10284A] px-5 py-20 text-center text-white lg:py-24">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AD61] text-[#10284A]">
            <Network size={31} />
          </div>
          <h2 className="mt-7 text-3xl font-black leading-tight sm:text-4xl">
            {t.joinTitle}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-300">
            {t.joinText}
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <Link
              href="/membership"
              className="inline-flex items-center gap-3 rounded-lg bg-[#D4AD61] px-6 py-3.5 text-sm font-bold text-[#10284A] transition hover:bg-[#E6C77F]"
            >
              {t.joinButton}
              <Arrow size={17} />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-3 rounded-lg border border-white/30 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
            >
              {t.contactButton}
              <Mail size={17} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#0A1B32] px-5 py-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/images/ctgc-logo.png.png"
                alt="CTGC"
                width={44}
                height={44}
                className="h-10 w-10 object-contain"
              />
              <span className="text-xl font-black tracking-wider">CTGC</span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
              {t.footerText}
            </p>
          </div>

          <div>
            <h3 className="font-bold text-[#D4AD61]">{t.footerLinks}</h3>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm text-slate-300">
              <Link href="/about" className="hover:text-[#D4AD61]">{t.about}</Link>
              <Link href="/departments" className="hover:text-[#D4AD61]">{t.departments}</Link>
              <Link href="/events" className="hover:text-[#D4AD61]">{t.events}</Link>
              <Link href="/membership" className="hover:text-[#D4AD61]">{t.membership}</Link>
              <Link href="/contact" className="hover:text-[#D4AD61]">{t.contactLink}</Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-[#D4AD61]">{t.contactLink}</h3>
            <a
              href={`mailto:${EMAIL}`}
              className="mt-5 inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-[#D4AD61]"
            >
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
