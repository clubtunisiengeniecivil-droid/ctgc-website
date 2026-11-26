
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Target,
  Eye,
  Compass,
  Building2,
  Users,
  Lightbulb,
  GraduationCap,
  Handshake,
  BriefcaseBusiness,
  ArrowUpRight,
} from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const departments = {
  fr: [
    ["Événementiel", "Organiser des rencontres, visites et événements professionnels."],
    ["Ressources humaines", "Accompagner les membres et développer la vie associative."],
    ["Marketing & Communication", "Développer l'identité et la communication du CTGC."],
    ["Partenariats", "Construire des relations avec les acteurs du génie civil."],
    ["Projets & Innovation", "Développer des initiatives et projets innovants."],
    ["Technique & Formation", "Partager les connaissances et promouvoir la formation technique."],
  ],
  en: [
    ["Events", "Organize professional meetings, site visits and events."],
    ["Human Resources", "Support members and develop organizational life."],
    ["Marketing & Communication", "Develop CTGC's identity and communication."],
    ["Partnerships", "Build relationships with civil engineering stakeholders."],
    ["Projects & Innovation", "Develop initiatives and innovative projects."],
    ["Technical & Training", "Share knowledge and promote technical education."],
  ],
  ar: [
    ["الفعاليات", "تنظيم اللقاءات المهنية والزيارات الميدانية والفعاليات."],
    ["الموارد البشرية", "مرافقة الأعضاء وتطوير الحياة التنظيمية."],
    ["التسويق والاتصال", "تطوير هوية النادي والتواصل."],
    ["الشراكات", "بناء علاقات مع مختلف الفاعلين في الهندسة المدنية."],
    ["المشاريع والابتكار", "تطوير المبادرات والمشاريع المبتكرة."],
    ["التقني والتكوين", "تبادل المعارف وتعزيز التكوين التقني."],
  ],
};

const content = {
  fr: {
    back: "Retour à l'accueil",
    eyebrow: "À PROPOS DU CTGC",
    title: "Construire aujourd'hui les liens qui façonneront demain.",
    description:
      "Le Club Tunisien du Génie Civil est une organisation indépendante dédiée au développement, au partage des connaissances et à la mise en réseau de la communauté du génie civil en Tunisie.",
    intro: "Qui sommes-nous ?",
    introTitle: "Une communauté tournée vers l'avenir du génie civil.",
    introText:
      "Le CTGC a pour vocation de rassembler les personnes intéressées par le génie civil autour d'une dynamique de collaboration, d'apprentissage et d'innovation. Il constitue un espace d'échange entre étudiants, jeunes diplômés, professionnels et acteurs du secteur.",
    mission: "Notre mission",
    missionText:
      "Favoriser le partage des connaissances, encourager la collaboration et contribuer au développement des compétences dans le domaine du génie civil.",
    vision: "Notre vision",
    visionText:
      "Contribuer à une communauté du génie civil tunisienne connectée, compétente, innovante et ouverte sur les évolutions du secteur.",
    values: "Nos valeurs",
    valuesText: "Les principes qui orientent notre engagement.",
    value1: "Collaboration",
    value1Text: "Créer des liens et encourager le travail collectif.",
    value2: "Excellence",
    value2Text: "Valoriser la qualité, la rigueur et le professionnalisme.",
    value3: "Innovation",
    value3Text: "Encourager les nouvelles idées et les solutions techniques.",
    value4: "Transmission",
    value4Text: "Partager les connaissances et faciliter l'apprentissage.",
    objectives: "Nos objectifs",
    objectivesText: "Des axes d'action pour développer notre communauté.",
    objective1: "Formation et développement des compétences",
    objective2: "Rencontres professionnelles et visites de terrain",
    objective3: "Échanges et partage d'expériences",
    objective4: "Projets collaboratifs et innovation",
    objective5: "Relations avec les entreprises et institutions",
    organization: "Notre organisation",
    organizationTitle: "Six départements, une dynamique commune.",
    organizationText:
      "Le CTGC s'appuie sur des départements complémentaires pour structurer ses activités et développer ses initiatives.",
    community: "Notre communauté",
    communityTitle: "Un espace ouvert aux personnes passionnées par le génie civil.",
    communityText:
      "Étudiants, jeunes diplômés, techniciens, ingénieurs et professionnels peuvent contribuer à la dynamique du CTGC et participer à ses activités selon les modalités d'adhésion.",
    join: "Rejoindre le CTGC",
    joinText: "Participez à la construction d'une communauté engagée.",
    joinButton: "Découvrir le recrutement",
    contact: "Nous contacter",
    home: "Accueil",
    footer: "Organisation indépendante dédiée au développement de la communauté du génie civil en Tunisie.",
    rights: "Tous droits réservés.",
  },
  en: {
    back: "Back to homepage",
    eyebrow: "ABOUT CTGC",
    title: "Building the connections that will shape tomorrow.",
    description:
      "The Tunisian Civil Engineering Club is an independent organization dedicated to developing, sharing knowledge and connecting the civil engineering community in Tunisia.",
    intro: "Who we are",
    introTitle: "A community focused on the future of civil engineering.",
    introText:
      "CTGC aims to bring together people interested in civil engineering through collaboration, learning and innovation. It provides a space for exchange between students, graduates, professionals and industry stakeholders.",
    mission: "Our mission",
    missionText:
      "Promote knowledge sharing, encourage collaboration and contribute to skills development in civil engineering.",
    vision: "Our vision",
    visionText:
      "Contribute to a connected, skilled, innovative Tunisian civil engineering community that embraces developments in the industry.",
    values: "Our values",
    valuesText: "The principles that guide our commitment.",
    value1: "Collaboration",
    value1Text: "Build connections and encourage teamwork.",
    value2: "Excellence",
    value2Text: "Promote quality, rigor and professionalism.",
    value3: "Innovation",
    value3Text: "Encourage new ideas and technical solutions.",
    value4: "Knowledge sharing",
    value4Text: "Share expertise and support learning.",
    objectives: "Our objectives",
    objectivesText: "Key areas of action for developing our community.",
    objective1: "Training and skills development",
    objective2: "Professional meetings and site visits",
    objective3: "Exchange and sharing of experience",
    objective4: "Collaborative projects and innovation",
    objective5: "Relationships with companies and institutions",
    organization: "Our organization",
    organizationTitle: "Six departments, one shared purpose.",
    organizationText:
      "CTGC relies on complementary departments to structure its activities and develop its initiatives.",
    community: "Our community",
    communityTitle: "A space for people passionate about civil engineering.",
    communityText:
      "Students, graduates, technicians, engineers and professionals can contribute to CTGC and participate in its activities according to membership requirements.",
    join: "Join CTGC",
    joinText: "Take part in building an engaged community.",
    joinButton: "Explore recruitment",
    contact: "Contact us",
    home: "Home",
    footer: "An independent organization dedicated to developing the civil engineering community in Tunisia.",
    rights: "All rights reserved.",
  },
  ar: {
    back: "العودة إلى الرئيسية",
    eyebrow: "عن النادي التونسي للهندسة المدنية",
    title: "نبني اليوم الروابط التي تصنع مستقبل الغد.",
    description:
      "النادي التونسي للهندسة المدنية منظمة مستقلة تهدف إلى تطوير المعارف وتبادل الخبرات وربط أفراد مجتمع الهندسة المدنية في تونس.",
    intro: "من نحن؟",
    introTitle: "مجتمع يتطلع إلى مستقبل الهندسة المدنية.",
    introText:
      "يهدف النادي إلى جمع المهتمين بالهندسة المدنية ضمن بيئة تقوم على التعاون والتعلم والابتكار، ويوفر فضاء للتبادل بين الطلبة والخريجين والمهنيين ومختلف الفاعلين في القطاع.",
    mission: "رسالتنا",
    missionText:
      "تعزيز تبادل المعارف وتشجيع التعاون والمساهمة في تطوير المهارات في مجال الهندسة المدنية.",
    vision: "رؤيتنا",
    visionText:
      "المساهمة في بناء مجتمع تونسي للهندسة المدنية مترابط وكفء ومبتكر ومنفتح على تطورات القطاع.",
    values: "قيمنا",
    valuesText: "المبادئ التي توجه التزامنا.",
    value1: "التعاون",
    value1Text: "بناء العلاقات وتشجيع العمل الجماعي.",
    value2: "التميز",
    value2Text: "تعزيز الجودة والدقة والاحترافية.",
    value3: "الابتكار",
    value3Text: "تشجيع الأفكار الجديدة والحلول التقنية.",
    value4: "نقل المعرفة",
    value4Text: "تبادل الخبرات ودعم التعلم.",
    objectives: "أهدافنا",
    objectivesText: "مجالات العمل الأساسية لتطوير مجتمعنا.",
    objective1: "التكوين وتطوير المهارات",
    objective2: "اللقاءات المهنية والزيارات الميدانية",
    objective3: "تبادل الخبرات والتجارب",
    objective4: "المشاريع التعاونية والابتكار",
    objective5: "العلاقات مع الشركات والمؤسسات",
    organization: "تنظيمنا",
    organizationTitle: "ستة أقسام ضمن رؤية مشتركة.",
    organizationText:
      "يعتمد النادي على أقسام متكاملة لتنظيم أنشطته وتطوير مبادراته.",
    community: "مجتمعنا",
    communityTitle: "فضاء مفتوح لكل المهتمين بالهندسة المدنية.",
    communityText:
      "يمكن للطلبة والخريجين والتقنيين والمهندسين والمهنيين المساهمة في أنشطة النادي وفق شروط العضوية.",
    join: "انضم إلى النادي",
    joinText: "ساهم في بناء مجتمع فاعل ومتعاون.",
    joinButton: "اكتشف باب الانضمام",
    contact: "اتصل بنا",
    home: "الرئيسية",
    footer: "منظمة مستقلة تهدف إلى تطوير مجتمع الهندسة المدنية في تونس.",
    rights: "جميع الحقوق محفوظة.",
  },
};

const departmentIcons = [
  Users,
  Building2,
  Lightbulb,
  Handshake,
  BriefcaseBusiness,
  GraduationCap,
];

export default function AboutPage() {
  const { language } = useLanguage();
  const t = content[language];
  const isArabic = language === "ar";

  const values = [
    { title: t.value1, description: t.value1Text, icon: Users },
    { title: t.value2, description: t.value2Text, icon: Target },
    { title: t.value3, description: t.value3Text, icon: Lightbulb },
    { title: t.value4, description: t.value4Text, icon: GraduationCap },
  ];

  const objectives = [
    t.objective1,
    t.objective2,
    t.objective3,
    t.objective4,
    t.objective5,
  ];

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      lang={language}
      className="min-h-screen bg-[#F8F7F4] text-slate-900"
    >
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link href="/" aria-label="CTGC homepage">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC"
              width={150}
              height={85}
              className="h-14 w-auto object-contain"
              priority
            />
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/"
              className="hidden items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#B58A35] sm:inline-flex"
            >
              {isArabic ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
              {t.back}
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#102849] px-5 py-24 text-white lg:py-32">
        <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full border border-[#D6AD55]/20" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full border border-[#D6AD55]/20" />
        <div className="relative mx-auto max-w-5xl text-center">
          <p className="text-xs font-bold tracking-[0.25em] text-[#E8CB8A]">
            {t.eyebrow}
          </p>
          <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            {t.title}
          </h1>
          <p className="mx-auto mt-7 max-w-3xl text-base leading-8 text-slate-300 sm:text-lg">
            {t.description}
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-2 lg:items-center lg:px-8">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-[#A77D2E]">
            {t.intro}
          </p>
          <h2 className="mt-4 text-3xl font-bold leading-tight text-[#102849] sm:text-4xl">
            {t.introTitle}
          </h2>
          <p className="mt-6 text-base leading-8 text-slate-600">
            {t.introText}
          </p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-[#102849] p-8 text-white sm:p-12">
          <div className="absolute -bottom-16 -right-12 h-64 w-64 rounded-full border border-[#D6AD55]/30" />
          <div className="relative">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC emblem"
              width={230}
              height={150}
              className="mx-auto h-36 w-auto object-contain brightness-0 invert"
            />
            <p className="mt-8 text-center text-sm font-semibold tracking-[0.2em] text-[#E8CB8A]">
              CLUB TUNISIEN DU GÉNIE CIVIL
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-20">
        <div className="mx-auto grid max-w-7xl gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-8 sm:p-10">
            <div className="flex size-14 items-center justify-center rounded-xl bg-[#F8F3E8] text-[#A77D2E]">
              <Target size={28} />
            </div>
            <h2 className="mt-6 text-2xl font-bold text-[#102849]">{t.mission}</h2>
            <p className="mt-4 leading-8 text-slate-600">{t.missionText}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-8 sm:p-10">
            <div className="flex size-14 items-center justify-center rounded-xl bg-[#F8F3E8] text-[#A77D2E]">
              <Eye size={28} />
            </div>
            <h2 className="mt-6 text-2xl font-bold text-[#102849]">{t.vision}</h2>
            <p className="mt-4 leading-8 text-slate-600">{t.visionText}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-[#A77D2E]">{t.values}</p>
          <h2 className="mt-4 text-3xl font-bold text-[#102849]">{t.valuesText}</h2>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((value) => {
            const Icon = value.icon;
            return (
              <div key={value.title} className="rounded-2xl border border-slate-200 bg-white p-7">
                <Icon size={28} className="text-[#A77D2E]" />
                <h3 className="mt-5 text-lg font-bold text-[#102849]">{value.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-500">{value.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-[#102849] px-5 py-20 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#E8CB8A]">{t.objectives}</p>
            <h2 className="mt-4 text-3xl font-bold">{t.objectivesText}</h2>
          </div>
          <div className="space-y-4">
            {objectives.map((objective, index) => (
              <div key={objective} className="flex items-center gap-4 border-b border-white/15 pb-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#D6AD55] text-sm font-bold text-[#102849]">
                  {index + 1}
                </span>
                <p className="font-medium text-slate-200">{objective}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-bold tracking-[0.2em] text-[#A77D2E]">{t.organization}</p>
          <h2 className="mt-4 text-3xl font-bold text-[#102849]">{t.organizationTitle}</h2>
          <p className="mt-4 leading-8 text-slate-600">{t.organizationText}</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {departments[language].map(([name, description], index) => {
            const Icon = departmentIcons[index];
            return (
              <div key={name} className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg">
                <Icon size={27} className="text-[#A77D2E]" />
                <h3 className="mt-5 text-lg font-bold text-[#102849]">{name}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-500">{description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white px-5 py-20">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#A77D2E]">{t.community}</p>
            <h2 className="mt-4 text-3xl font-bold text-[#102849]">{t.communityTitle}</h2>
            <p className="mt-5 leading-8 text-slate-600">{t.communityText}</p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F4] p-8 sm:p-10">
            <Compass size={35} className="text-[#A77D2E]" />
            <h3 className="mt-5 text-2xl font-bold text-[#102849]">{t.join}</h3>
            <p className="mt-3 leading-7 text-slate-600">{t.joinText}</p>
            <Link href="/recruitment" className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#102849] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#193b64]">
              {t.joinButton}
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-[#D6AD55] px-5 py-14">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 text-center sm:flex-row sm:text-start">
          <div>
            <h2 className="text-2xl font-bold text-[#102849]">{t.join}</h2>
            <p className="mt-2 text-sm text-[#102849]/80">{t.joinText}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/recruitment" className="rounded-lg bg-[#102849] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#193b64]">
              {t.joinButton}
            </Link>
            <Link href="/contact" className="rounded-lg border border-[#102849]/30 px-5 py-3 text-sm font-bold text-[#102849] transition hover:bg-white/30">
              {t.contact}
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#0B1C32] px-5 py-9 text-center text-sm text-slate-400">
        <Link href="/" className="inline-block">
          <Image src="/images/ctgc-logo.png.png" alt="CTGC" width={120} height={65} className="mx-auto h-12 w-auto object-contain brightness-0 invert" />
        </Link>
        <p className="mx-auto mt-4 max-w-2xl leading-7">{t.footer}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-6 text-xs">
          <Link href="/" className="transition hover:text-[#D6AD55]">{t.home}</Link>
          <Link href="/contact" className="transition hover:text-[#D6AD55]">{t.contact}</Link>
          <Link href="/recruitment" className="transition hover:text-[#D6AD55]">{t.join}</Link>
        </div>
        <p className="mt-6 text-xs text-[#D6AD55]">© 2026 CTGC. {t.rights}</p>
      </footer>
    </main>
  );
}
