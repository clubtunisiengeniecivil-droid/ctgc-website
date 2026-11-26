
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Handshake,
  Lightbulb,
  Network,
  Users,
} from "lucide-react";

import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const translations = {
  fr: {
    nav: "Accueil",
    eyebrow: "Rejoignez notre communauté",
    title: "Construisons ensemble l'avenir du génie civil.",
    description:
      "Rejoignez le Club Tunisien du Génie Civil et participez à une communauté qui encourage le partage des connaissances, l'innovation et le développement professionnel.",
    apply: "Devenir membre",
    discover: "Découvrir les avantages",
    membership: "Adhésion CTGC",
    membershipTitle: "Une adhésion, de nombreuses opportunités.",
    membershipDescription:
      "L'adhésion au CTGC permet de rejoindre une communauté engagée dans le domaine du génie civil et de contribuer à ses activités et projets.",
    priceLabel: "Cotisation annuelle",
    price: "30 DT",
    durationLabel: "Durée de l'adhésion",
    duration: "12 mois",
    numberLabel: "Identifiant membre",
    number: "CTGC-YYYY-#####",
    benefitsEyebrow: "Pourquoi nous rejoindre ?",
    benefitsTitle: "Développez votre potentiel.",
    benefitsDescription:
      "Le CTGC encourage ses membres à apprendre, collaborer et prendre part à des initiatives autour du génie civil.",
    benefits: [
      {
        title: "Réseau professionnel",
        description:
          "Échangez avec des étudiants, ingénieurs, techniciens et professionnels du secteur.",
      },
      {
        title: "Formation et apprentissage",
        description:
          "Participez aux opportunités de formation, ateliers et activités techniques proposées par le club.",
      },
      {
        title: "Projets et innovation",
        description:
          "Contribuez à des initiatives collectives et développez vos idées autour du génie civil.",
      },
      {
        title: "Événements et visites",
        description:
          "Prenez part aux événements, rencontres et visites techniques organisés par le CTGC.",
      },
      {
        title: "Développement personnel",
        description:
          "Développez vos compétences en communication, organisation, collaboration et leadership.",
      },
      {
        title: "Vie associative",
        description:
          "Participez à la construction d'une organisation indépendante dédiée au génie civil en Tunisie.",
      },
    ],
    departmentsEyebrow: "Impliquez-vous",
    departmentsTitle: "Trouvez votre domaine d'engagement.",
    departmentsDescription:
      "Les membres peuvent manifester leur intérêt pour les différents départements du CTGC selon leurs compétences et leurs aspirations.",
    departments: [
      "Événementiel",
      "Ressources humaines",
      "Marketing & Communication",
      "Partenariats",
      "Projets & Innovation",
      "Technique & Formation",
    ],
    processEyebrow: "Comment adhérer ?",
    processTitle: "Un processus simple en trois étapes.",
    steps: [
      {
        title: "Soumettez votre candidature",
        description:
          "Remplissez le formulaire de candidature en ligne et fournissez les informations demandées.",
      },
      {
        title: "Étude de votre candidature",
        description:
          "L'équipe du CTGC examine votre candidature et vous communique les prochaines étapes.",
      },
      {
        title: "Finalisez votre adhésion",
        description:
          "Après validation, suivez les instructions communiquées pour finaliser votre adhésion.",
      },
    ],
    noteTitle: "À propos de la cotisation",
    noteDescription:
      "La cotisation annuelle est fixée à 30 DT pour une durée d'adhésion de 12 mois. Les modalités de paiement sont communiquées lors du processus d'adhésion.",
    ctaEyebrow: "Votre prochaine étape commence ici",
    ctaTitle: "Faites partie de la communauté CTGC.",
    ctaDescription:
      "Partagez vos idées, développez vos compétences et contribuez à faire évoluer le génie civil en Tunisie.",
    cta: "Accéder au formulaire de candidature",
    contact: "Une question ? Contactez-nous",
    footer: "Club Tunisien du Génie Civil",
    footerText: "Une communauté indépendante au service du génie civil.",
    rights: "Tous droits réservés.",
    departmentsLink: "Départements",
    aboutLink: "À propos",
    eventsLink: "Événements",
  },
  en: {
    nav: "Home",
    eyebrow: "Join our community",
    title: "Let's build the future of civil engineering together.",
    description:
      "Join the Tunisian Civil Engineering Club and become part of a community that encourages knowledge sharing, innovation and professional development.",
    apply: "Become a member",
    discover: "Discover the benefits",
    membership: "CTGC Membership",
    membershipTitle: "One membership, many opportunities.",
    membershipDescription:
      "CTGC membership gives you the opportunity to join a community committed to civil engineering and contribute to its activities and projects.",
    priceLabel: "Annual membership fee",
    price: "30 TND",
    durationLabel: "Membership duration",
    duration: "12 months",
    numberLabel: "Membership number",
    number: "CTGC-YYYY-#####",
    benefitsEyebrow: "Why join us?",
    benefitsTitle: "Develop your potential.",
    benefitsDescription:
      "CTGC encourages its members to learn, collaborate and take part in initiatives related to civil engineering.",
    benefits: [
      {
        title: "Professional networking",
        description:
          "Connect with students, engineers, technicians and professionals in the sector.",
      },
      {
        title: "Training and learning",
        description:
          "Take part in training opportunities, workshops and technical activities offered by the club.",
      },
      {
        title: "Projects and innovation",
        description:
          "Contribute to collaborative initiatives and develop your ideas in civil engineering.",
      },
      {
        title: "Events and technical visits",
        description:
          "Participate in events, networking sessions and technical visits organized by CTGC.",
      },
      {
        title: "Personal development",
        description:
          "Strengthen your communication, organization, collaboration and leadership skills.",
      },
      {
        title: "Community involvement",
        description:
          "Help build an independent organization dedicated to civil engineering in Tunisia.",
      },
    ],
    departmentsEyebrow: "Get involved",
    departmentsTitle: "Find your area of contribution.",
    departmentsDescription:
      "Members can express interest in CTGC's different departments according to their skills and aspirations.",
    departments: [
      "Events",
      "Human Resources",
      "Marketing & Communication",
      "Partnerships",
      "Projects & Innovation",
      "Technical & Training",
    ],
    processEyebrow: "How to join",
    processTitle: "Three simple steps.",
    steps: [
      {
        title: "Submit your application",
        description:
          "Complete the online application form and provide the requested information.",
      },
      {
        title: "Application review",
        description:
          "The CTGC team reviews your application and communicates the next steps.",
      },
      {
        title: "Complete your membership",
        description:
          "Once approved, follow the instructions provided to finalize your membership.",
      },
    ],
    noteTitle: "About the membership fee",
    noteDescription:
      "The annual membership fee is 30 TND for a 12-month membership period. Payment arrangements are communicated during the membership process.",
    ctaEyebrow: "Your next step starts here",
    ctaTitle: "Become part of the CTGC community.",
    ctaDescription:
      "Share your ideas, develop your skills and contribute to the future of civil engineering in Tunisia.",
    cta: "Go to the application form",
    contact: "Have a question? Contact us",
    footer: "Tunisian Civil Engineering Club",
    footerText: "An independent community supporting civil engineering.",
    rights: "All rights reserved.",
    departmentsLink: "Departments",
    aboutLink: "About",
    eventsLink: "Events",
  },
  ar: {
    nav: "الرئيسية",
    eyebrow: "انضم إلى مجتمعنا",
    title: "لنبنِ معاً مستقبل الهندسة المدنية.",
    description:
      "انضم إلى النادي التونسي للهندسة المدنية وكن جزءاً من مجتمع يشجع على تبادل المعرفة والابتكار والتطور المهني.",
    apply: "كن عضواً",
    discover: "اكتشف المزايا",
    membership: "العضوية في CTGC",
    membershipTitle: "عضوية واحدة وفرص متعددة.",
    membershipDescription:
      "تتيح لك العضوية في النادي الانضمام إلى مجتمع مهتم بمجال الهندسة المدنية والمساهمة في أنشطته ومشاريعه.",
    priceLabel: "الاشتراك السنوي",
    price: "30 دينار",
    durationLabel: "مدة العضوية",
    duration: "12 شهراً",
    numberLabel: "رقم العضوية",
    number: "CTGC-YYYY-#####",
    benefitsEyebrow: "لماذا تنضم إلينا؟",
    benefitsTitle: "طوّر إمكانياتك.",
    benefitsDescription:
      "يشجع النادي أعضاءه على التعلم والتعاون والمشاركة في المبادرات المتعلقة بالهندسة المدنية.",
    benefits: [
      {
        title: "العلاقات المهنية",
        description:
          "تواصل مع الطلبة والمهندسين والتقنيين والمهنيين في القطاع.",
      },
      {
        title: "التكوين والتعلم",
        description:
          "شارك في فرص التكوين وورشات العمل والأنشطة التقنية التي ينظمها النادي.",
      },
      {
        title: "المشاريع والابتكار",
        description:
          "ساهم في المبادرات الجماعية وطوّر أفكارك في مجال الهندسة المدنية.",
      },
      {
        title: "الفعاليات والزيارات التقنية",
        description:
          "شارك في الفعاليات واللقاءات والزيارات التقنية التي ينظمها النادي.",
      },
      {
        title: "التطوير الشخصي",
        description:
          "طوّر مهارات التواصل والتنظيم والعمل الجماعي والقيادة.",
      },
      {
        title: "المشاركة المجتمعية",
        description:
          "ساهم في بناء منظمة مستقلة مخصصة للهندسة المدنية في تونس.",
      },
    ],
    departmentsEyebrow: "شارك معنا",
    departmentsTitle: "اختر مجال مساهمتك.",
    departmentsDescription:
      "يمكن للأعضاء إبداء اهتمامهم بمختلف أقسام النادي وفقاً لمهاراتهم وطموحاتهم.",
    departments: [
      "تنظيم الفعاليات",
      "الموارد البشرية",
      "التسويق والاتصال",
      "الشراكات",
      "المشاريع والابتكار",
      "التقني والتكوين",
    ],
    processEyebrow: "كيفية الانضمام",
    processTitle: "ثلاث خطوات بسيطة.",
    steps: [
      {
        title: "إرسال طلب الانضمام",
        description:
          "قم بتعمير استمارة الترشح عبر الإنترنت وتقديم المعلومات المطلوبة.",
      },
      {
        title: "دراسة الطلب",
        description:
          "يقوم فريق النادي بدراسة طلبك وإعلامك بالخطوات القادمة.",
      },
      {
        title: "إتمام العضوية",
        description:
          "بعد قبول الطلب، اتبع التعليمات المقدمة لإتمام إجراءات العضوية.",
      },
    ],
    noteTitle: "حول معلوم الانخراط",
    noteDescription:
      "تبلغ قيمة الاشتراك السنوي 30 ديناراً لمدة عضوية قدرها 12 شهراً. يتم إعلامك بطرق الدفع خلال إجراءات الانضمام.",
    ctaEyebrow: "خطوتك القادمة تبدأ هنا",
    ctaTitle: "كن جزءاً من مجتمع CTGC.",
    ctaDescription:
      "شارك أفكارك وطوّر مهاراتك وساهم في مستقبل الهندسة المدنية في تونس.",
    cta: "الانتقال إلى استمارة الترشح",
    contact: "لديك سؤال؟ اتصل بنا",
    footer: "النادي التونسي للهندسة المدنية",
    footerText: "مجتمع مستقل لدعم مجال الهندسة المدنية.",
    rights: "جميع الحقوق محفوظة.",
    departmentsLink: "الأقسام",
    aboutLink: "من نحن",
    eventsLink: "الفعاليات",
  },
};

const benefitIcons = [
  Network,
  BookOpen,
  Lightbulb,
  BriefcaseBusiness,
  GraduationCap,
  Handshake,
];

export default function MembershipPage() {
  const { language } = useLanguage();
  const content = translations[language as keyof typeof translations] ?? translations.fr;
  const isRTL = language === "ar";

  return (
    <main
      dir={isRTL ? "rtl" : "ltr"}
      className="min-h-screen overflow-hidden bg-white text-slate-900"
    >
      <header className="relative z-20 border-b border-white/10 bg-[#071B35] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC"
              width={48}
              height={48}
              className="h-11 w-11 object-contain"
              priority
            />
            <div>
              <p className="text-sm font-bold tracking-wide">CTGC</p>
              <p className="text-[10px] text-slate-300">
                {content.footer}
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-6">
            <Link
              href="/"
              className="hidden text-sm text-slate-300 transition hover:text-white sm:inline"
            >
              {content.nav}
            </Link>
            <LanguageSwitcher />
            <Link
              href="/recruitment"
              className="hidden items-center gap-2 rounded-lg bg-[#D6AE55] px-4 py-2.5 text-sm font-bold text-[#071B35] transition hover:bg-[#E6C675] sm:inline-flex"
            >
              {content.apply}
              <ArrowUpRight size={16} />
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#071B35] text-white">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-[#D6AE55]/20" />
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-[#D6AE55]/20" />
        <div className="absolute -bottom-48 -left-24 h-96 w-96 rounded-full bg-[#D6AE55]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1.2fr_0.8fr] lg:py-28">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#D6AE55]/40 bg-[#D6AE55]/10 px-4 py-2 text-xs font-semibold tracking-wide text-[#E8CA83]">
              <Users size={15} />
              {content.eyebrow}
            </div>

            <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {content.title}
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
              {content.description}
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/recruitment"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D6AE55] px-6 py-4 font-bold text-[#071B35] transition hover:bg-[#E6C675]"
              >
                {content.apply}
                <ArrowUpRight size={18} />
              </Link>
              <a
                href="#benefits"
                className="inline-flex items-center justify-center rounded-lg border border-white/25 px-6 py-4 font-semibold text-white transition hover:bg-white/10"
              >
                {content.discover}
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-0 rotate-3 rounded-3xl bg-[#D6AE55]/20" />
            <div className="relative rounded-3xl border border-white/10 bg-white/[0.06] p-8 shadow-2xl backdrop-blur-sm sm:p-10">
              <div className="mb-8 flex items-center justify-between">
                <div className="rounded-xl bg-[#D6AE55]/15 p-3 text-[#E8CA83]">
                  <Award size={28} />
                </div>
                <span className="rounded-full border border-[#D6AE55]/30 px-3 py-1 text-xs font-semibold text-[#E8CA83]">
                  CTGC
                </span>
              </div>

              <p className="text-sm font-medium text-slate-300">
                {content.priceLabel}
              </p>
              <p className="mt-2 text-5xl font-extrabold tracking-tight text-white">
                {content.price}
              </p>

              <div className="my-8 h-px bg-white/10" />

              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <Clock3 className="text-[#D6AE55]" size={20} />
                  <div>
                    <p className="text-xs text-slate-400">
                      {content.durationLabel}
                    </p>
                    <p className="font-semibold text-white">
                      {content.duration}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle2 className="text-[#D6AE55]" size={20} />
                  <div>
                    <p className="text-xs text-slate-400">
                      {content.numberLabel}
                    </p>
                    <p className="font-semibold text-white">
                      {content.number}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F8F9FB] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A77D2B]">
              {content.membership}
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#071B35] sm:text-4xl">
              {content.membershipTitle}
            </h2>
            <p className="mt-5 leading-8 text-slate-600">
              {content.membershipDescription}
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Award,
                label: content.priceLabel,
                value: content.price,
              },
              {
                icon: Clock3,
                label: content.durationLabel,
                value: content.duration,
              },
              {
                icon: CheckCircle2,
                label: content.numberLabel,
                value: content.number,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#071B35] text-[#D6AE55]">
                    <Icon size={23} />
                  </div>
                  <p className="mt-5 text-sm text-slate-500">{item.label}</p>
                  <p className="mt-2 break-words text-2xl font-extrabold text-[#071B35]">
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="benefits" className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A77D2B]">
              {content.benefitsEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#071B35] sm:text-4xl">
              {content.benefitsTitle}
            </h2>
            <p className="mt-5 leading-8 text-slate-600">
              {content.benefitsDescription}
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {content.benefits.map((benefit, index) => {
              const Icon = benefitIcons[index];
              return (
                <article
                  key={benefit.title}
                  className="group rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:border-[#D6AE55] hover:shadow-xl"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#071B35] text-[#D6AE55] transition group-hover:bg-[#D6AE55] group-hover:text-[#071B35]">
                    <Icon size={23} />
                  </div>
                  <h3 className="mt-6 text-lg font-bold text-[#071B35]">
                    {benefit.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {benefit.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#071B35] px-5 py-20 text-white sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D6AE55]">
              {content.departmentsEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {content.departmentsTitle}
            </h2>
            <p className="mt-5 leading-8 text-slate-300">
              {content.departmentsDescription}
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {content.departments.map((department, index) => (
              <div
                key={department}
                className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.05] p-5 transition hover:border-[#D6AE55]/60 hover:bg-white/[0.08]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#D6AE55]/15 text-sm font-bold text-[#E8CA83]">
                  0{index + 1}
                </span>
                <span className="font-semibold">{department}</span>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Link
              href="/departments"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#E8CA83] transition hover:text-white"
            >
              {content.departmentsLink}
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A77D2B]">
              {content.processEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#071B35] sm:text-4xl">
              {content.processTitle}
            </h2>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {content.steps.map((step, index) => (
              <div key={step.title} className="relative">
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#071B35] text-xl font-extrabold text-[#D6AE55]">
                  0{index + 1}
                </div>
                <h3 className="text-lg font-bold text-[#071B35]">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-14 rounded-2xl border border-[#D6AE55]/40 bg-[#FBF8EF] p-7 sm:p-9">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#D6AE55]/20 text-[#8C6825]">
                <BookOpen size={23} />
              </div>
              <div>
                <h3 className="font-bold text-[#071B35]">
                  {content.noteTitle}
                </h3>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                  {content.noteDescription}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#D6AE55] px-7 py-14 text-[#071B35] sm:px-14 sm:py-16">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em]">
              {content.ctaEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {content.ctaTitle}
            </h2>
            <p className="mt-5 max-w-2xl leading-8 text-[#24354A]">
              {content.ctaDescription}
            </p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/recruitment"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#071B35] px-6 py-4 font-bold text-white transition hover:bg-[#102E52]"
              >
                {content.cta}
                <ArrowUpRight size={18} />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-lg border border-[#071B35]/30 px-6 py-4 font-bold text-[#071B35] transition hover:bg-[#071B35]/10"
              >
                {content.contact}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#071B35] px-5 py-10 text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC"
              width={42}
              height={42}
              className="h-10 w-10 object-contain"
            />
            <div>
              <p className="font-bold">CTGC</p>
              <p className="text-xs text-slate-400">{content.footer}</p>
            </div>
          </Link>

          <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
            <Link href="/about" className="transition hover:text-[#D6AE55]">
              {content.aboutLink}
            </Link>
            <Link
              href="/departments"
              className="transition hover:text-[#D6AE55]"
            >
              {content.departmentsLink}
            </Link>
            <Link href="/events" className="transition hover:text-[#D6AE55]">
              {content.eventsLink}
            </Link>
            <Link
              href="/contact"
              className="transition hover:text-[#D6AE55]"
            >
              {content.contact}
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 pt-6 text-xs text-slate-400">
          © 2026 {content.footer}. {content.rights}
        </div>
      </footer>
    </main>
  );
}
