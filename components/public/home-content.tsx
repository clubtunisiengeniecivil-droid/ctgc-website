
"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Lightbulb,
  Network,
  Target,
  Users,
  BriefcaseBusiness,
  Globe2,
} from "lucide-react";

import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { MobileNavigation } from "@/components/public/mobile-navigation";

export function HomeContent({ authButton }: { authButton: ReactNode }) {
  const { language } = useLanguage();

  const content = {
    en: {
      nav: ["About", "Departments", "Activities", "Join CTGC"],
      involved: "Get involved",
      independent: "AN INDEPENDENT CIVIL ENGINEERING COMMUNITY",
      hero1: "Engineering",
      hero2: "the future.",
      hero3: "Together.",
      intro: "Connecting civil engineering students, professionals and innovators through knowledge, collaboration and meaningful initiatives.",
      discover: "Discover CTGC",
      member: "Become a member",
      independentNote: "Independent organization · Engineering community",
      brand: "KNOWLEDGE · INNOVATION · IMPACT",
      brandTitle: "Building connections. Shaping tomorrow.",
      community: "One community",
      possibilities: "Many possibilities",
      vision: "A shared vision",
      visionText: "Advancing civil engineering",
      connected: "A connected community",
      connectedText: "People and expertise",
      innovation: "A culture of innovation",
      innovationText: "Ideas into action",
      who: "WHO WE ARE",
      aboutTitle: "More than a community. A platform for progress.",
      about1: "The Club Tunisien du Génie Civil (CTGC) is an independent organization dedicated to bringing together people who share an interest in civil engineering and its future.",
      about2: "Through technical learning, professional exchange, partnerships and collaborative projects, we aim to create opportunities for development and contribute to a stronger engineering community.",
      explore: "Explore our organization",
      organization: "OUR ORGANIZATION",
      departmentsTitle: "Six departments. One direction.",
      departmentsIntro: "Each department contributes its expertise to the development and success of the CTGC community.",
      departmentLabel: "CTGC DEPARTMENT",
      what: "WHAT WE DO",
      activitiesTitle: "Creating opportunities through action.",
      joinLabel: "BE PART OF THE COMMUNITY",
      joinTitle: "Your next opportunity starts with a connection.",
      joinText: "Interested in civil engineering, innovation and professional development? Discover the CTGC community and take part in what comes next.",
      recruitment: "Explore recruitment",
      footerText: "Club Tunisien du Génie Civil. An independent organization connecting people, knowledge and opportunities in civil engineering.",
      exploreFooter: "Explore",
      connect: "Connect",
      aboutFooter: "About CTGC",
      recruitmentFooter: "Recruitment",
      contact: "Contact us",
      login: "Member login",
      copyright: "All rights reserved.",
      slogan: "Engineering the future. Together.",
      departments: [
        ["Human Resources", "Building a strong community through talent development and team management."],
        ["Marketing & Communication", "Developing the CTGC identity and connecting our community with the world."],
        ["Partnerships", "Creating meaningful collaborations with companies and institutions."],
        ["Projects & Innovation", "Turning engineering ideas into practical projects and innovative solutions."],
        ["Events", "Organizing professional events, conferences and community experiences."],
        ["Technical & Training", "Sharing technical knowledge and developing engineering skills."],
      ],
      activities: [
        ["Engineering projects", "Discover initiatives focused on civil engineering, construction and innovation.", "PROJECTS"],
        ["Professional events", "Meet engineers, exchange ideas and participate in technical events.", "EVENTS"],
        ["Training & development", "Develop your technical and professional skills through shared learning.", "LEARNING"],
      ],
    },
    fr: {
      nav: ["À propos", "Départements", "Activités", "Rejoindre le CTGC"],
      involved: "Nous rejoindre",
      independent: "UNE COMMUNAUTÉ INDÉPENDANTE DU GÉNIE CIVIL",
      hero1: "Construisons",
      hero2: "l'avenir.",
      hero3: "Ensemble.",
      intro: "Rassembler les étudiants, les professionnels et les innovateurs du génie civil autour du savoir, de la collaboration et de projets porteurs de sens.",
      discover: "Découvrir le CTGC",
      member: "Devenir membre",
      independentNote: "Organisation indépendante · Communauté du génie civil",
      brand: "SAVOIR · INNOVATION · IMPACT",
      brandTitle: "Créer des liens. Construire demain.",
      community: "Une communauté",
      possibilities: "De nombreuses possibilités",
      vision: "Une vision commune",
      visionText: "Faire progresser le génie civil",
      connected: "Une communauté connectée",
      connectedText: "Des personnes et des compétences",
      innovation: "Une culture d'innovation",
      innovationText: "Des idées à l'action",
      who: "QUI SOMMES-NOUS",
      aboutTitle: "Plus qu'une communauté. Une plateforme de progrès.",
      about1: "Le Club Tunisien du Génie Civil (CTGC) est une organisation indépendante qui rassemble les personnes intéressées par le génie civil et son avenir.",
      about2: "À travers la formation technique, les échanges professionnels, les partenariats et les projets collaboratifs, nous souhaitons créer des opportunités de développement et contribuer à une communauté d'ingénierie plus forte.",
      explore: "Découvrir notre organisation",
      organization: "NOTRE ORGANISATION",
      departmentsTitle: "Six départements. Une seule ambition.",
      departmentsIntro: "Chaque département met son expertise au service du développement et de la réussite de la communauté CTGC.",
      departmentLabel: "DÉPARTEMENT CTGC",
      what: "NOS ACTIVITÉS",
      activitiesTitle: "Créer des opportunités par l'action.",
      joinLabel: "FAITES PARTIE DE LA COMMUNAUTÉ",
      joinTitle: "Votre prochaine opportunité commence par une rencontre.",
      joinText: "Vous vous intéressez au génie civil, à l'innovation et au développement professionnel ? Découvrez la communauté CTGC et participez à ses prochaines initiatives.",
      recruitment: "Découvrir le recrutement",
      footerText: "Club Tunisien du Génie Civil. Une organisation indépendante qui relie les personnes, les connaissances et les opportunités dans le domaine du génie civil.",
      exploreFooter: "Explorer",
      connect: "Contact",
      aboutFooter: "À propos du CTGC",
      recruitmentFooter: "Recrutement",
      contact: "Nous contacter",
      login: "Espace membre",
      copyright: "Tous droits réservés.",
      slogan: "Construisons l'avenir. Ensemble.",
      departments: [
        ["Ressources humaines", "Développer une communauté solide grâce à la gestion des talents et des équipes."],
        ["Marketing & Communication", "Développer l'identité du CTGC et connecter notre communauté au monde."],
        ["Partenariats", "Créer des collaborations constructives avec les entreprises et les institutions."],
        ["Projets & Innovation", "Transformer les idées d'ingénierie en projets concrets et solutions innovantes."],
        ["Événementiel", "Organiser des événements professionnels, des conférences et des rencontres."],
        ["Technique & Formation", "Partager les connaissances techniques et développer les compétences en ingénierie."],
      ],
      activities: [
        ["Projets d'ingénierie", "Découvrez des initiatives autour du génie civil, de la construction et de l'innovation.", "PROJETS"],
        ["Événements professionnels", "Rencontrez des ingénieurs, échangez des idées et participez à des événements techniques.", "ÉVÉNEMENTS"],
        ["Formation & développement", "Développez vos compétences techniques et professionnelles grâce à l'apprentissage partagé.", "FORMATION"],
      ],
    },
    ar: {
      nav: ["من نحن", "الأقسام", "الأنشطة", "انضم إلى النادي"],
      involved: "شارك معنا",
      independent: "مجتمع مستقل للهندسة المدنية",
      hero1: "نصنع",
      hero2: "المستقبل.",
      hero3: "معًا.",
      intro: "نجمع طلبة الهندسة المدنية والمهنيين والمبتكرين من خلال المعرفة والتعاون والمبادرات الهادفة.",
      discover: "اكتشف النادي",
      member: "كن عضوًا",
      independentNote: "منظمة مستقلة · مجتمع الهندسة المدنية",
      brand: "المعرفة · الابتكار · التأثير",
      brandTitle: "نبني الروابط ونصنع الغد.",
      community: "مجتمع واحد",
      possibilities: "إمكانات عديدة",
      vision: "رؤية مشتركة",
      visionText: "تطوير الهندسة المدنية",
      connected: "مجتمع مترابط",
      connectedText: "أفراد وخبرات",
      innovation: "ثقافة الابتكار",
      innovationText: "من الأفكار إلى الإنجاز",
      who: "من نحن",
      aboutTitle: "أكثر من مجرد مجتمع. منصة للتقدم.",
      about1: "النادي التونسي للهندسة المدنية (CTGC) منظمة مستقلة تهدف إلى جمع كل المهتمين بالهندسة المدنية ومستقبلها.",
      about2: "من خلال التكوين التقني والتبادل المهني والشراكات والمشاريع التعاونية، نسعى إلى خلق فرص للتطور والمساهمة في بناء مجتمع هندسي أقوى.",
      explore: "اكتشف هيكلنا التنظيمي",
      organization: "هيكلنا التنظيمي",
      departmentsTitle: "ستة أقسام. هدف واحد.",
      departmentsIntro: "يساهم كل قسم بخبراته في تطوير مجتمع النادي وتحقيق أهدافه.",
      departmentLabel: "قسم من أقسام النادي",
      what: "ماذا نقدم",
      activitiesTitle: "نصنع الفرص من خلال العمل.",
      joinLabel: "كن جزءًا من المجتمع",
      joinTitle: "فرصتك القادمة تبدأ بالتواصل.",
      joinText: "هل تهتم بالهندسة المدنية والابتكار والتطور المهني؟ اكتشف مجتمع النادي التونسي للهندسة المدنية وشارك في مبادراته القادمة.",
      recruitment: "اكتشف باب الانضمام",
      footerText: "النادي التونسي للهندسة المدنية. منظمة مستقلة تربط بين الأفراد والمعرفة والفرص في مجال الهندسة المدنية.",
      exploreFooter: "استكشف",
      connect: "تواصل معنا",
      aboutFooter: "عن النادي",
      recruitmentFooter: "الانضمام",
      contact: "اتصل بنا",
      login: "فضاء الأعضاء",
      copyright: "جميع الحقوق محفوظة.",
      slogan: "نصنع المستقبل. معًا.",
      departments: [
        ["الموارد البشرية", "بناء مجتمع قوي من خلال تطوير المواهب وإدارة الفرق."],
        ["التسويق والاتصال", "تطوير هوية النادي وربط مجتمعنا بالعالم."],
        ["الشراكات", "إنشاء تعاون مثمر مع الشركات والمؤسسات."],
        ["المشاريع والابتكار", "تحويل الأفكار الهندسية إلى مشاريع عملية وحلول مبتكرة."],
        ["الفعاليات", "تنظيم الفعاليات المهنية والمؤتمرات واللقاءات المجتمعية."],
        ["التقنية والتكوين", "تبادل المعرفة التقنية وتطوير المهارات الهندسية."],
      ],
      activities: [
        ["المشاريع الهندسية", "اكتشف المبادرات المتعلقة بالهندسة المدنية والبناء والابتكار.", "المشاريع"],
        ["الفعاليات المهنية", "التقِ بالمهندسين وتبادل الأفكار وشارك في الفعاليات التقنية.", "الفعاليات"],
        ["التكوين والتطوير", "طوّر مهاراتك التقنية والمهنية من خلال التعلم المشترك.", "التكوين"],
      ],
    },
  }[language];

  const departmentIcons = [
    Users,
    Globe2,
    BriefcaseBusiness,
    Lightbulb,
    CalendarDays,
    GraduationCap,
  ];

  const activityIcons = [Building2, CalendarDays, GraduationCap];

  return (
    <main
      dir={language === "ar" ? "rtl" : "ltr"}
      lang={language}
      className="min-h-screen overflow-hidden bg-white text-slate-900"
    >
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC — Club Tunisien du Génie Civil"
              width={180}
              height={100}
              priority
              className="h-[62px] w-auto object-contain"
            />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 lg:flex">
            {["#about", "#departments", "#activities", "#join"].map((href, i) => (
              <Link key={href} href={href} className="transition hover:text-[#D6AD55]">
                {content.nav[i]}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden xl:block">
              <LanguageSwitcher />
            </div>
            <div className="hidden sm:block">{authButton}</div>
            <Link
              href="#join"
              className="hidden items-center rounded-lg bg-[#102849] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#193b64] sm:inline-flex"
            >
              {content.involved}
              <ArrowRight className="ms-2" size={16} />
            </Link>
          </div>
        </div>
        <MobileNavigation />
      </header>

      <section className="relative isolate overflow-hidden bg-[#102849]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_25%,rgba(214,173,85,0.20),transparent_45%)]" />
        <div className="absolute -right-32 top-10 -z-10 h-96 w-96 rounded-full border border-[#D6AD55]/20" />
        <div className="absolute -right-20 top-20 -z-10 h-72 w-72 rounded-full border border-white/10" />

        <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 py-24 lg:grid-cols-2 lg:px-8 lg:py-32">
          <div>
            <div className="mb-8 inline-flex items-center gap-3 rounded-full border border-[#D6AD55]/30 bg-[#D6AD55]/10 px-4 py-2 text-xs font-bold tracking-wider text-[#E8CB8A]">
              <span className="h-2 w-2 rounded-full bg-[#D6AD55]" />
              {content.independent}
            </div>

            <h1 className="max-w-2xl text-5xl font-bold leading-[1.12] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {content.hero1}
              <span className="block text-[#D6AD55]">{content.hero2}</span>
              {content.hero3}
            </h1>

            <p className="mt-8 max-w-xl text-lg leading-8 text-slate-300">
              {content.intro}
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="#about" className="inline-flex items-center rounded-lg bg-[#D6AD55] px-6 py-4 text-sm font-bold text-[#102849] transition hover:bg-[#E8CB8A]">
                {content.discover}
                <ArrowRight className="ms-3" size={17} />
              </Link>
              <Link href="/recruitment" className="inline-flex items-center rounded-lg border border-white/30 px-6 py-4 text-sm font-semibold text-white transition hover:border-[#D6AD55] hover:bg-white/10">
                {content.member}
              </Link>
            </div>

            <div className="mt-14 flex items-center gap-3 text-sm text-slate-400">
              <CheckCircle2 size={17} className="text-[#D6AD55]" />
              {content.independentNote}
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="relative flex aspect-[5/4] items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#254b73] via-[#19395d] to-[#0c1c32] p-10 shadow-2xl">
              <div className="absolute inset-0 opacity-20">
                <div className="absolute left-1/2 top-0 h-full w-px bg-white/30" />
                <div className="absolute left-0 top-1/2 h-px w-full bg-white/30" />
                <div className="absolute inset-8 border border-white/20" />
              </div>
              <div className="relative flex flex-col items-center text-center">
                <div className="rounded-3xl border border-[#D6AD55]/30 bg-white p-5 shadow-2xl">
                  <Image src="/images/ctgc-logo.png.png" alt="CTGC official emblem" width={300} height={220} className="h-48 w-auto object-contain" />
                </div>
                <p className="mt-8 text-xs font-bold tracking-[0.3em] text-[#E8CB8A]">{content.brand}</p>
                <h2 className="mt-4 text-3xl font-bold text-white">{content.brandTitle}</h2>
              </div>
            </div>
            <div className="absolute -bottom-6 -left-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-[#102849] p-3 text-[#D6AD55]"><Network size={25} /></div>
                <div>
                  <p className="font-bold text-slate-900">{content.community}</p>
                  <p className="text-xs text-slate-500">{content.possibilities}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-[#F8F7F4]">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-3 lg:px-8">
          {[
            [Target, content.vision, content.visionText],
            [Users, content.connected, content.connectedText],
            [Lightbulb, content.innovation, content.innovationText],
          ].map(([Icon, title, subtitle], index) => {
            const ItemIcon = Icon as typeof Target;
            return (
              <div key={index} className="flex items-center gap-4">
                <ItemIcon className="text-[#B58A35]" size={27} />
                <div>
                  <p className="font-bold text-[#102849]">{title as string}</p>
                  <p className="text-sm text-slate-500">{subtitle as string}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section id="about" className="scroll-mt-24 py-24 lg:py-32">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">{content.who}</p>
            <h2 className="mt-5 max-w-xl text-4xl font-bold leading-tight tracking-tight text-[#102849] sm:text-5xl">{content.aboutTitle}</h2>
            <div className="mt-7 h-1 w-20 rounded-full bg-[#D6AD55]" />
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-lg leading-8 text-slate-600">{content.about1}</p>
            <p className="mt-5 leading-8 text-slate-600">{content.about2}</p>
            <Link href="#departments" className="mt-8 inline-flex items-center font-bold text-[#102849] transition hover:text-[#B58A35]">
              {content.explore}
              <ArrowUpRight className="ms-2" size={18} />
            </Link>
          </div>
        </div>
      </section>

      <section id="departments" className="scroll-mt-24 bg-[#F8F7F4] py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">{content.organization}</p>
              <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#102849] sm:text-5xl">{content.departmentsTitle}</h2>
              <div className="mt-6 h-1 w-20 rounded-full bg-[#D6AD55]" />
            </div>
            <p className="max-w-md leading-7 text-slate-500">{content.departmentsIntro}</p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {content.departments.map(([title, description], index) => {
              const Icon = departmentIcons[index];
              return (
                <article key={index} className="group rounded-xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-[#D6AD55]/60 hover:shadow-xl">
                  <div className="flex items-center justify-between">
                    <div className="rounded-lg bg-[#F8F3E8] p-3 text-[#A77D2E] transition group-hover:bg-[#102849] group-hover:text-[#D6AD55]"><Icon size={25} /></div>
                    <span className="text-sm font-bold text-slate-300">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="mt-8 text-xl font-bold text-[#102849]">{title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-500">{description}</p>
                  <div className="mt-7 h-px w-full bg-slate-100" />
                  <span className="mt-5 inline-flex items-center text-xs font-bold tracking-wider text-[#A77D2E]">
                    {content.departmentLabel}
                    <ArrowUpRight className="ms-2" size={15} />
                  </span>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="activities" className="scroll-mt-24 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">{content.what}</p>
            <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#102849] sm:text-5xl">{content.activitiesTitle}</h2>
            <div className="mt-6 h-1 w-20 rounded-full bg-[#D6AD55]" />
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {content.activities.map(([title, description, tag], index) => {
              const Icon = activityIcons[index];
              return (
                <article key={index} className="rounded-xl border border-slate-200 bg-white p-8 transition hover:-translate-y-1 hover:border-[#D6AD55]/60 hover:shadow-lg">
                  <div className="flex items-center justify-between">
                    <Icon size={32} className="text-[#B58A35]" />
                    <span className="text-[10px] font-bold tracking-[0.2em] text-slate-400">{tag}</span>
                  </div>
                  <h3 className="mt-8 text-xl font-bold text-[#102849]">{title}</h3>
                  <p className="mt-4 text-sm leading-7 text-slate-500">{description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="join" className="scroll-mt-24 px-5 pb-24 lg:px-8 lg:pb-32">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-[#102849] px-8 py-16 text-center sm:px-16 lg:py-24">
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full border border-[#D6AD55]/20" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full border border-[#D6AD55]/20" />
          <div className="relative">
            <p className="text-xs font-bold tracking-[0.25em] text-[#E8CB8A]">{content.joinLabel}</p>
            <h2 className="mx-auto mt-6 max-w-3xl text-4xl font-bold leading-tight text-white sm:text-5xl">{content.joinTitle}</h2>
            <p className="mx-auto mt-6 max-w-2xl leading-7 text-slate-300">{content.joinText}</p>
            <Link href="/recruitment" className="mt-10 inline-flex items-center rounded-lg bg-[#D6AD55] px-7 py-4 text-sm font-bold text-[#102849] transition hover:bg-[#E8CB8A]">
              {content.recruitment}
              <ArrowRight className="ms-3" size={18} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#0B1C32] text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex rounded-xl bg-white p-3">
              <Image src="/images/ctgc-logo.png.png" alt="CTGC official logo" width={170} height={100} className="h-16 w-auto object-contain" />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">{content.footerText}</p>
          </div>
          <div>
            <h3 className="font-bold text-[#E8CB8A]">{content.exploreFooter}</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <Link href="#about" className="hover:text-[#D6AD55]">{content.aboutFooter}</Link>
              <Link href="#departments" className="hover:text-[#D6AD55]">{content.nav[1]}</Link>
              <Link href="#activities" className="hover:text-[#D6AD55]">{content.nav[2]}</Link>
              <Link href="/recruitment" className="hover:text-[#D6AD55]">{content.recruitmentFooter}</Link>
            </div>
          </div>
          <div>
            <h3 className="font-bold text-[#E8CB8A]">{content.connect}</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <Link href="/contact" className="hover:text-[#D6AD55]">{content.contact}</Link>
              <Link href="/auth/login" className="hover:text-[#D6AD55]">{content.login}</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row lg:px-8">
            <p>© 2026 CTGC. {content.copyright}</p>
            <p className="text-[#D6AD55]">{content.slogan}</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
