
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock3,
  GraduationCap,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const EMAIL = "clubtunisiengeniecivil@gmail.com";

type Language = "fr" | "en" | "ar";

type Course = {
  id: string;
  title_fr: string;
  title_en: string;
  title_ar: string | null;
  slug: string;
  description_fr: string | null;
  description_en: string | null;
  description_ar: string | null;
  cover_image_url: string | null;
  difficulty_level: "beginner" | "intermediate" | "advanced";
  access_level: "free" | "members" | "premium";
  estimated_duration_minutes: number;
  category: {
    name_fr: string;
    name_en: string;
    name_ar: string | null;
  } | null;
};


type AcademyCourseRow = Omit<Course, "category"> & {
  category:
    | Course["category"]
    | NonNullable<Course["category"]>[];
};

type AcademyCoursesQuery = {
  select: (columns: string) => AcademyCoursesQuery;
  eq: (column: "slug" | "status", value: string) => AcademyCoursesQuery;
  maybeSingle: () => Promise<{
    data: AcademyCourseRow | null;
    error: unknown;
  }>;
};

type AcademyCourseClient = {
  from: (table: "academy_courses") => AcademyCoursesQuery;
};
const translations = {
  fr: {
    back: "Retour aux formations",
    loading: "Chargement de la formation...",
    errorTitle: "Formation introuvable",
    errorText:
      "Cette formation n'existe pas, n'est pas publiÃ©e ou n'est plus disponible.",
    backButton: "Retour Ã  CTGC Academy",
    academy: "CTGC ACADEMY",
    level: "Niveau",
    duration: "DurÃ©e estimÃ©e",
    access: "AccÃ¨s",
    free: "Gratuit",
    members: "RÃ©servÃ© aux membres",
    premium: "Premium",
    beginner: "DÃ©butant",
    intermediate: "IntermÃ©diaire",
    advanced: "AvancÃ©",
    minutes: "min",
    hours: "h",
    about: "Ã€ propos de cette formation",
    contentTitle: "Contenu pÃ©dagogique",
    contentText:
      "Les supports et les leÃ§ons de cette formation seront mis Ã  disposition dans cet espace lorsqu'ils seront publiÃ©s par l'Ã©quipe CTGC Academy.",
    accessTitle: "ModalitÃ©s d'accÃ¨s",
    accessText:
      "Cette formation est identifiÃ©e comme une formation Ã  accÃ¨s rÃ©servÃ©. Les modalitÃ©s d'accÃ¨s et d'inscription seront prÃ©cisÃ©es par CTGC.",
    contact: "Contacter CTGC",
    footer:
      "Club Tunisien du GÃ©nie Civil â€” Construire ensemble l'avenir du gÃ©nie civil.",
  },
  en: {
    back: "Back to courses",
    loading: "Loading course...",
    errorTitle: "Course not found",
    errorText:
      "This course does not exist, has not been published, or is no longer available.",
    backButton: "Back to CTGC Academy",
    academy: "CTGC ACADEMY",
    level: "Level",
    duration: "Estimated duration",
    access: "Access",
    free: "Free",
    members: "Members only",
    premium: "Premium",
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
    minutes: "min",
    hours: "h",
    about: "About this course",
    contentTitle: "Learning content",
    contentText:
      "Learning materials and lessons will be made available here when published by the CTGC Academy team.",
    accessTitle: "Access information",
    accessText:
      "This course is marked as restricted access. CTGC will communicate the applicable access and registration requirements.",
    contact: "Contact CTGC",
    footer:
      "Tunisian Civil Engineering Club â€” Building the future of civil engineering together.",
  },
  ar: {
    back: "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø§Ù„Ø¯ÙˆØ±Ø§Øª",
    loading: "Ø¬Ø§Ø±Ù ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø¯ÙˆØ±Ø©...",
    errorTitle: "Ø§Ù„Ø¯ÙˆØ±Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©",
    errorText: "Ù‡Ø°Ù‡ Ø§Ù„Ø¯ÙˆØ±Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø© Ø£Ùˆ Ù„Ù… ÙŠØªÙ… Ù†Ø´Ø±Ù‡Ø§ Ø£Ùˆ Ù„Ù… ØªØ¹Ø¯ Ù…ØªØ§Ø­Ø©.",
    backButton: "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ© Ø§Ù„Ù†Ø§Ø¯ÙŠ",
    academy: "Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ© Ø§Ù„Ù†Ø§Ø¯ÙŠ",
    level: "Ø§Ù„Ù…Ø³ØªÙˆÙ‰",
    duration: "Ø§Ù„Ù…Ø¯Ø© Ø§Ù„ØªÙ‚Ø¯ÙŠØ±ÙŠØ©",
    access: "Ù†ÙˆØ¹ Ø§Ù„ÙˆØµÙˆÙ„",
    free: "Ù…Ø¬Ø§Ù†ÙŠØ©",
    members: "Ù„Ù„Ø£Ø¹Ø¶Ø§Ø¡ ÙÙ‚Ø·",
    premium: "Ù…Ù…ÙŠØ²Ø©",
    beginner: "Ù…Ø¨ØªØ¯Ø¦",
    intermediate: "Ù…ØªÙˆØ³Ø·",
    advanced: "Ù…ØªÙ‚Ø¯Ù…",
    minutes: "Ø¯Ù‚ÙŠÙ‚Ø©",
    hours: "Ø³Ø§Ø¹Ø©",
    about: "Ø­ÙˆÙ„ Ù‡Ø°Ù‡ Ø§Ù„Ø¯ÙˆØ±Ø©",
    contentTitle: "Ø§Ù„Ù…Ø­ØªÙˆÙ‰ Ø§Ù„ØªØ¹Ù„ÙŠÙ…ÙŠ",
    contentText:
      "Ø³ÙŠØªÙ… ØªÙˆÙÙŠØ± Ø§Ù„Ø¯Ø±ÙˆØ³ ÙˆØ§Ù„Ù…ÙˆØ§Ø¯ Ø§Ù„ØªØ¹Ù„ÙŠÙ…ÙŠØ© ÙÙŠ Ù‡Ø°Ø§ Ø§Ù„Ù‚Ø³Ù… Ø¹Ù†Ø¯ Ù†Ø´Ø±Ù‡Ø§ Ù…Ù† Ù‚Ø¨Ù„ ÙØ±ÙŠÙ‚ Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ© Ø§Ù„Ù†Ø§Ø¯ÙŠ.",
    accessTitle: "Ø´Ø±ÙˆØ· Ø§Ù„ÙˆØµÙˆÙ„",
    accessText:
      "ØªÙ… ØªØµÙ†ÙŠÙ Ù‡Ø°Ù‡ Ø§Ù„Ø¯ÙˆØ±Ø© Ø¶Ù…Ù† Ø§Ù„Ø¯ÙˆØ±Ø§Øª Ø°Ø§Øª Ø§Ù„ÙˆØµÙˆÙ„ Ø§Ù„Ù…Ø­Ø¯ÙˆØ¯. Ø³ÙŠØ¹Ù„Ù† Ø§Ù„Ù†Ø§Ø¯ÙŠ Ø¹Ù† Ø´Ø±ÙˆØ· Ø§Ù„ÙˆØµÙˆÙ„ ÙˆØ§Ù„ØªØ³Ø¬ÙŠÙ„.",
    contact: "Ø§ØªØµÙ„ Ø¨Ø§Ù„Ù†Ø§Ø¯ÙŠ",
    footer:
      "Ø§Ù„Ù†Ø§Ø¯ÙŠ Ø§Ù„ØªÙˆÙ†Ø³ÙŠ Ù„Ù„Ù‡Ù†Ø¯Ø³Ø© Ø§Ù„Ù…Ø¯Ù†ÙŠØ© â€” Ù†Ø¨Ù†ÙŠ Ù…Ø¹Ø§Ù‹ Ù…Ø³ØªÙ‚Ø¨Ù„ Ø§Ù„Ù‡Ù†Ø¯Ø³Ø© Ø§Ù„Ù…Ø¯Ù†ÙŠØ©.",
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

type AcademyCourseClientProps = {
  slug: string;
};

export default function AcademyCourseClient({
  slug,
}: AcademyCourseClientProps) {
  const { language } = useLanguage();

  const lang: Language =
    language === "en" || language === "ar" ? language : "fr";

  const t = translations[lang];
  const isRTL = lang === "ar";
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadCourse() {
      setLoading(true);
      setError(false);
      setCourse(null);

      try {
        const supabase = createClient();

        const academyClient = supabase as unknown as AcademyCourseClient;

        const { data, error: queryError } = await academyClient
          .from("academy_courses")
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
          .eq("slug", slug)
          .eq("status", "published")
          .maybeSingle();

        if (queryError) throw queryError;

        if (!cancelled) {
          const normalized = data
            ? {
                ...data,
                category: Array.isArray(data.category)
                  ? data.category[0] ?? null
                  : data.category ?? null,
              }
            : null;

          setCourse(normalized as Course | null);
        }
      } catch (queryError) {
        console.error(
          "CTGC Academy course detail loading error:",
          getErrorDetails(queryError)
        );

        if (!cancelled) {
          setError(true);
          setCourse(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCourse();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  function localizedTitle(item: Course) {
    if (lang === "ar") return item.title_ar || item.title_fr;
    if (lang === "en") return item.title_en || item.title_fr;
    return item.title_fr;
  }

  function localizedDescription(item: Course) {
    if (lang === "ar") {
      return item.description_ar || item.description_fr || "";
    }

    if (lang === "en") {
      return item.description_en || item.description_fr || "";
    }

    return item.description_fr || "";
  }

  function localizedCategory(item: Course) {
    if (!item.category) return null;

    if (lang === "ar") {
      return item.category.name_ar || item.category.name_fr;
    }

    if (lang === "en") {
      return item.category.name_en || item.category.name_fr;
    }

    return item.category.name_fr;
  }

  function durationLabel(minutes: number) {
    if (!minutes || minutes <= 0) return "â€”";
    if (minutes < 60) return `${minutes} ${t.minutes}`;

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return remaining
      ? `${hours} ${t.hours} ${remaining} ${t.minutes}`
      : `${hours} ${t.hours}`;
  }

  const levelLabels = {
    beginner: t.beginner,
    intermediate: t.intermediate,
    advanced: t.advanced,
  };

  const accessLabels = {
    free: t.free,
    members: t.members,
    premium: t.premium,
  };

  return (
    <main
      dir={isRTL ? "rtl" : "ltr"}
      className="min-h-screen bg-white text-slate-900"
    >
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC"
              width={46}
              height={46}
              className="h-11 w-11 object-contain"
            />

            <div>
              <p className="text-sm font-black tracking-wide text-[#10284A]">
                CTGC
              </p>
              <p className="text-[10px] font-semibold tracking-wider text-slate-500">
                {t.academy}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />

            <Link
              href="/academy"
              className="hidden items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#B58A3B] sm:flex"
            >
              <BackArrow size={16} />
              {t.back}
            </Link>
          </div>
        </div>
      </header>

      {loading ? (
        <section className="mx-auto flex min-h-[65vh] max-w-7xl flex-col items-center justify-center px-5 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-[#B58A3B]" />
          <p className="mt-5 text-sm text-slate-600">{t.loading}</p>
        </section>
      ) : error || !course ? (
        <section className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-5 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#10284A] text-[#D4AD61]">
            <BookOpen size={30} />
          </div>

          <h1 className="mt-7 text-3xl font-black text-[#10284A]">
            {t.errorTitle}
          </h1>

          <p className="mt-4 leading-7 text-slate-600">{t.errorText}</p>

          <Link
            href="/academy"
            className="mt-8 inline-flex items-center gap-3 rounded-lg bg-[#10284A] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#1B3B64]"
          >
            <BackArrow size={17} />
            {t.backButton}
          </Link>
        </section>
      ) : (
        <>
          <section className="relative overflow-hidden bg-[#10284A] text-white">
            <div className="absolute -right-24 -top-28 h-96 w-96 rounded-full border border-white/10" />

            <div className="relative mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
              <Link
                href="/academy"
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 transition hover:text-[#D4AD61]"
              >
                <BackArrow size={16} />
                {t.back}
              </Link>

              <div className="mt-10 max-w-4xl">
                <p className="text-xs font-bold tracking-[0.22em] text-[#D4AD61]">
                  {t.academy}
                </p>

                {localizedCategory(course) && (
                  <p className="mt-5 text-sm font-semibold text-[#E1BD70]">
                    {localizedCategory(course)}
                  </p>
                )}

                <h1 className="mt-4 text-4xl font-black leading-tight sm:text-5xl lg:text-6xl">
                  {localizedTitle(course)}
                </h1>

                {localizedDescription(course) && (
                  <p className="mt-7 max-w-3xl text-base leading-8 text-slate-300 sm:text-lg">
                    {localizedDescription(course)}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[1fr_340px] lg:px-8 lg:py-20">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-[#B58A3B]">
                {t.about}
              </p>

              <h2 className="mt-4 text-2xl font-black text-[#10284A]">
                {localizedTitle(course)}
              </h2>

              <p className="mt-5 leading-8 text-slate-600">
                {localizedDescription(course) ||
                  (lang === "ar"
                    ? "Ø³ÙŠØªÙ… Ù†Ø´Ø± ØªÙØ§ØµÙŠÙ„ Ù‡Ø°Ù‡ Ø§Ù„Ø¯ÙˆØ±Ø© Ù‚Ø±ÙŠØ¨Ø§Ù‹."
                    : lang === "en"
                      ? "More information about this course will be published soon."
                      : "Les dÃ©tails de cette formation seront publiÃ©s prochainement.")}
              </p>

              <div className="mt-10 rounded-2xl border border-[#D9C9A7] bg-[#F5F2EB] p-7">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#10284A] text-[#D4AD61]">
                    {course.access_level === "free" ? (
                      <BookOpen size={24} />
                    ) : (
                      <LockKeyhole size={24} />
                    )}
                  </div>

                  <div>
                    <h3 className="font-extrabold text-[#10284A]">
                      {course.access_level === "free"
                        ? t.contentTitle
                        : t.accessTitle}
                    </h3>

                    <p className="mt-2 text-sm leading-7 text-slate-600">
                      {course.access_level === "free"
                        ? t.contentText
                        : t.accessText}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <aside className="h-fit overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {course.cover_image_url ? (
                <div
                  className="h-48 bg-cover bg-center"
                  style={{
                    backgroundImage: `url("${course.cover_image_url}")`,
                  }}
                  role="img"
                  aria-label={localizedTitle(course)}
                />
              ) : (
                <div className="flex h-48 items-center justify-center bg-gradient-to-br from-[#10284A] to-[#25496F] text-[#D4AD61]">
                  <GraduationCap size={64} />
                </div>
              )}

              <div className="space-y-5 p-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {t.level}
                  </p>

                  <p className="mt-1 font-bold text-[#10284A]">
                    {levelLabels[course.difficulty_level]}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {t.duration}
                  </p>

                  <p className="mt-1 flex items-center gap-2 font-bold text-[#10284A]">
                    <Clock3 size={17} className="text-[#B58A3B]" />
                    {durationLabel(course.estimated_duration_minutes)}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {t.access}
                  </p>

                  <p className="mt-1 font-bold text-[#10284A]">
                    {accessLabels[course.access_level]}
                  </p>
                </div>

                <Link
                  href={`mailto:${EMAIL}?subject=${encodeURIComponent(
                    `${
                      lang === "fr"
                        ? "Demande d'information"
                        : lang === "en"
                          ? "Course information request"
                          : "Ø·Ù„Ø¨ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø­ÙˆÙ„ Ø§Ù„Ø¯ÙˆØ±Ø©"
                    } - ${localizedTitle(course)}`
                  )}`}
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#10284A] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#1B3B64]"
                >
                  <Mail size={17} />
                  {t.contact}
                </Link>
              </div>
            </aside>
          </section>
        </>
      )}

      <footer className="bg-[#0A1B32] px-5 py-8 text-center text-xs leading-6 text-slate-400">
        <Link href="/" className="font-black tracking-widest text-white">
          CTGC
        </Link>
        <p className="mt-3">{t.footer}</p>
      </footer>
    </main>
  );
}

