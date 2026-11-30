
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CalendarCheck,
  Clock,
  MapPin,
  Users,
  GraduationCap,
  Building2,
  Presentation,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

type EventRecord = {
  id: string;
  category_id: string | null;
  title_fr: string;
  title_en: string;
  description_fr: string | null;
  description_en: string | null;
  slug: string;
  cover_image_url: string | null;
  location_fr: string | null;
  location_en: string | null;
  is_online: boolean;
  start_date: string;
  end_date: string;
  capacity: number | null;
  registration_open_at: string | null;
  registration_close_at: string | null;
  status: string;
};

type Category = {
  id: string;
  name_fr: string;
  name_en: string;
  slug: string;
};

type Availability = {
  event_id: string;
  confirmed_count: number;
  waitlisted_count: number;
  spots_remaining: number | null;
};

const copy = {
  fr: {
    back: "Retour à l'accueil",
    eyebrow: "Activités & événements",
    title: "Apprendre, échanger,",
    accent: "construire ensemble.",
    intro: "Découvrez les événements du Club Tunisien du Génie Civil : formations, conférences, visites techniques et rencontres professionnelles.",
    explore: "Explorer les activités",
    overview: "L'univers du CTGC",
    overviewTitle: "Des expériences pour développer vos compétences",
    overviewText: "Le CTGC encourage le partage des connaissances et les échanges entre étudiants, jeunes diplômés et professionnels à travers des activités variées.",
    types: "Nos formats d'activités",
    typesText: "Des expériences adaptées aux besoins de notre communauté.",
    categories: ["Formations & ateliers", "Conférences & séminaires", "Visites techniques", "Rencontres professionnelles"],
    upcoming: "Calendrier",
    upcomingText: "Retrouvez les prochaines activités annoncées par le CTGC.",
    past: "Nos activités passées",
    pastText: "Revivez les activités déjà organisées par le CTGC.",
    empty: "Aucun événement annoncé pour le moment.",
    pastEmpty: "Aucune activité passée publiée pour le moment.",
    loading: "Chargement des événements…",
    error: "Impossible de charger les événements.",
    retry: "Réessayer",
    details: "Voir les détails",
    register: "S'inscrire",
    online: "En ligne",
    places: "participants",
    available: "places disponibles",
    waitlist: "en liste d'attente",
    full: "Complet",
    closed: "Inscriptions clôturées",
    waitlistOpen: "Liste d'attente ouverte",
    unlimited: "Capacité non limitée",
    community: "Une communauté en mouvement",
    participate: "Envie de participer à nos prochaines activités ?",
    participateText: "Rejoignez la communauté CTGC pour rester informé des formations, visites et rencontres à venir.",
    join: "Rejoindre le CTGC",
    contact: "Nous contacter",
    footer: "Club Tunisien du Génie Civil",
    footerText: "Ensemble, construisons l'avenir du génie civil.",
    useful: "Liens utiles",
    home: "Accueil",
    about: "À propos",
    departments: "Départements",
    rights: "Tous droits réservés.",
    location: "Lieu à confirmer",
    availabilityUnknown: "Disponibilité non actualisée",
  },
  en: {
    back: "Back to homepage",
    eyebrow: "Activities & Events",
    title: "Learn, connect,",
    accent: "build together.",
    intro: "Discover Tunisian Civil Engineering Club events: training sessions, conferences, technical visits and professional networking.",
    explore: "Explore activities",
    overview: "The CTGC experience",
    overviewTitle: "Experiences that develop your skills",
    overviewText: "CTGC encourages knowledge sharing and connections between students, graduates and professionals through a range of activities.",
    types: "Our activity formats",
    typesText: "Experiences designed around the needs of our community.",
    categories: ["Training & workshops", "Conferences & seminars", "Technical visits", "Professional networking"],
    upcoming: "Calendar",
    upcomingText: "Find the next activities announced by CTGC.",
    past: "Past activities",
    pastText: "Discover activities previously organized by CTGC.",
    empty: "No events announced yet.",
    pastEmpty: "No past activities have been published yet.",
    loading: "Loading events…",
    error: "Unable to load events.",
    retry: "Retry",
    details: "View details",
    register: "Register",
    online: "Online",
    places: "participants",
    available: "places available",
    waitlist: "waitlisted",
    full: "Full",
    closed: "Registration closed",
    waitlistOpen: "Waiting list open",
    unlimited: "Unlimited capacity",
    community: "An active community",
    participate: "Interested in our upcoming activities?",
    participateText: "Join the CTGC community to stay informed about future training sessions, visits and meetings.",
    join: "Join CTGC",
    contact: "Contact us",
    footer: "Tunisian Civil Engineering Club",
    footerText: "Together, building the future of civil engineering.",
    useful: "Useful links",
    home: "Home",
    about: "About",
    departments: "Departments",
    rights: "All rights reserved.",
    location: "Location to be confirmed",
    availabilityUnknown: "Availability not refreshed",
  },
  ar: {
    back: "العودة إلى الصفحة الرئيسية",
    eyebrow: "الأنشطة والفعاليات",
    title: "نتعلم ونتواصل،",
    accent: "ونبني المستقبل معاً.",
    intro: "اكتشف فعاليات النادي التونسي للهندسة المدنية: الدورات التدريبية والمؤتمرات والزيارات الفنية واللقاءات المهنية.",
    explore: "اكتشف الأنشطة",
    overview: "تجربة النادي",
    overviewTitle: "تجارب تساهم في تطوير مهاراتك",
    overviewText: "يشجع النادي على تبادل المعرفة والتواصل بين الطلبة والخريجين والمهنيين من خلال أنشطة متنوعة.",
    types: "أنواع أنشطتنا",
    typesText: "تجارب متنوعة تستجيب لاحتياجات مجتمع الهندسة المدنية.",
    categories: ["التكوين وورشات العمل", "المؤتمرات والندوات", "الزيارات الفنية", "اللقاءات المهنية"],
    upcoming: "البرنامج",
    upcomingText: "تابع الأنشطة القادمة التي يعلن عنها النادي.",
    past: "أنشطتنا السابقة",
    pastText: "اكتشف الأنشطة التي نظمها النادي.",
    empty: "لا توجد فعاليات معلنة حالياً.",
    pastEmpty: "لا توجد أنشطة سابقة منشورة حالياً.",
    loading: "جارٍ تحميل الفعاليات…",
    error: "تعذر تحميل الفعاليات.",
    retry: "إعادة المحاولة",
    details: "التفاصيل",
    register: "التسجيل",
    online: "عن بعد",
    places: "مشارك",
    available: "مقاعد متاحة",
    waitlist: "في قائمة الانتظار",
    full: "اكتمل العدد",
    closed: "التسجيل مغلق",
    waitlistOpen: "قائمة الانتظار مفتوحة",
    unlimited: "طاقة استيعابية غير محدودة",
    community: "مجتمع متفاعل",
    participate: "هل ترغب في المشاركة في أنشطتنا القادمة؟",
    participateText: "انضم إلى مجتمع النادي لتبقى على اطلاع بالدورات والزيارات واللقاءات القادمة.",
    join: "انضم إلى النادي",
    contact: "اتصل بنا",
    footer: "النادي التونسي للهندسة المدنية",
    footerText: "معاً نبني مستقبل الهندسة المدنية.",
    useful: "روابط مفيدة",
    home: "الرئيسية",
    about: "من نحن",
    departments: "الأقسام",
    rights: "جميع الحقوق محفوظة.",
    location: "سيتم تحديد المكان",
    availabilityUnknown: "لم يتم تحديث المقاعد المتاحة",
  },
};

const icons = [GraduationCap, Presentation, Building2, Users];

function dateLabel(value: string, lang: string) {
  return new Intl.DateTimeFormat(
    lang === "ar" ? "ar-TN" : lang === "en" ? "en-GB" : "fr-TN",
    {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Africa/Tunis",
    },
  ).format(new Date(value));
}

export default function EventsPage() {
  const { language } = useLanguage();
  const lang = language === "en" || language === "ar" ? language : "fr";
  const t = copy[lang];
  const rtl = lang === "ar";
  const supabase = useMemo(() => createClient(), []);

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [availability, setAvailability] = useState<Record<string, Availability>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    // `now` intentionally starts as `null` so the server and the first
    // client render match; it's only safe to read the real clock once we're
    // mounted. Deferring the update to a microtask keeps it out of the
    // effect's synchronous render pass.
    void Promise.resolve().then(() => setNow(Date.now()));
  }, []);

  const load = useCallback(async (background = false) => {
    if (background) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setLoadError(false);

    try {
      const [eventResult, categoryResult, statsResult] = await Promise.all([
        supabase
          .from("events")
          .select("*")
          .eq("status", "published")
          .order("start_date", { ascending: true }),
        supabase.from("event_categories").select("*").order("name_fr"),
        supabase.rpc("get_public_event_registration_stats"),
      ]);

      if (eventResult.error || categoryResult.error) {
        console.error(
          "CTGC events loading:",
          eventResult.error,
          categoryResult.error,
        );
        setLoadError(true);
        return;
      }

      setEvents((eventResult.data ?? []) as EventRecord[]);
      setCategories((categoryResult.data ?? []) as Category[]);

      if (statsResult.error) {
        console.error("Event availability loading:", statsResult.error);
        setAvailability({});
      } else {
        const map: Record<string, Availability> = {};

        for (const row of (statsResult.data ?? []) as Availability[]) {
          map[row.event_id] = row;
        }

        setAvailability(map);
      }
    } catch (error) {
      console.error("Unexpected CTGC events loading error:", error);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [supabase]);

  useEffect(() => {
    // `load` sets loading/refreshing/error state before its first `await`.
    // Running it from a microtask keeps those updates out of the effect's
    // synchronous render pass.
    void Promise.resolve().then(() => load());
  }, [load]);

  const upcoming =
    now === null
      ? events
      : events.filter((event) => new Date(event.end_date).getTime() >= now);

  const past =
    now === null
      ? []
      : events
          .filter((event) => new Date(event.end_date).getTime() < now)
          .reverse();

  function title(event: EventRecord) {
    return lang === "fr"
      ? event.title_fr
      : event.title_en || event.title_fr;
  }

  function description(event: EventRecord) {
    return lang === "fr"
      ? event.description_fr
      : event.description_en || event.description_fr;
  }

  function location(event: EventRecord) {
    if (event.is_online) return t.online;

    return lang === "fr"
      ? event.location_fr || t.location
      : event.location_en || event.location_fr || t.location;
  }

  function categoryName(event: EventRecord) {
    const category = categories.find((item) => item.id === event.category_id);

    return category
      ? lang === "fr"
        ? category.name_fr
        : category.name_en || category.name_fr
      : "";
  }

  function registrationIsOpen(event: EventRecord) {
    return (
      now !== null &&
      event.status === "published" &&
      (!event.registration_open_at ||
        new Date(event.registration_open_at).getTime() <= now) &&
      (!event.registration_close_at ||
        new Date(event.registration_close_at).getTime() >= now) &&
      new Date(event.end_date).getTime() >= now
    );
  }

  function EventCard({ event }: { event: EventRecord }) {
    const stats = availability[event.id];
    const open = registrationIsOpen(event);
    const limited = event.capacity !== null;
    const remaining = stats?.spots_remaining ?? null;

    // Missing statistics must never be interpreted as a full event.
    const full =
      limited &&
      stats !== undefined &&
      remaining !== null &&
      remaining <= 0;

    const statusLabel = !open
      ? t.closed
      : full
        ? t.waitlistOpen
        : t.register;

    return (
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
        {event.cover_image_url ? (
          <div className="h-52 overflow-hidden bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={event.cover_image_url}
              alt={title(event)}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-36 items-center justify-center bg-[#10233F] text-[#D6AD55]">
            <CalendarDays size={42} strokeWidth={1.4} />
          </div>
        )}

        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            {categoryName(event) && (
              <span className="rounded-full bg-[#F8F3E8] px-3 py-1 text-[#94702B]">
                {categoryName(event)}
              </span>
            )}

            <span
              className={`rounded-full px-3 py-1 ${
                open && !full
                  ? "bg-emerald-50 text-emerald-700"
                  : open && full
                    ? "bg-amber-50 text-amber-800"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {statusLabel}
            </span>
          </div>

          <h3 className="mt-4 text-xl font-extrabold text-[#10233F]">
            {title(event)}
          </h3>

          {description(event) && (
            <p className="mt-3 line-clamp-3 text-sm leading-7 text-slate-600">
              {description(event)}
            </p>
          )}

          <div className="mt-5 space-y-2 text-sm text-slate-600">
            <p className="flex items-center gap-2">
              <CalendarDays size={16} className="shrink-0 text-[#B68D38]" />
              {dateLabel(event.start_date, lang)}
            </p>

            <p className="flex items-center gap-2">
              <Clock size={16} className="shrink-0 text-[#B68D38]" />
              {dateLabel(event.end_date, lang)}
            </p>

            <p className="flex items-center gap-2">
              <MapPin size={16} className="shrink-0 text-[#B68D38]" />
              {location(event)}
            </p>

            {limited ? (
              <>
                <p className="flex items-center gap-2">
                  <Users size={16} className="shrink-0 text-[#B68D38]" />
                  {stats
                    ? `${stats.confirmed_count} / ${event.capacity} ${t.places}`
                    : `${event.capacity} ${t.places}`}
                </p>

                {stats && remaining !== null ? (
                  <p
                    className={`text-xs font-semibold ${
                      remaining === 0
                        ? "text-amber-700"
                        : "text-emerald-700"
                    }`}
                  >
                    {remaining > 0
                      ? `${remaining} ${t.available}`
                      : t.full}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400">
                    {t.availabilityUnknown}
                  </p>
                )}
              </>
            ) : (
              <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Users size={15} className="text-[#B68D38]" />
                {t.unlimited}
              </p>
            )}

            {!!stats?.waitlisted_count && (
              <p className="text-xs font-semibold text-amber-700">
                {stats.waitlisted_count} {t.waitlist}
              </p>
            )}
          </div>

          <Link
            href={`/events/${encodeURIComponent(event.slug)}`}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#10233F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#C49A42] hover:text-[#10233F]"
          >
            {t.details}
            {rtl ? <ArrowLeft size={17} /> : <ArrowRight size={17} />}
          </Link>
        </div>
      </article>
    );
  }

  return (
    <main
      dir={rtl ? "rtl" : "ltr"}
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
              className="hidden items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#C49A42] sm:flex"
            >
              {rtl ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
              {t.back}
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
              {t.eyebrow}
            </p>
            <h1 className="text-4xl font-black leading-tight sm:text-5xl lg:text-7xl">
              {t.title}
              <span className="block text-[#D6AD55]">{t.accent}</span>
            </h1>
            <p className="mt-8 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
              {t.intro}
            </p>
            <a
              href="#activity-types"
              className="mt-10 inline-flex items-center gap-3 rounded-md bg-[#D6AD55] px-7 py-4 text-sm font-extrabold text-[#10233F] hover:bg-white"
            >
              {t.explore}
              {rtl ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
            </a>
          </div>
        </div>
      </section>

      <section className="px-5 py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
              {t.overview}
            </p>
            <h2 className="text-3xl font-black leading-tight text-[#10233F] sm:text-4xl">
              {t.overviewTitle}
            </h2>
          </div>
          <p className="text-base leading-8 text-slate-600">
            {t.overviewText}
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
              {t.types}
            </p>
            <p className="text-base leading-7 text-slate-500">
              {t.typesText}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {t.categories.map((category, index) => {
              const Icon = icons[index];

              return (
                <article
                  key={category}
                  className="group rounded-xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#D6AD55] hover:shadow-xl"
                >
                  <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-lg bg-[#10233F] text-[#D6AD55] group-hover:bg-[#D6AD55] group-hover:text-[#10233F]">
                    <Icon size={26} />
                  </div>
                  <h3 className="text-lg font-extrabold text-[#10233F]">
                    {category}
                  </h3>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="upcoming-events"
        className="scroll-mt-24 px-5 py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
                {t.upcoming}
              </p>
              <h2 className="text-3xl font-black text-[#10233F] sm:text-4xl">
                {t.upcoming}
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-slate-500">
                {t.upcomingText}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void load(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#10233F] transition hover:border-[#D6AD55] disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              {t.retry}
            </button>
          </div>

          {loading ? (
            <div className="rounded-xl border p-12 text-center text-slate-500">
              <Loader2 className="mx-auto animate-spin" />
              <p className="mt-3">{t.loading}</p>
            </div>
          ) : loadError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
              <p>{t.error}</p>
              <button
                onClick={() => void load()}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2 text-sm font-bold"
              >
                <RefreshCw size={15} />
                {t.retry}
              </button>
            </div>
          ) : upcoming.length ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {upcoming.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#10233F] text-[#D6AD55]">
                <CalendarCheck size={30} />
              </div>
              <h3 className="mt-6 text-xl font-extrabold text-[#10233F]">
                {t.empty}
              </h3>
            </div>
          )}
        </div>
      </section>

      <section className="bg-slate-50 px-5 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
              CTGC
            </p>
            <h2 className="text-3xl font-black text-[#10233F] sm:text-4xl">
              {t.past}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-500">
              {t.pastText}
            </p>
          </div>

          {past.length ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {past.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
              <CalendarDays size={28} className="text-[#10233F]" />
              <p className="mt-5 text-sm font-semibold text-slate-500">
                {t.pastEmpty}
              </p>
            </div>
          )}

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {[
              {
                key: "events",
                label:
                  lang === "fr"
                    ? "Galerie des événements"
                    : lang === "ar"
                      ? "معرض الفعاليات"
                      : "Event gallery",
              },
              {
                key: "training",
                label:
                  lang === "fr"
                    ? "Galerie des formations"
                    : lang === "ar"
                      ? "معرض التدريبات"
                      : "Training gallery",
              },
              {
                key: "site_visits",
                label:
                  lang === "fr"
                    ? "Galerie des visites de chantiers"
                    : lang === "ar"
                      ? "معرض الزيارات الميدانية"
                      : "Site visit gallery",
              },
            ].map((item) => (
              <Link
                key={item.key}
                href={`/media?category=${item.key}`}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D6AD55]/60 bg-white px-4 py-3 text-sm font-bold text-[#10233F] hover:bg-[#F8F3E8]"
              >
                {item.label}
                <ArrowUpRight size={16} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#10233F] px-5 py-20 text-white lg:py-24">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.2em] text-[#D6AD55]">
              {t.community}
            </p>
            <h2 className="text-3xl font-black leading-tight sm:text-4xl">
              {t.participate}
            </h2>
            <p className="mt-5 max-w-xl text-base leading-8 text-slate-300">
              {t.participateText}
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <Link
              href="/recruitment"
              className="inline-flex items-center gap-3 rounded-md bg-[#D6AD55] px-6 py-4 text-sm font-extrabold text-[#10233F] hover:bg-white"
            >
              {t.join}
              <ArrowUpRight size={18} />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center rounded-md border border-white/30 px-6 py-4 text-sm font-bold text-white hover:border-[#D6AD55] hover:text-[#D6AD55]"
            >
              {t.contact}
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
              {t.footerText}
            </p>
          </div>

          <div>
            <h3 className="mb-5 text-sm font-extrabold text-[#D6AD55]">
              {t.useful}
            </h3>
            <div className="flex flex-wrap gap-x-7 gap-y-4 text-sm text-slate-300">
              <Link href="/">{t.home}</Link>
              <Link href="/about">{t.about}</Link>
              <Link href="/departments">{t.departments}</Link>
              <Link href="/contact">{t.contact}</Link>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 pt-6 text-xs text-slate-500">
          © 2026 {t.footer}. {t.rights}
        </div>
      </footer>
    </main>
  );
}
