
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Handshake,
  Lightbulb,
  Megaphone,
  Users,
  Wrench,
} from "lucide-react";

import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const translations = {
  fr: {
    back: "Retour à l'accueil",
    eyebrow: "Notre organisation",
    title: "Six départements,",
    titleAccent: "une ambition commune.",
    intro:
      "Le CTGC s'appuie sur six départements complémentaires qui travaillent ensemble pour développer les compétences, encourager l'innovation et créer des opportunités dans le domaine du génie civil.",
    explore: "Découvrir nos départements",
    missionLabel: "Une organisation structurée",
    missionTitle: "Des équipes complémentaires au service du génie civil",
    missionText:
      "Chaque département possède ses propres missions et responsabilités. Leur collaboration permet au CTGC de concrétiser ses projets, de proposer des activités de qualité et de construire une communauté dynamique.",
    responsibilities: "Principales responsabilités",
    departments: [
      {
        name: "Événementiel",
        subtitle: "Créer des expériences et des rencontres",
        description:
          "Le département Événementiel conçoit et organise les activités, rencontres et manifestations du CTGC.",
        tasks: [
          "Organisation des conférences et séminaires",
          "Visites techniques et sorties de terrain",
          "Rencontres professionnelles et networking",
          "Gestion logistique des événements",
        ],
      },
      {
        name: "Ressources humaines",
        subtitle: "Développer les talents et la cohésion",
        description:
          "Le département RH accompagne les membres, structure les équipes et contribue à créer un environnement de travail motivant.",
        tasks: [
          "Recrutement et intégration des membres",
          "Suivi des équipes et des départements",
          "Développement des compétences internes",
          "Cohésion et engagement des membres",
        ],
      },
      {
        name: "Marketing & Communication",
        subtitle: "Faire rayonner l'identité du CTGC",
        description:
          "Ce département développe l'image du CTGC et assure une communication cohérente auprès de sa communauté et de ses partenaires.",
        tasks: [
          "Gestion des réseaux sociaux",
          "Création de contenus et supports visuels",
          "Communication institutionnelle",
          "Promotion des activités et projets",
        ],
      },
      {
        name: "Partenariats",
        subtitle: "Construire des relations durables",
        description:
          "Le département Partenariats développe les relations avec les entreprises, institutions et acteurs du secteur du génie civil.",
        tasks: [
          "Prospection de partenaires",
          "Développement des relations institutionnelles",
          "Recherche de sponsoring",
          "Suivi des conventions et collaborations",
        ],
      },
      {
        name: "Projets & Innovation",
        subtitle: "Transformer les idées en projets",
        description:
          "Ce département encourage l'initiative, accompagne les projets innovants et développe des solutions répondant aux besoins du secteur.",
        tasks: [
          "Conception et gestion de projets",
          "Développement d'initiatives innovantes",
          "Organisation de projets collaboratifs",
          "Recherche de solutions et nouvelles idées",
        ],
      },
      {
        name: "Technique & Formation",
        subtitle: "Partager le savoir et renforcer les compétences",
        description:
          "Le département Technique & Formation propose des activités d'apprentissage et de perfectionnement autour des outils et pratiques du génie civil.",
        tasks: [
          "Formations techniques et ateliers",
          "Initiation aux logiciels professionnels",
          "Partage de connaissances et expertise",
          "Veille technique et innovation",
        ],
      },
    ],
    joinTitle: "Envie de contribuer à nos projets ?",
    joinText:
      "Rejoignez une équipe, partagez vos compétences et participez au développement du génie civil en Tunisie.",
    joinButton: "Rejoindre le CTGC",
    contact: "Nous contacter",
    footer: "Club Tunisien du Génie Civil",
    footerText: "Ensemble, construisons l'avenir du génie civil.",
    links: "Liens utiles",
    home: "Accueil",
    about: "À propos",
    contactLink: "Contact",
    rights: "Tous droits réservés.",
  },
  en: {
    back: "Back to homepage",
    eyebrow: "Our organization",
    title: "Six departments,",
    titleAccent: "one shared ambition.",
    intro:
      "CTGC is built around six complementary departments working together to develop skills, encourage innovation and create opportunities in civil engineering.",
    explore: "Explore our departments",
    missionLabel: "A structured organization",
    missionTitle: "Complementary teams serving civil engineering",
    missionText:
      "Each department has its own missions and responsibilities. Their collaboration enables CTGC to deliver projects, provide quality activities and build a dynamic community.",
    responsibilities: "Key responsibilities",
    departments: [
      {
        name: "Events",
        subtitle: "Creating experiences and connections",
        description:
          "The Events Department designs and organizes CTGC activities, meetings and events.",
        tasks: [
          "Conferences and seminars",
          "Technical visits and site tours",
          "Professional meetings and networking",
          "Event logistics and coordination",
        ],
      },
      {
        name: "Human Resources",
        subtitle: "Developing talent and team spirit",
        description:
          "The HR Department supports members, structures teams and helps create a motivating working environment.",
        tasks: [
          "Member recruitment and onboarding",
          "Team and department follow-up",
          "Internal skills development",
          "Member engagement and team cohesion",
        ],
      },
      {
        name: "Marketing & Communication",
        subtitle: "Building the CTGC identity",
        description:
          "This department develops CTGC's image and ensures consistent communication with its community and partners.",
        tasks: [
          "Social media management",
          "Content and visual design",
          "Institutional communication",
          "Promotion of activities and projects",
        ],
      },
      {
        name: "Partnerships",
        subtitle: "Building lasting relationships",
        description:
          "The Partnerships Department develops relationships with companies, institutions and civil engineering stakeholders.",
        tasks: [
          "Partner prospecting",
          "Institutional relationship development",
          "Sponsorship opportunities",
          "Partnership agreements and follow-up",
        ],
      },
      {
        name: "Projects & Innovation",
        subtitle: "Turning ideas into projects",
        description:
          "This department encourages initiative, supports innovative projects and develops solutions for the sector.",
        tasks: [
          "Project design and management",
          "Development of innovative initiatives",
          "Collaborative projects",
          "Research into new ideas and solutions",
        ],
      },
      {
        name: "Technical & Training",
        subtitle: "Sharing knowledge and strengthening skills",
        description:
          "The Technical & Training Department provides learning and development activities focused on civil engineering tools and practices.",
        tasks: [
          "Technical training and workshops",
          "Professional software training",
          "Knowledge and expertise sharing",
          "Technical monitoring and innovation",
        ],
      },
    ],
    joinTitle: "Would you like to contribute to our projects?",
    joinText:
      "Join a team, share your skills and help advance civil engineering in Tunisia.",
    joinButton: "Join CTGC",
    contact: "Contact us",
    footer: "Tunisian Civil Engineering Club",
    footerText: "Together, building the future of civil engineering.",
    links: "Useful links",
    home: "Home",
    about: "About",
    contactLink: "Contact",
    rights: "All rights reserved.",
  },
  ar: {
    back: "العودة إلى الصفحة الرئيسية",
    eyebrow: "منظمتنا",
    title: "ستة أقسام،",
    titleAccent: "وطموح واحد.",
    intro:
      "يعتمد النادي التونسي للهندسة المدنية على ستة أقسام متكاملة تعمل معاً لتطوير المهارات وتشجيع الابتكار وخلق فرص جديدة في مجال الهندسة المدنية.",
    explore: "اكتشف أقسامنا",
    missionLabel: "منظمة ذات هيكل واضح",
    missionTitle: "فرق متكاملة لخدمة الهندسة المدنية",
    missionText:
      "يتمتع كل قسم بمهامه ومسؤولياته الخاصة. ويسمح التعاون بينها بإنجاز مشاريع النادي وتقديم أنشطة ذات جودة وبناء مجتمع حيوي وفعال.",
    responsibilities: "أهم المسؤوليات",
    departments: [
      {
        name: "قسم الفعاليات",
        subtitle: "خلق التجارب وفرص التواصل",
        description:
          "يتولى قسم الفعاليات تصميم وتنظيم أنشطة النادي واللقاءات والتظاهرات المختلفة.",
        tasks: [
          "تنظيم المؤتمرات والندوات",
          "الزيارات الفنية والميدانية",
          "اللقاءات المهنية والتواصل",
          "التنظيم اللوجستي للفعاليات",
        ],
      },
      {
        name: "قسم الموارد البشرية",
        subtitle: "تطوير المواهب وتعزيز روح الفريق",
        description:
          "يرافق قسم الموارد البشرية الأعضاء وينظم الفرق ويساهم في توفير بيئة عمل محفزة.",
        tasks: [
          "انتداب الأعضاء ودمجهم",
          "متابعة الفرق والأقسام",
          "تطوير المهارات الداخلية",
          "تعزيز الانتماء والتعاون",
        ],
      },
      {
        name: "قسم التسويق والاتصال",
        subtitle: "تعزيز هوية النادي",
        description:
          "يعمل هذا القسم على تطوير صورة النادي وضمان تواصل منسجم مع الأعضاء والشركاء.",
        tasks: [
          "إدارة شبكات التواصل الاجتماعي",
          "إنتاج المحتوى والتصاميم",
          "الاتصال المؤسساتي",
          "الترويج للأنشطة والمشاريع",
        ],
      },
      {
        name: "قسم الشراكات",
        subtitle: "بناء علاقات مستدامة",
        description:
          "يطور قسم الشراكات العلاقات مع الشركات والمؤسسات ومختلف الفاعلين في قطاع الهندسة المدنية.",
        tasks: [
          "البحث عن الشركاء",
          "تطوير العلاقات المؤسساتية",
          "البحث عن فرص الدعم والرعاية",
          "متابعة الاتفاقيات والتعاون",
        ],
      },
      {
        name: "قسم المشاريع والابتكار",
        subtitle: "تحويل الأفكار إلى مشاريع",
        description:
          "يشجع هذا القسم المبادرات ويدعم المشاريع المبتكرة ويطور حلولاً تستجيب لحاجيات القطاع.",
        tasks: [
          "تصميم وإدارة المشاريع",
          "تطوير المبادرات المبتكرة",
          "تنظيم المشاريع المشتركة",
          "البحث عن أفكار وحلول جديدة",
        ],
      },
      {
        name: "قسم التقنية والتكوين",
        subtitle: "تبادل المعرفة وتطوير المهارات",
        description:
          "يوفر قسم التقنية والتكوين أنشطة تعليمية وتطويرية حول أدوات وممارسات الهندسة المدنية.",
        tasks: [
          "التكوينات التقنية وورشات العمل",
          "التدريب على البرامج المهنية",
          "تبادل المعرفة والخبرات",
          "المتابعة التقنية والابتكار",
        ],
      },
    ],
    joinTitle: "هل ترغب في المساهمة في مشاريعنا؟",
    joinText:
      "انضم إلى أحد الفرق وشارك مهاراتك وساهم في تطوير الهندسة المدنية في تونس.",
    joinButton: "انضم إلى النادي",
    contact: "اتصل بنا",
    footer: "النادي التونسي للهندسة المدنية",
    footerText: "معاً نبني مستقبل الهندسة المدنية.",
    links: "روابط مفيدة",
    home: "الرئيسية",
    about: "من نحن",
    contactLink: "اتصل بنا",
    rights: "جميع الحقوق محفوظة.",
  },
};

const departmentIcons = [
  CalendarDays,
  Users,
  Megaphone,
  Handshake,
  Lightbulb,
  Wrench,
];

export default function DepartmentsPage() {
  const { language } = useLanguage();
  const lang = language === "en" || language === "ar" ? language : "fr";
  const content = translations[lang];
  const isArabic = lang === "ar";

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen overflow-hidden bg-white text-slate-900"
    >
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC"
              width={52}
              height={52}
              className="h-12 w-12 object-contain"
              priority
            />
            <span className="hidden text-sm font-extrabold tracking-wide text-[#10233F] sm:block">
              CTGC
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="hidden items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#C49A42] sm:flex"
            >
              {isArabic ? (
                <ArrowRight size={16} />
              ) : (
                <ArrowLeft size={16} />
              )}
              {content.back}
            </Link>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#10233F] px-5 py-24 text-white lg:py-32">
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-48 -left-20 h-96 w-96 rounded-full border border-[#D6AD55]/20" />

        <div className="relative mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="mb-6 text-sm font-bold uppercase tracking-[0.25em] text-[#D6AD55]">
              {content.eyebrow}
            </p>

            <h1 className="text-4xl font-black leading-tight sm:text-5xl lg:text-7xl">
              {content.title}
              <span className="block text-[#D6AD55]">
                {content.titleAccent}
              </span>
            </h1>

            <p className="mt-8 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
              {content.intro}
            </p>

            <a
              href="#department-list"
              className="mt-10 inline-flex items-center gap-3 rounded-md bg-[#D6AD55] px-7 py-4 text-sm font-extrabold text-[#10233F] transition hover:bg-white"
            >
              {content.explore}
              {isArabic ? (
                <ArrowLeft size={18} />
              ) : (
                <ArrowRight size={18} />
              )}
            </a>
          </div>
        </div>
      </section>

      <section className="px-5 py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
              {content.missionLabel}
            </p>
            <h2 className="text-3xl font-black leading-tight text-[#10233F] sm:text-4xl">
              {content.missionTitle}
            </h2>
          </div>

          <p className="text-base leading-8 text-slate-600">
            {content.missionText}
          </p>
        </div>
      </section>

      <section
        id="department-list"
        className="scroll-mt-24 bg-slate-50 px-5 py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
                CTGC
              </p>
              <h2 className="text-3xl font-black text-[#10233F] sm:text-4xl">
                {content.eyebrow}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-slate-500">
              {content.intro}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {content.departments.map((department, index) => {
              const Icon = departmentIcons[index];

              return (
                <article
                  key={department.name}
                  className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#D6AD55] hover:shadow-xl"
                >
                  <div className="mb-7 flex items-center justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#10233F] text-[#D6AD55] transition group-hover:bg-[#D6AD55] group-hover:text-[#10233F]">
                      <Icon size={26} strokeWidth={1.8} />
                    </div>
                    <span className="text-3xl font-black text-slate-100">
                      0{index + 1}
                    </span>
                  </div>

                  <h3 className="text-xl font-extrabold text-[#10233F]">
                    {department.name}
                  </h3>

                  <p className="mt-2 text-sm font-semibold text-[#B68D38]">
                    {department.subtitle}
                  </p>

                  <p className="mt-5 text-sm leading-7 text-slate-600">
                    {department.description}
                  </p>

                  <div className="my-6 h-px bg-slate-100" />

                  <h4 className="mb-4 text-xs font-extrabold uppercase tracking-wider text-[#10233F]">
                    {content.responsibilities}
                  </h4>

                  <ul className="space-y-3">
                    {department.tasks.map((task) => (
                      <li
                        key={task}
                        className="flex items-start gap-3 text-sm leading-6 text-slate-600"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D6AD55]" />
                        {task}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#10233F] px-5 py-20 text-white lg:py-24">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.2em] text-[#D6AD55]">
              CTGC
            </p>
            <h2 className="text-3xl font-black leading-tight sm:text-4xl">
              {content.joinTitle}
            </h2>
            <p className="mt-5 max-w-xl text-base leading-8 text-slate-300">
              {content.joinText}
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <Link
              href="/recruitment"
              className="inline-flex items-center gap-3 rounded-md bg-[#D6AD55] px-6 py-4 text-sm font-extrabold text-[#10233F] transition hover:bg-white"
            >
              {content.joinButton}
              <ArrowUpRight size={18} />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center rounded-md border border-white/30 px-6 py-4 text-sm font-bold text-white transition hover:border-[#D6AD55] hover:text-[#D6AD55]"
            >
              {content.contact}
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#0A192D] px-5 py-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-2">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/images/ctgc-logo.png.png"
                alt="CTGC"
                width={48}
                height={48}
                className="h-12 w-12 object-contain"
              />
              <span className="font-extrabold tracking-wide">CTGC</span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
              {content.footerText}
            </p>
          </div>

          <div>
            <h3 className="mb-5 text-sm font-extrabold text-[#D6AD55]">
              {content.links}
            </h3>
            <div className="flex flex-wrap gap-x-7 gap-y-4 text-sm text-slate-300">
              <Link href="/" className="transition hover:text-[#D6AD55]">
                {content.home}
              </Link>
              <Link href="/about" className="transition hover:text-[#D6AD55]">
                {content.about}
              </Link>
              <Link
                href="/departments"
                className="transition hover:text-[#D6AD55]"
              >
                {content.eyebrow}
              </Link>
              <Link
                href="/contact"
                className="transition hover:text-[#D6AD55]"
              >
                {content.contactLink}
              </Link>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 pt-6 text-xs text-slate-500">
          © 2026 {content.footer}. {content.rights}
        </div>
      </footer>
    </main>
  );
}
