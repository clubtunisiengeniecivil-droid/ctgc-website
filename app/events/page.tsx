
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock,
  MapPin,
  Users,
  GraduationCap,
  Building2,
  Wrench,
  Presentation,
  CalendarCheck,
} from "lucide-react";

import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const translations = {
  fr: {
    back: "Retour à l'accueil",
    eyebrow: "Activités & événements",
    title: "Apprendre, échanger,",
    titleAccent: "construire ensemble.",
    intro:
      "Découvrez les événements du Club Tunisien du Génie Civil : formations, conférences, visites techniques et rencontres professionnelles.",
    explore: "Explorer les activités",
    overview: "L'univers du CTGC",
    overviewTitle: "Des expériences pour développer vos compétences",
    overviewText:
      "Le CTGC encourage le partage des connaissances et les échanges entre étudiants, jeunes diplômés et professionnels du génie civil à travers des activités variées.",
    categoriesTitle: "Nos formats d'activités",
    categoriesSubtitle:
      "Des expériences adaptées aux besoins de la communauté du génie civil.",
    categories: [
      {
        title: "Formations & ateliers",
        description:
          "Des sessions pratiques pour découvrir et maîtriser les outils et logiciels du génie civil.",
      },
      {
        title: "Conférences & séminaires",
        description:
          "Des rencontres autour des enjeux, des innovations et des évolutions du secteur.",
      },
      {
        title: "Visites techniques",
        description:
          "Des découvertes sur le terrain pour mieux comprendre les métiers et les projets de construction.",
      },
      {
        title: "Rencontres professionnelles",
        description:
          "Des occasions d'échanger avec des ingénieurs, entreprises et acteurs du secteur.",
      },
    ],
    upcoming: "Calendrier",
    upcomingTitle: "Événements à venir",
    upcomingText:
      "Retrouvez ici les prochaines activités annoncées par le CTGC.",
    emptyTitle: "Aucun événement annoncé pour le moment",
    emptyText:
      "Les prochaines dates et modalités d'inscription seront publiées ici. Revenez bientôt pour découvrir notre programme.",
    pastTitle: "Nos activités",
    pastText:
      "Les événements réalisés et leurs temps forts seront présentés dans cet espace après leur publication officielle.",
    pastEmpty: "Les actualités de nos activités seront bientôt disponibles.",
    participateTitle: "Envie de participer à nos prochaines activités ?",
    participateText:
      "Rejoignez la communauté CTGC pour rester informé des formations, visites et rencontres à venir.",
    participateButton: "Rejoindre le CTGC",
    contactButton: "Nous contacter",
    footer: "Club Tunisien du Génie Civil",
    footerText: "Ensemble, construisons l'avenir du génie civil.",
    useful: "Liens utiles",
    home: "Accueil",
    about: "À propos",
    departments: "Départements",
    contact: "Contact",
    rights: "Tous droits réservés.",
    eventTypes: "Nos domaines d'activité",
    community: "Une communauté en mouvement",
  },
  en: {
    back: "Back to homepage",
    eyebrow: "Activities & Events",
    title: "Learn, connect,",
    titleAccent: "build together.",
    intro:
      "Discover Tunisian Civil Engineering Club events: training sessions, conferences, technical visits and professional networking.",
    explore: "Explore activities",
    overview: "The CTGC experience",
    overviewTitle: "Experiences that develop your skills",
    overviewText:
      "CTGC encourages knowledge sharing and connections between students, graduates and civil engineering professionals through a range of activities.",
    categoriesTitle: "Our activity formats",
    categoriesSubtitle:
      "Experiences designed around the needs of the civil engineering community.",
    categories: [
      {
        title: "Training & workshops",
        description:
          "Practical sessions to discover and master civil engineering tools and software.",
      },
      {
        title: "Conferences & seminars",
        description:
          "Meetings exploring industry challenges, innovations and developments.",
      },
      {
        title: "Technical visits",
        description:
          "On-site experiences that provide insight into construction projects and professions.",
      },
      {
        title: "Professional networking",
        description:
          "Opportunities to connect with engineers, companies and industry stakeholders.",
      },
    ],
    upcoming: "Calendar",
    upcomingTitle: "Upcoming events",
    upcomingText:
      "Find the next activities announced by CTGC here.",
    emptyTitle: "No events announced yet",
    emptyText:
      "Upcoming dates and registration details will be published here. Check back soon for our programme.",
    pastTitle: "Our activities",
    pastText:
      "Completed events and highlights will be presented here once officially published.",
    pastEmpty: "Updates about our activities will be available soon.",
    participateTitle: "Interested in our upcoming activities?",
    participateText:
      "Join the CTGC community to stay informed about future training sessions, visits and meetings.",
    participateButton: "Join CTGC",
    contactButton: "Contact us",
    footer: "Tunisian Civil Engineering Club",
    footerText: "Together, building the future of civil engineering.",
    useful: "Useful links",
    home: "Home",
    about: "About",
    departments: "Departments",
    contact: "Contact",
    rights: "All rights reserved.",
    eventTypes: "Our activity areas",
    community: "An active community",
  },
  ar: {
    back: "العودة إلى الصفحة الرئيسية",
    eyebrow: "الأنشطة والفعاليات",
    title: "نتعلم ونتواصل،",
    titleAccent: "ونبني المستقبل معاً.",
    intro:
      "اكتشف فعاليات النادي التونسي للهندسة المدنية: التكوينات والمؤتمرات والزيارات الفنية واللقاءات المهنية.",
    explore: "اكتشف الأنشطة",
    overview: "تجربة النادي",
    overviewTitle: "تجارب تساهم في تطوير مهاراتك",
    overviewText:
      "يشجع النادي على تبادل المعرفة والتواصل بين الطلبة والخريجين والمهنيين في مجال الهندسة المدنية من خلال أنشطة متنوعة.",
    categoriesTitle: "أنواع أنشطتنا",
    categoriesSubtitle:
      "تجارب متنوعة تستجيب لاحتياجات مجتمع الهندسة المدنية.",
    categories: [
      {
        title: "التكوين وورشات العمل",
        description:
          "حصص تطبيقية لاكتشاف وإتقان أدوات وبرامج الهندسة المدنية.",
      },
      {
        title: "المؤتمرات والندوات",
        description:
          "لقاءات حول تحديات القطاع والابتكارات والتطورات المهنية.",
      },
      {
        title: "الزيارات الفنية",
        description:
          "زيارات ميدانية للتعرف على مشاريع البناء والمهن المرتبطة بها.",
      },
      {
        title: "اللقاءات المهنية",
        description:
          "فرص للتواصل مع المهندسين والشركات ومختلف الفاعلين في القطاع.",
      },
    ],
    upcoming: "البرنامج",
    upcomingTitle: "الفعاليات القادمة",
    upcomingText: "تابع هنا الأنشطة القادمة التي يعلن عنها النادي.",
    emptyTitle: "لا توجد فعاليات معلنة حالياً",
    emptyText:
      "سيتم نشر المواعيد القادمة وتفاصيل التسجيل هنا. تابعنا للاطلاع على برنامجنا.",
    pastTitle: "أنشطتنا",
    pastText:
      "سيتم عرض الفعاليات المنجزة وأبرز لحظاتها بعد نشرها رسمياً.",
    pastEmpty: "ستتوفر مستجدات أنشطتنا قريباً.",
    participateTitle: "هل ترغب في المشاركة في أنشطتنا القادمة؟",
    participateText:
      "انضم إلى مجتمع النادي لتبقى على اطلاع بالتكوينات والزيارات واللقاءات القادمة.",
    participateButton: "انضم إلى النادي",
    contactButton: "اتصل بنا",
    footer: "النادي التونسي للهندسة المدنية",
    footerText: "معاً نبني مستقبل الهندسة المدنية.",
    useful: "روابط مفيدة",
    home: "الرئيسية",
    about: "من نحن",
    departments: "الأقسام",
    contact: "اتصل بنا",
    rights: "جميع الحقوق محفوظة.",
    eventTypes: "مجالات أنشطتنا",
    community: "مجتمع متفاعل",
  },
};

const categoryIcons = [
  GraduationCap,
  Presentation,
  Building2,
  Users,
];

export default function EventsPage() {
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
              {isArabic ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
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
              href="#activity-types"
              className="mt-10 inline-flex items-center gap-3 rounded-md bg-[#D6AD55] px-7 py-4 text-sm font-extrabold text-[#10233F] transition hover:bg-white"
            >
              {content.explore}
              {isArabic ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
            </a>
          </div>
        </div>
      </section>

      <section className="px-5 py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
              {content.overview}
            </p>
            <h2 className="text-3xl font-black leading-tight text-[#10233F] sm:text-4xl">
              {content.overviewTitle}
            </h2>
          </div>

          <p className="text-base leading-8 text-slate-600">
            {content.overviewText}
          </p>
        </div>
      </section>

      <section
        id="activity-types"
        className="scroll-mt-24 bg-slate-50 px-5 py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 max-w-2xl">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
              {content.eventTypes}
            </p>
            <h2 className="text-3xl font-black text-[#10233F] sm:text-4xl">
              {content.categoriesTitle}
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-500">
              {content.categoriesSubtitle}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {content.categories.map((category, index) => {
              const Icon = categoryIcons[index];

              return (
                <article
                  key={category.title}
                  className="group rounded-xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#D6AD55] hover:shadow-xl"
                >
                  <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-lg bg-[#10233F] text-[#D6AD55] transition group-hover:bg-[#D6AD55] group-hover:text-[#10233F]">
                    <Icon size={26} strokeWidth={1.8} />
                  </div>

                  <h3 className="text-lg font-extrabold text-[#10233F]">
                    {category.title}
                  </h3>

                  <p className="mt-4 text-sm leading-7 text-slate-600">
                    {category.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="upcoming-events" className="scroll-mt-24 px-5 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
              {content.upcoming}
            </p>
            <h2 className="text-3xl font-black text-[#10233F] sm:text-4xl">
              {content.upcomingTitle}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-500">
              {content.upcomingText}
            </p>
          </div>

          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#10233F] text-[#D6AD55]">
              <CalendarCheck size={30} />
            </div>

            <h3 className="mt-6 text-xl font-extrabold text-[#10233F]">
              {content.emptyTitle}
            </h3>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-500">
              {content.emptyText}
            </p>

            <Link
              href="/contact"
              className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#A47C2C] transition hover:text-[#10233F]"
            >
              {content.contactButton}
              {isArabic ? <ArrowLeft size={17} /> : <ArrowRight size={17} />}
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 px-5 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
              CTGC
            </p>
            <h2 className="text-3xl font-black text-[#10233F] sm:text-4xl">
              {content.pastTitle}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-500">
              {content.pastText}
            </p>
          </div>

          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-[#10233F]">
              <CalendarDays size={26} />
            </div>
            <p className="mt-5 text-sm font-semibold text-slate-500">
              {content.pastEmpty}
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#10233F] px-5 py-20 text-white lg:py-24">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.2em] text-[#D6AD55]">
              {content.community}
            </p>
            <h2 className="text-3xl font-black leading-tight sm:text-4xl">
              {content.participateTitle}
            </h2>
            <p className="mt-5 max-w-xl text-base leading-8 text-slate-300">
              {content.participateText}
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <Link
              href="/recruitment"
              className="inline-flex items-center gap-3 rounded-md bg-[#D6AD55] px-6 py-4 text-sm font-extrabold text-[#10233F] transition hover:bg-white"
            >
              {content.participateButton}
              <ArrowUpRight size={18} />
            </Link>

            <Link
              href="/contact"
              className="inline-flex items-center rounded-md border border-white/30 px-6 py-4 text-sm font-bold text-white transition hover:border-[#D6AD55] hover:text-[#D6AD55]"
            >
              {content.contactButton}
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
              {content.useful}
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
                {content.departments}
              </Link>
              <Link
                href="/contact"
                className="transition hover:text-[#D6AD55]"
              >
                {content.contact}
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
