
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Handshake,
  Lightbulb,
  Mail,
  Megaphone,
  Network,
  Presentation,
  Target,
  Users,
} from "lucide-react";

import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const EMAIL = "clubtunisiengeniecivil@gmail.com";

const translations = {
  fr: {
    home: "Accueil",
    eyebrow: "Partenariats & Sponsoring",
    title: "Ensemble, créons des opportunités pour le génie civil.",
    description:
      "Le Club Tunisien du Génie Civil souhaite développer des collaborations durables avec les entreprises, institutions et acteurs qui contribuent à l'évolution du secteur.",
    contact: "Proposer un partenariat",
    discover: "Découvrir les opportunités",
    introEyebrow: "Notre vision",
    introTitle: "Un partenariat fondé sur des objectifs communs.",
    introDescription:
      "Le CTGC est une organisation indépendante qui rassemble une communauté intéressée par le génie civil. Nous souhaitons établir des relations constructives avec les acteurs académiques, professionnels et économiques afin de favoriser le partage des connaissances, l'innovation et les échanges.",
    whyEyebrow: "Pourquoi collaborer avec le CTGC ?",
    whyTitle: "Une collaboration qui crée de la valeur.",
    whyDescription:
      "Les partenariats permettent de rapprocher le monde académique et professionnel et de soutenir des initiatives utiles à la communauté du génie civil.",
    reasons: [
      {
        title: "Accéder à une communauté spécialisée",
        description:
          "Établissez des échanges avec des étudiants, techniciens, ingénieurs et personnes intéressées par le génie civil.",
      },
      {
        title: "Valoriser votre expertise",
        description:
          "Partagez votre savoir-faire à travers des interventions, ateliers, présentations et rencontres professionnelles.",
      },
      {
        title: "Soutenir l'innovation",
        description:
          "Contribuez à des projets, initiatives techniques et activités qui encouragent la créativité et l'apprentissage.",
      },
      {
        title: "Développer votre visibilité",
        description:
          "Explorez des possibilités de visibilité adaptées à votre organisation et aux activités concernées.",
      },
    ],
    opportunitiesEyebrow: "Nos possibilités de collaboration",
    opportunitiesTitle: "Plusieurs façons de travailler ensemble.",
    opportunitiesDescription:
      "Chaque collaboration peut être construite selon les objectifs, les ressources et les attentes des partenaires.",
    opportunities: [
      {
        title: "Partenariat institutionnel",
        description:
          "Développer des relations avec des établissements, associations et organismes partageant des objectifs complémentaires.",
        points: [
          "Coopération institutionnelle",
          "Échanges d'expertise",
          "Initiatives communes",
        ],
      },
      {
        title: "Sponsoring d'événements",
        description:
          "Soutenir l'organisation d'événements, de conférences, d'ateliers et de rencontres autour du génie civil.",
        points: [
          "Soutien financier ou matériel",
          "Visibilité selon l'accord",
          "Collaboration événementielle",
        ],
      },
      {
        title: "Partenariat technique",
        description:
          "Contribuer à la diffusion des compétences et connaissances techniques à travers des activités spécialisées.",
        points: [
          "Formations et ateliers",
          "Interventions professionnelles",
          "Démonstrations techniques",
        ],
      },
      {
        title: "Partenariat projets & innovation",
        description:
          "Accompagner des initiatives collectives et encourager l'émergence de nouvelles idées et solutions.",
        points: [
          "Projets collaboratifs",
          "Échange de compétences",
          "Accompagnement d'initiatives",
        ],
      },
    ],
    benefitsEyebrow: "Une collaboration adaptée",
    benefitsTitle: "Des engagements définis ensemble.",
    benefitsDescription:
      "Les modalités de chaque partenariat sont discutées directement avec l'organisation concernée afin de définir une collaboration claire et réaliste.",
    benefits: [
      "Définition des objectifs communs",
      "Identification des ressources et contributions",
      "Choix des activités et du calendrier",
      "Définition des modalités de communication",
      "Évaluation des résultats de la collaboration",
    ],
    processEyebrow: "Comment collaborer ?",
    processTitle: "De la première prise de contact à l'action.",
    steps: [
      {
        title: "Prenez contact",
        description:
          "Présentez votre organisation, votre domaine d'activité et votre proposition de collaboration.",
      },
      {
        title: "Échangeons sur vos objectifs",
        description:
          "Nous discutons des possibilités de coopération et des objectifs que nous pouvons partager.",
      },
      {
        title: "Construisons une proposition",
        description:
          "Nous définissons ensemble les modalités, les contributions et les prochaines étapes.",
      },
    ],
    ctaEyebrow: "Construisons quelque chose ensemble",
    ctaTitle: "Votre organisation peut contribuer à faire avancer le génie civil.",
    ctaDescription:
      "Contactez le CTGC pour discuter d'une collaboration institutionnelle, technique, éducative ou événementielle.",
    cta: "Nous contacter",
    emailLabel: "Adresse e-mail",
    about: "À propos",
    departments: "Départements",
    events: "Événements",
    membership: "Adhésion",
    footerText:
      "Une organisation indépendante dédiée au développement du génie civil en Tunisie.",
    rights: "Tous droits réservés.",
  },
  en: {
    home: "Home",
    eyebrow: "Partnerships & Sponsorship",
    title: "Together, let's create opportunities for civil engineering.",
    description:
      "The Tunisian Civil Engineering Club aims to develop lasting collaborations with companies, institutions and organizations contributing to the development of the sector.",
    contact: "Propose a partnership",
    discover: "Explore opportunities",
    introEyebrow: "Our vision",
    introTitle: "Partnership built around shared objectives.",
    introDescription:
      "CTGC is an independent organization bringing together a community interested in civil engineering. We aim to establish constructive relationships with academic, professional and economic stakeholders to encourage knowledge sharing, innovation and exchange.",
    whyEyebrow: "Why collaborate with CTGC?",
    whyTitle: "A collaboration that creates value.",
    whyDescription:
      "Partnerships help connect academic and professional communities and support initiatives that benefit the civil engineering sector.",
    reasons: [
      {
        title: "Connect with a specialized community",
        description:
          "Engage with students, technicians, engineers and people interested in civil engineering.",
      },
      {
        title: "Showcase your expertise",
        description:
          "Share your knowledge through presentations, workshops, professional sessions and meetings.",
      },
      {
        title: "Support innovation",
        description:
          "Contribute to projects, technical initiatives and activities that encourage creativity and learning.",
      },
      {
        title: "Develop your visibility",
        description:
          "Explore visibility opportunities suited to your organization and the activities involved.",
      },
    ],
    opportunitiesEyebrow: "Our collaboration opportunities",
    opportunitiesTitle: "Different ways to work together.",
    opportunitiesDescription:
      "Each collaboration can be shaped around the objectives, resources and expectations of the partners involved.",
    opportunities: [
      {
        title: "Institutional partnership",
        description:
          "Build relationships with institutions, associations and organizations with complementary objectives.",
        points: [
          "Institutional cooperation",
          "Knowledge exchange",
          "Joint initiatives",
        ],
      },
      {
        title: "Event sponsorship",
        description:
          "Support the organization of events, conferences, workshops and civil engineering gatherings.",
        points: [
          "Financial or material support",
          "Visibility according to agreement",
          "Event collaboration",
        ],
      },
      {
        title: "Technical partnership",
        description:
          "Contribute to technical knowledge and skills development through specialized activities.",
        points: [
          "Training and workshops",
          "Professional presentations",
          "Technical demonstrations",
        ],
      },
      {
        title: "Projects & innovation partnership",
        description:
          "Support collaborative initiatives and encourage the development of new ideas and solutions.",
        points: [
          "Collaborative projects",
          "Skills exchange",
          "Initiative support",
        ],
      },
    ],
    benefitsEyebrow: "A tailored collaboration",
    benefitsTitle: "Commitments defined together.",
    benefitsDescription:
      "The terms of each partnership are discussed directly with the organization concerned to establish a clear and realistic collaboration.",
    benefits: [
      "Define shared objectives",
      "Identify resources and contributions",
      "Choose activities and timelines",
      "Agree on communication arrangements",
      "Evaluate collaboration outcomes",
    ],
    processEyebrow: "How to collaborate",
    processTitle: "From first contact to action.",
    steps: [
      {
        title: "Get in touch",
        description:
          "Introduce your organization, your field of activity and your collaboration proposal.",
      },
      {
        title: "Discuss your objectives",
        description:
          "We explore cooperation opportunities and the goals we can pursue together.",
      },
      {
        title: "Build a proposal",
        description:
          "We define the terms, contributions and next steps together.",
      },
    ],
    ctaEyebrow: "Let's build something together",
    ctaTitle: "Your organization can help advance civil engineering.",
    ctaDescription:
      "Contact CTGC to discuss an institutional, technical, educational or event partnership.",
    cta: "Contact us",
    emailLabel: "Email address",
    about: "About",
    departments: "Departments",
    events: "Events",
    membership: "Membership",
    footerText:
      "An independent organization dedicated to the development of civil engineering in Tunisia.",
    rights: "All rights reserved.",
  },
  ar: {
    home: "الرئيسية",
    eyebrow: "الشراكات والرعاية",
    title: "معاً، نصنع فرصاً جديدة للهندسة المدنية.",
    description:
      "يسعى النادي التونسي للهندسة المدنية إلى تطوير شراكات مستدامة مع المؤسسات والشركات والجهات المساهمة في تطوير القطاع.",
    contact: "اقترح شراكة",
    discover: "اكتشف فرص التعاون",
    introEyebrow: "رؤيتنا",
    introTitle: "شراكة تقوم على أهداف مشتركة.",
    introDescription:
      "النادي التونسي للهندسة المدنية منظمة مستقلة تجمع مجتمعاً مهتماً بمجال الهندسة المدنية. نطمح إلى بناء علاقات بناءة مع الفاعلين الأكاديميين والمهنيين والاقتصاديين بهدف تشجيع تبادل المعرفة والابتكار والتعاون.",
    whyEyebrow: "لماذا التعاون مع CTGC؟",
    whyTitle: "تعاون يخلق قيمة مضافة.",
    whyDescription:
      "تساهم الشراكات في التقريب بين الوسط الأكاديمي والمهني ودعم المبادرات المفيدة لمجتمع الهندسة المدنية.",
    reasons: [
      {
        title: "التواصل مع مجتمع متخصص",
        description:
          "تبادل الخبرات مع الطلبة والتقنيين والمهندسين والمهتمين بمجال الهندسة المدنية.",
      },
      {
        title: "إبراز خبراتكم",
        description:
          "مشاركة خبراتكم من خلال المداخلات وورشات العمل والعروض واللقاءات المهنية.",
      },
      {
        title: "دعم الابتكار",
        description:
          "المساهمة في المشاريع والمبادرات التقنية والأنشطة التي تشجع الإبداع والتعلم.",
      },
      {
        title: "تعزيز الحضور",
        description:
          "استكشاف فرص مناسبة للتعريف بمؤسستكم وفق طبيعة التعاون والأنشطة.",
      },
    ],
    opportunitiesEyebrow: "فرص التعاون",
    opportunitiesTitle: "طرق متعددة للعمل معاً.",
    opportunitiesDescription:
      "يمكن تحديد طبيعة كل شراكة وفقاً للأهداف والموارد وتطلعات الأطراف المعنية.",
    opportunities: [
      {
        title: "شراكة مؤسساتية",
        description:
          "بناء علاقات تعاون مع المؤسسات والجمعيات والمنظمات ذات الأهداف المتكاملة.",
        points: [
          "التعاون المؤسساتي",
          "تبادل الخبرات",
          "المبادرات المشتركة",
        ],
      },
      {
        title: "رعاية الفعاليات",
        description:
          "دعم تنظيم الفعاليات والمؤتمرات وورشات العمل واللقاءات المتعلقة بالهندسة المدنية.",
        points: [
          "دعم مالي أو مادي",
          "التعريف بالمؤسسة وفق الاتفاق",
          "التعاون في تنظيم الفعاليات",
        ],
      },
      {
        title: "شراكة تقنية",
        description:
          "المساهمة في نشر المعارف والمهارات التقنية من خلال أنشطة متخصصة.",
        points: [
          "التكوين وورشات العمل",
          "مداخلات مهنية",
          "عروض تقنية تطبيقية",
        ],
      },
      {
        title: "شراكة المشاريع والابتكار",
        description:
          "دعم المبادرات الجماعية وتشجيع تطوير أفكار وحلول جديدة.",
        points: [
          "مشاريع مشتركة",
          "تبادل المهارات",
          "مرافقة المبادرات",
        ],
      },
    ],
    benefitsEyebrow: "تعاون حسب احتياجاتكم",
    benefitsTitle: "نحدد الالتزامات معاً.",
    benefitsDescription:
      "يتم الاتفاق على تفاصيل كل شراكة مباشرة مع المؤسسة المعنية لضمان تعاون واضح وواقعي.",
    benefits: [
      "تحديد الأهداف المشتركة",
      "تحديد الموارد والمساهمات",
      "اختيار الأنشطة والجدول الزمني",
      "الاتفاق على طرق التواصل",
      "تقييم نتائج التعاون",
    ],
    processEyebrow: "كيف نتعاون؟",
    processTitle: "من أول اتصال إلى التنفيذ.",
    steps: [
      {
        title: "تواصل معنا",
        description:
          "قدم مؤسستك ومجال نشاطها ومقترح التعاون الذي ترغب في مناقشته.",
      },
      {
        title: "ناقش أهدافك معنا",
        description:
          "نبحث فرص التعاون والأهداف التي يمكن تحقيقها بشكل مشترك.",
      },
      {
        title: "نعد مقترحاً مشتركاً",
        description:
          "نحدد معاً شروط التعاون والمساهمات والخطوات القادمة.",
      },
    ],
    ctaEyebrow: "لنبنِ شيئاً معاً",
    ctaTitle: "يمكن لمؤسستكم المساهمة في تطوير الهندسة المدنية.",
    ctaDescription:
      "تواصلوا مع النادي لمناقشة شراكة مؤسساتية أو تقنية أو تعليمية أو متعلقة بالفعاليات.",
    cta: "اتصل بنا",
    emailLabel: "البريد الإلكتروني",
    about: "من نحن",
    departments: "الأقسام",
    events: "الفعاليات",
    membership: "العضوية",
    footerText:
      "منظمة مستقلة مخصصة للمساهمة في تطوير الهندسة المدنية في تونس.",
    rights: "جميع الحقوق محفوظة.",
  },
};

const reasonIcons = [Network, Presentation, Lightbulb, Megaphone];
const opportunityIcons = [Building2, Handshake, Presentation, Target];

export default function PartnersPage() {
  const { language } = useLanguage();
  const content =
    translations[language as keyof typeof translations] ?? translations.fr;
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
                {content.eyebrow}
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-6">
            <Link
              href="/"
              className="hidden text-sm text-slate-300 transition hover:text-white sm:inline"
            >
              {content.home}
            </Link>
            <LanguageSwitcher />
            <a
              href={`mailto:${EMAIL}`}
              className="hidden items-center gap-2 rounded-lg bg-[#D6AE55] px-4 py-2.5 text-sm font-bold text-[#071B35] transition hover:bg-[#E6C675] sm:inline-flex"
            >
              {content.contact}
              <ArrowUpRight size={16} />
            </a>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#071B35] text-white">
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full border border-[#D6AE55]/20" />
        <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full border border-[#D6AE55]/20" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#D6AE55]/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
          <div className="max-w-4xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#D6AE55]/40 bg-[#D6AE55]/10 px-4 py-2 text-xs font-semibold tracking-wide text-[#E8CA83]">
              <Handshake size={16} />
              {content.eyebrow}
            </div>

            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {content.title}
            </h1>

            <p className="mt-7 max-w-3xl text-base leading-8 text-slate-300 sm:text-lg">
              {content.description}
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a
                href={`mailto:${EMAIL}?subject=${encodeURIComponent(
                  language === "en"
                    ? "CTGC Partnership Proposal"
                    : language === "ar"
                      ? "مقترح شراكة مع CTGC"
                      : "Proposition de partenariat CTGC"
                )}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D6AE55] px-6 py-4 font-bold text-[#071B35] transition hover:bg-[#E6C675]"
              >
                {content.contact}
                <ArrowUpRight size={18} />
              </a>
              <a
                href="#opportunities"
                className="inline-flex items-center justify-center rounded-lg border border-white/25 px-6 py-4 font-semibold text-white transition hover:bg-white/10"
              >
                {content.discover}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.7fr_1.3fr]">
          <div className="flex min-h-64 items-center justify-center rounded-3xl bg-[#071B35] p-10">
            <div className="text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-[#D6AE55]/40 bg-[#D6AE55]/10 text-[#D6AE55]">
                <Handshake size={42} />
              </div>
              <p className="mt-6 text-3xl font-extrabold tracking-widest text-white">
                CTGC
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#D6AE55]">
                {content.eyebrow}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A77D2B]">
              {content.introEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-[#071B35] sm:text-4xl">
              {content.introTitle}
            </h2>
            <p className="mt-6 text-base leading-8 text-slate-600">
              {content.introDescription}
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#F8F9FB] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A77D2B]">
              {content.whyEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#071B35] sm:text-4xl">
              {content.whyTitle}
            </h2>
            <p className="mt-5 leading-8 text-slate-600">
              {content.whyDescription}
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {content.reasons.map((reason, index) => {
              const Icon = reasonIcons[index];
              return (
                <article
                  key={reason.title}
                  className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#D6AE55] hover:shadow-lg"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#071B35] text-[#D6AE55]">
                    <Icon size={23} />
                  </div>
                  <h3 className="mt-6 text-lg font-bold text-[#071B35]">
                    {reason.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {reason.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="opportunities" className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A77D2B]">
              {content.opportunitiesEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#071B35] sm:text-4xl">
              {content.opportunitiesTitle}
            </h2>
            <p className="mt-5 leading-8 text-slate-600">
              {content.opportunitiesDescription}
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {content.opportunities.map((opportunity, index) => {
              const Icon = opportunityIcons[index];
              return (
                <article
                  key={opportunity.title}
                  className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-9"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#071B35] text-[#D6AE55]">
                      <Icon size={23} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-[#071B35]">
                        {opportunity.title}
                      </h3>
                      <p className="mt-3 text-sm leading-7 text-slate-600">
                        {opportunity.description}
                      </p>
                    </div>
                  </div>

                  <ul className="mt-7 space-y-3 border-t border-slate-100 pt-6">
                    {opportunity.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-center gap-3 text-sm text-slate-700"
                      >
                        <CheckCircle2
                          size={17}
                          className="shrink-0 text-[#B58B3B]"
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#071B35] px-5 py-20 text-white sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D6AE55]">
              {content.benefitsEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {content.benefitsTitle}
            </h2>
            <p className="mt-6 leading-8 text-slate-300">
              {content.benefitsDescription}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-7 sm:p-9">
            <ul className="space-y-5">
              {content.benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3">
                  <CheckCircle2
                    size={20}
                    className="mt-0.5 shrink-0 text-[#D6AE55]"
                  />
                  <span className="text-sm leading-7 text-slate-200">
                    {benefit}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A77D2B]">
              {content.processEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#071B35] sm:text-4xl">
              {content.processTitle}
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {content.steps.map((step, index) => (
              <div key={step.title}>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#071B35] text-xl font-extrabold text-[#D6AE55]">
                  0{index + 1}
                </div>
                <h3 className="mt-6 text-lg font-bold text-[#071B35]">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {step.description}
                </p>
              </div>
            ))}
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
            <p className="mt-5 leading-8 text-[#24354A]">
              {content.ctaDescription}
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <a
                href={`mailto:${EMAIL}?subject=${encodeURIComponent(
                  language === "en"
                    ? "CTGC Partnership Proposal"
                    : language === "ar"
                      ? "مقترح شراكة مع CTGC"
                      : "Proposition de partenariat CTGC"
                )}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#071B35] px-6 py-4 font-bold text-white transition hover:bg-[#102E52]"
              >
                {content.cta}
                <ArrowUpRight size={18} />
              </a>
              <a
                href={`mailto:${EMAIL}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#071B35]/30 px-6 py-4 font-bold text-[#071B35] transition hover:bg-[#071B35]/10"
              >
                <Mail size={18} />
                {EMAIL}
              </a>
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
              <p className="text-xs text-slate-400">{content.footerText}</p>
            </div>
          </Link>

          <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
            <Link href="/about" className="transition hover:text-[#D6AE55]">
              {content.about}
            </Link>
            <Link
              href="/departments"
              className="transition hover:text-[#D6AE55]"
            >
              {content.departments}
            </Link>
            <Link href="/events" className="transition hover:text-[#D6AE55]">
              {content.events}
            </Link>
            <Link
              href="/membership"
              className="transition hover:text-[#D6AE55]"
            >
              {content.membership}
            </Link>
            <a
              href={`mailto:${EMAIL}`}
              className="transition hover:text-[#D6AE55]"
            >
              {content.contact}
            </a>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 pt-6 text-xs text-slate-400">
          © 2026 CTGC. {content.rights}
        </div>
      </footer>
    </main>
  );
}
