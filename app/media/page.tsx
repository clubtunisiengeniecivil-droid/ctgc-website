
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Film,
  Image as ImageIcon,
  Play,
  Images,
  Video,
  LockKeyhole,
} from "lucide-react";

import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const translations = {
  fr: {
    back: "Retour à l'accueil",
    eyebrow: "Médiathèque CTGC",
    title: "Nos moments,",
    titleAccent: "nos expériences.",
    intro:
      "Découvrez l'univers du CTGC à travers les photographies, vidéos et moments partagés par notre communauté.",
    explore: "Explorer la galerie",
    featured: "À la une",
    featuredTitle: "La vie du CTGC en images",
    featuredText:
      "Un espace dédié aux activités, rencontres, formations et expériences qui font vivre notre communauté.",
    gallery: "Galerie multimédia",
    galleryTitle: "Explorez nos contenus",
    all: "Tout",
    photos: "Photographies",
    videos: "Vidéos",
    emptyTitle: "Notre galerie se construit",
    emptyText:
      "Les photographies et vidéos officielles du CTGC seront publiées ici au fur et à mesure de nos activités.",
    photoEmpty: "Aucune photographie publiée pour le moment.",
    videoEmpty: "Aucune vidéo publiée pour le moment.",
    community: "Une mémoire collective",
    communityTitle: "Chaque activité mérite d'être partagée",
    communityText:
      "Le Media Hub mettra en valeur les moments forts du CTGC et les expériences vécues par ses membres.",
    joinTitle: "Faites partie de notre histoire",
    joinText:
      "Rejoignez le CTGC et participez à une communauté qui partage ses connaissances, ses expériences et ses ambitions.",
    joinButton: "Rejoindre le CTGC",
    contact: "Nous contacter",
    membersNote: "Certains contenus pourront être réservés aux membres actifs.",
    footer: "Club Tunisien du Génie Civil",
    footerText: "Ensemble, construisons l'avenir du génie civil.",
    useful: "Liens utiles",
    home: "Accueil",
    about: "À propos",
    departments: "Départements",
    events: "Événements",
    contactLink: "Contact",
    rights: "Tous droits réservés.",
  },
  en: {
    back: "Back to homepage",
    eyebrow: "CTGC Media Hub",
    title: "Our moments,",
    titleAccent: "our experiences.",
    intro:
      "Discover the world of CTGC through photographs, videos and moments shared by our community.",
    explore: "Explore the gallery",
    featured: "Featured",
    featuredTitle: "CTGC life in pictures",
    featuredText:
      "A space dedicated to the activities, meetings, training sessions and experiences that bring our community together.",
    gallery: "Media gallery",
    galleryTitle: "Explore our content",
    all: "All",
    photos: "Photographs",
    videos: "Videos",
    emptyTitle: "Our gallery is taking shape",
    emptyText:
      "Official CTGC photographs and videos will be published here as our activities take place.",
    photoEmpty: "No photographs published yet.",
    videoEmpty: "No videos published yet.",
    community: "A collective memory",
    communityTitle: "Every activity deserves to be shared",
    communityText:
      "The Media Hub will showcase CTGC highlights and experiences shared by its members.",
    joinTitle: "Become part of our story",
    joinText:
      "Join CTGC and take part in a community that shares knowledge, experiences and ambitions.",
    joinButton: "Join CTGC",
    contact: "Contact us",
    membersNote: "Some content may be reserved for active members.",
    footer: "Tunisian Civil Engineering Club",
    footerText: "Together, building the future of civil engineering.",
    useful: "Useful links",
    home: "Home",
    about: "About",
    departments: "Departments",
    events: "Events",
    contactLink: "Contact",
    rights: "All rights reserved.",
  },
  ar: {
    back: "العودة إلى الصفحة الرئيسية",
    eyebrow: "المكتبة الإعلامية للنادي",
    title: "لحظاتنا،",
    titleAccent: "وتجاربنا.",
    intro:
      "اكتشف عالم النادي التونسي للهندسة المدنية من خلال الصور ومقاطع الفيديو واللحظات التي يشاركها مجتمعنا.",
    explore: "اكتشف المعرض",
    featured: "مختارات",
    featuredTitle: "حياة النادي بالصور",
    featuredText:
      "مساحة مخصصة للأنشطة واللقاءات والتكوينات والتجارب التي تجمع مجتمعنا.",
    gallery: "المعرض الإعلامي",
    galleryTitle: "اكتشف محتوياتنا",
    all: "الكل",
    photos: "الصور",
    videos: "الفيديوهات",
    emptyTitle: "معرضنا قيد الإنشاء",
    emptyText:
      "سيتم نشر الصور ومقاطع الفيديو الرسمية للنادي هنا مع تنظيم الأنشطة.",
    photoEmpty: "لا توجد صور منشورة حالياً.",
    videoEmpty: "لا توجد فيديوهات منشورة حالياً.",
    community: "ذاكرة جماعية",
    communityTitle: "كل نشاط يستحق أن نشاركه",
    communityText:
      "ستعرض المكتبة الإعلامية أبرز لحظات النادي والتجارب التي يعيشها أعضاؤه.",
    joinTitle: "كن جزءاً من قصتنا",
    joinText:
      "انضم إلى النادي وشارك في مجتمع يتبادل المعرفة والتجارب والطموحات.",
    joinButton: "انضم إلى النادي",
    contact: "اتصل بنا",
    membersNote: "قد تكون بعض المحتويات مخصصة للأعضاء النشطين.",
    footer: "النادي التونسي للهندسة المدنية",
    footerText: "معاً نبني مستقبل الهندسة المدنية.",
    useful: "روابط مفيدة",
    home: "الرئيسية",
    about: "من نحن",
    departments: "الأقسام",
    events: "الفعاليات",
    contactLink: "اتصل بنا",
    rights: "جميع الحقوق محفوظة.",
  },
};

type MediaFilter = "all" | "photos" | "videos";

export default function MediaPage() {
  const { language } = useLanguage();
  const lang = language === "en" || language === "ar" ? language : "fr";
  const content = translations[lang];
  const isArabic = lang === "ar";

  const [filter, setFilter] = useState<MediaFilter>("all");

  const filters: { id: MediaFilter; label: string }[] = [
    { id: "all", label: content.all },
    { id: "photos", label: content.photos },
    { id: "videos", label: content.videos },
  ];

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
            <p className="mb-6 flex items-center gap-3 text-sm font-bold uppercase tracking-[0.25em] text-[#D6AD55]">
              <Camera size={19} />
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
              href="#gallery"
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
              {content.featured}
            </p>
            <h2 className="text-3xl font-black leading-tight text-[#10233F] sm:text-4xl">
              {content.featuredTitle}
            </h2>
            <p className="mt-6 text-base leading-8 text-slate-600">
              {content.featuredText}
            </p>
          </div>

          <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-2xl bg-[#10233F] p-10 text-center text-white">
            <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full border border-white/10" />
            <div className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full border border-[#D6AD55]/20" />
            <div className="relative">
              <Images size={48} className="mx-auto text-[#D6AD55]" strokeWidth={1.4} />
              <p className="mt-5 text-lg font-extrabold">{content.eyebrow}</p>
              <p className="mt-2 text-sm text-slate-300">
                {content.community}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="gallery" className="scroll-mt-24 bg-slate-50 px-5 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
              {content.gallery}
            </p>
            <h2 className="text-3xl font-black text-[#10233F] sm:text-4xl">
              {content.galleryTitle}
            </h2>
          </div>

          <div className="mb-10 flex flex-wrap gap-3">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                aria-pressed={filter === item.id}
                className={`rounded-md px-6 py-3 text-sm font-bold transition ${
                  filter === item.id
                    ? "bg-[#10233F] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-[#D6AD55] hover:text-[#10233F]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#10233F] text-[#D6AD55]">
              {filter === "photos" ? (
                <ImageIcon size={30} />
              ) : filter === "videos" ? (
                <Video size={30} />
              ) : (
                <Images size={30} />
              )}
            </div>

            <h3 className="mt-6 text-xl font-extrabold text-[#10233F]">
              {content.emptyTitle}
            </h3>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-500">
              {filter === "photos"
                ? content.photoEmpty
                : filter === "videos"
                  ? content.videoEmpty
                  : content.emptyText}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
            <LockKeyhole size={15} />
            {content.membersNote}
          </div>
        </div>
      </section>

      <section className="px-5 py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-2">
          <div className="rounded-xl bg-[#10233F] p-9 text-white">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-lg bg-[#D6AD55] text-[#10233F]">
              <Camera size={24} />
            </div>
            <h3 className="text-2xl font-extrabold">{content.community}</h3>
            <p className="mt-5 text-sm leading-7 text-slate-300">
              {content.communityText}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-9">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-lg bg-[#10233F] text-[#D6AD55]">
              <Film size={24} />
            </div>
            <h3 className="text-2xl font-extrabold text-[#10233F]">
              {content.communityTitle}
            </h3>
            <p className="mt-5 text-sm leading-7 text-slate-600">
              {content.featuredText}
            </p>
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
              {content.useful}
            </h3>
            <div className="flex flex-wrap gap-x-7 gap-y-4 text-sm text-slate-300">
              <Link href="/" className="transition hover:text-[#D6AD55]">
                {content.home}
              </Link>
              <Link href="/about" className="transition hover:text-[#D6AD55]">
                {content.about}
              </Link>
              <Link href="/departments" className="transition hover:text-[#D6AD55]">
                {content.departments}
              </Link>
              <Link href="/events" className="transition hover:text-[#D6AD55]">
                {content.events}
              </Link>
              <Link href="/contact" className="transition hover:text-[#D6AD55]">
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
