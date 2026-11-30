
"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

type EventRecord = {
  id: string;
  title_fr: string;
  title_en: string;
  description_fr: string | null;
  description_en: string | null;
  slug: string;
  cover_image_url: string | null;
  location_fr: string | null;
  location_en: string | null;
  is_online: boolean;
  meeting_url: string | null;
  start_date: string;
  end_date: string;
  timezone: string | null;
  capacity: number | null;
  registration_open_at: string | null;
  registration_close_at: string | null;
  status: string;
};

type Availability = {
  event_id: string;
  confirmed_count: number;
  waitlisted_count: number;
  spots_remaining: number | null;
};

type RegistrationResponse = {
  success: boolean;
  code: string;
  status?: "confirmed" | "waitlisted";
  registration_id?: string;
  waitlist_position?: number | null;
};

const text = {
  fr: {
    back: "Tous les événements",
    register: "Inscription à l'événement",
    name: "Nom complet",
    email: "Adresse e-mail",
    phone: "Téléphone",
    institution: "Établissement / Organisation",
    submit: "Envoyer mon inscription",
    submitting: "Envoi en cours…",
    success: "Votre inscription est confirmée.",
    waitlisted: "L'événement est complet. Vous êtes inscrit sur la liste d'attente.",
    waitlistPosition: "Votre position sur la liste d'attente",
    successDetail: "Conservez cette confirmation. Les informations complémentaires vous seront communiquées par e-mail si nécessaire.",
    error: "L'inscription n'a pas pu être enregistrée.",
    closed: "Les inscriptions pour cet événement ne sont pas ouvertes actuellement.",
    loading: "Chargement de l'événement…",
    notFound: "Événement introuvable ou non publié.",
    required: "Veuillez remplir les champs obligatoires.",
    online: "Événement en ligne",
    location: "Lieu à confirmer",
    start: "Début",
    end: "Fin",
    capacity: "Capacité",
    available: "places disponibles",
    waiting: "sur liste d'attente",
    full: "Complet",
    unlimited: "Capacité non limitée",
    notes: "Si l'événement est complet, votre demande sera ajoutée à la liste d'attente. Une place sera attribuée automatiquement en cas de désistement.",
    retry: "Réessayer",
    duplicate: "Vous êtes déjà inscrit à cet événement.",
    unavailable: "Cet événement n'est plus disponible.",
    closedCode: "La période d'inscription est terminée.",
    invalid: "Veuillez vérifier les informations saisies.",
    tooLong: "Certaines informations dépassent la longueur autorisée.",
    waitlistOpen: "Les inscriptions restent ouvertes sur liste d'attente.",
    refresh: "Actualiser les disponibilités",
    places: "participants confirmés",
  },
  en: {
    back: "All events",
    register: "Event registration",
    name: "Full name",
    email: "Email address",
    phone: "Phone",
    institution: "Institution / Organization",
    submit: "Submit registration",
    submitting: "Submitting…",
    success: "Your registration is confirmed.",
    waitlisted: "This event is full. You have been added to the waiting list.",
    waitlistPosition: "Your waiting-list position",
    successDetail: "Keep this confirmation. Further information will be sent by email if necessary.",
    error: "Your registration could not be submitted.",
    closed: "Registration for this event is currently closed.",
    loading: "Loading event…",
    notFound: "Event not found or not published.",
    required: "Please complete the required fields.",
    online: "Online event",
    location: "Location to be confirmed",
    start: "Starts",
    end: "Ends",
    capacity: "Capacity",
    available: "places available",
    waiting: "waitlisted",
    full: "Full",
    unlimited: "Unlimited capacity",
    notes: "If the event is full, your request will be added to the waiting list. A place will be assigned automatically if someone cancels.",
    retry: "Retry",
    duplicate: "You are already registered for this event.",
    unavailable: "This event is no longer available.",
    closedCode: "The registration period has ended.",
    invalid: "Please check the information you entered.",
    tooLong: "Some information exceeds the permitted length.",
    waitlistOpen: "Registration remains open for the waiting list.",
    refresh: "Refresh availability",
    places: "confirmed participants",
  },
  ar: {
    back: "جميع الفعاليات",
    register: "التسجيل في الفعالية",
    name: "الاسم الكامل",
    email: "البريد الإلكتروني",
    phone: "الهاتف",
    institution: "المؤسسة / المنظمة",
    submit: "إرسال التسجيل",
    submitting: "جارٍ الإرسال…",
    success: "تم تأكيد تسجيلك.",
    waitlisted: "اكتمل عدد المشاركين. تمت إضافتك إلى قائمة الانتظار.",
    waitlistPosition: "ترتيبك في قائمة الانتظار",
    successDetail: "احتفظ بتأكيد التسجيل. ستصلك معلومات إضافية عبر البريد الإلكتروني عند الحاجة.",
    error: "تعذر إرسال التسجيل.",
    closed: "التسجيل في هذه الفعالية غير متاح حالياً.",
    loading: "جارٍ تحميل الفعالية…",
    notFound: "الفعالية غير موجودة أو غير منشورة.",
    required: "يرجى ملء الحقول المطلوبة.",
    online: "فعالية عبر الإنترنت",
    location: "سيتم تحديد المكان",
    start: "البداية",
    end: "النهاية",
    capacity: "الطاقة الاستيعابية",
    available: "مقاعد متاحة",
    waiting: "في قائمة الانتظار",
    full: "اكتمل العدد",
    unlimited: "طاقة استيعابية غير محدودة",
    notes: "إذا اكتمل العدد، ستتم إضافتك إلى قائمة الانتظار. سيتم تأكيد المقعد تلقائياً عند توفره.",
    retry: "إعادة المحاولة",
    duplicate: "أنت مسجل بالفعل في هذه الفعالية.",
    unavailable: "هذه الفعالية لم تعد متاحة.",
    closedCode: "انتهت فترة التسجيل.",
    invalid: "يرجى التحقق من المعلومات المدخلة.",
    tooLong: "بعض المعلومات تتجاوز الحد المسموح به.",
    waitlistOpen: "لا يزال التسجيل متاحاً عبر قائمة الانتظار.",
    refresh: "تحديث المقاعد المتاحة",
    places: "المشاركون المؤكدون",
  },
};

function formatDate(value: string, lang: string) {
  return new Intl.DateTimeFormat(
    lang === "ar" ? "ar-TN" : lang === "en" ? "en-GB" : "fr-TN",
    {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: "Africa/Tunis",
    },
  ).format(new Date(value));
}

function EventDetailContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const { language } = useLanguage();
  const lang = language === "en" || language === "ar" ? language : "fr";
  const t = text[lang];
  const rtl = lang === "ar";
  const supabase = useMemo(() => createClient(), []);

  const [event, setEvent] = useState<EventRecord | null>(null);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [waitlisted, setWaitlisted] = useState(false);
  const [waitlistPosition, setWaitlistPosition] = useState<number | null>(null);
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

    try {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

      if (error || !data) {
        console.error("Event detail loading:", error);
        setEvent(null);
        setAvailability(null);
        return;
      }

      const eventData = data as EventRecord;
      setEvent(eventData);

      const { data: stats, error: statsError } = await supabase.rpc(
        "get_public_event_registration_stats",
      );

      if (statsError) {
        console.error("Event availability:", statsError);
        setAvailability(null);
      } else {
        const row = (stats as Availability[] | null)?.find(
          (item) => item.event_id === eventData.id,
        );
        setAvailability(row ?? null);
      }
    } catch (error) {
      console.error("Event loading error:", error);
      setEvent(null);
      setAvailability(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [slug, supabase]);

  useEffect(() => {
    // `load` sets loading/refreshing state before its first `await`. Running
    // it from a microtask keeps those updates out of the effect's
    // synchronous render pass.
    void Promise.resolve().then(() => load());
  }, [load]);

  const registrationOpen =
    now !== null &&
    event !== null &&
    event.status === "published" &&
    (!event.registration_open_at ||
      new Date(event.registration_open_at).getTime() <= now) &&
    (!event.registration_close_at ||
      new Date(event.registration_close_at).getTime() >= now) &&
    new Date(event.end_date).getTime() >= now;

  async function submitRegistration(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!event || !registrationOpen || submitting) return;

    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    const fullName = String(form.get("full_name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const phone = String(form.get("phone") ?? "").trim();
    const institution = String(form.get("institution") ?? "").trim();

    if (!fullName || !email) {
      setMessage(t.required);
      setSuccess(false);
      return;
    }

    setSubmitting(true);
    setMessage("");
    setSuccess(false);
    setWaitlisted(false);
    setWaitlistPosition(null);

    try {
      const { data, error } = await supabase.rpc(
        "submit_event_registration",
        {
          p_event_id: event.id,
          p_full_name: fullName,
          p_email: email,
          p_phone: phone || null,
          p_institution: institution || null,
        },
      );

      if (error) {
        console.error("Registration RPC error:", error);
        setMessage(t.error);
        return;
      }

      const result = data as RegistrationResponse | null;

      if (!result?.success) {
        const errorMessage =
          result?.code === "already_registered"
            ? t.duplicate
            : result?.code === "registration_closed"
              ? t.closedCode
              : result?.code === "event_unavailable"
                ? t.unavailable
                : result?.code === "invalid_input"
                  ? t.invalid
                  : result?.code === "input_too_long"
                    ? t.tooLong
                    : result?.code === "event_full"
                      ? t.waitlistOpen
                      : t.error;

        setMessage(errorMessage);
        return;
      }

      const isWaitlisted = result.status === "waitlisted";

      setWaitlisted(isWaitlisted);
      setWaitlistPosition(result.waitlist_position ?? null);
      setSuccess(true);
      setMessage(isWaitlisted ? t.waitlisted : t.success);
      formElement.reset();

      await load(true);
    } catch (error) {
      console.error("Unexpected registration error:", error);
      setMessage(t.error);
    } finally {
      setSubmitting(false);
    }
  }

  const title = event
    ? lang === "fr"
      ? event.title_fr
      : event.title_en || event.title_fr
    : "";

  const description = event
    ? lang === "fr"
      ? event.description_fr
      : event.description_en || event.description_fr
    : "";

  const location = event
    ? event.is_online
      ? t.online
      : lang === "fr"
        ? event.location_fr || t.location
        : event.location_en || event.location_fr || t.location
    : "";

  const spots = availability?.spots_remaining ?? null;
  const isCapacityLimited =
    event?.capacity !== null && event?.capacity !== undefined;

  const full =
    isCapacityLimited &&
    availability !== null &&
    spots !== null &&
    spots <= 0;

  return (
    <main
      dir={rtl ? "rtl" : "ltr"}
      className="min-h-screen bg-slate-50 text-slate-900"
    >
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#10233F] hover:text-[#B68D38]"
          >
            {rtl ? <ArrowRight size={17} /> : <ArrowLeft size={17} />}
            {t.back}
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10">
        {loading ? (
          <div className="rounded-xl border bg-white p-12 text-center text-slate-500">
            <Loader2 className="mx-auto animate-spin" />
            <p className="mt-3">{t.loading}</p>
          </div>
        ) : !event ? (
          <div className="rounded-xl border bg-white p-12 text-center">
            <AlertCircle className="mx-auto text-slate-400" size={32} />
            <p className="mt-4 font-semibold">{t.notFound}</p>
            <Link
              href="/events"
              className="mt-5 inline-block font-bold text-[#A47C2C]"
            >
              {t.back}
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <article className="overflow-hidden rounded-2xl border bg-white shadow-sm">
              {event.cover_image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={event.cover_image_url}
                  alt={title}
                  className="max-h-[440px] w-full object-cover"
                />
              )}

              <div className="p-6 sm:p-9">
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#B68D38]">
                  CTGC · EVENTS
                </p>

                <h1 className="mt-4 text-3xl font-black leading-tight text-[#10233F] sm:text-4xl">
                  {title}
                </h1>

                {description && (
                  <p className="mt-6 whitespace-pre-line text-base leading-8 text-slate-600">
                    {description}
                  </p>
                )}

                <div className="mt-8 space-y-4 border-t pt-6 text-sm text-slate-600">
                  <p className="flex items-start gap-3">
                    <CalendarDays
                      className="mt-0.5 shrink-0 text-[#B68D38]"
                      size={19}
                    />
                    <span>
                      <strong>{t.start}:</strong>{" "}
                      {formatDate(event.start_date, lang)}
                    </span>
                  </p>

                  <p className="flex items-start gap-3">
                    <Clock
                      className="mt-0.5 shrink-0 text-[#B68D38]"
                      size={19}
                    />
                    <span>
                      <strong>{t.end}:</strong>{" "}
                      {formatDate(event.end_date, lang)}
                    </span>
                  </p>

                  <p className="flex items-start gap-3">
                    <MapPin
                      className="mt-0.5 shrink-0 text-[#B68D38]"
                      size={19}
                    />
                    <span>{location}</span>
                  </p>

                  <div className="flex items-start gap-3">
                    <Users
                      className="mt-0.5 shrink-0 text-[#B68D38]"
                      size={19}
                    />
                    <div className="min-w-0 flex-1">
                      {isCapacityLimited ? (
                        <>
                          <p>
                            <strong>{t.capacity}:</strong>{" "}
                            {availability
                              ? `${availability.confirmed_count} / ${event.capacity}`
                              : `— / ${event.capacity}`}
                          </p>

                          {availability && spots !== null && (
                            <p
                              className={`mt-1 text-xs font-semibold ${
                                spots === 0
                                  ? "text-amber-700"
                                  : "text-emerald-700"
                              }`}
                            >
                              {spots > 0
                                ? `${spots} ${t.available}`
                                : t.full}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="font-semibold">{t.unlimited}</p>
                      )}

                      {!!availability?.waitlisted_count && (
                        <p className="mt-1 text-xs text-slate-500">
                          {availability.waitlisted_count} {t.waiting}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => void load(true)}
                        disabled={refreshing}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#A47C2C] hover:underline disabled:opacity-50"
                      >
                        <RefreshCw
                          size={12}
                          className={refreshing ? "animate-spin" : ""}
                        />
                        {t.refresh}
                      </button>
                    </div>
                  </div>
                </div>

                {event.is_online && event.meeting_url && (
                  <div className="mt-8 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
                    {lang === "fr"
                      ? "Le lien de participation sera communiqué aux participants inscrits."
                      : lang === "ar"
                        ? "سيتم إرسال رابط المشاركة إلى المسجلين."
                        : "The participation link will be shared with registered participants."}
                  </div>
                )}
              </div>
            </article>

            <aside className="h-fit rounded-2xl border bg-white p-6 shadow-sm">
              <h2 className="text-xl font-extrabold text-[#10233F]">
                {t.register}
              </h2>

              {success ? (
                <div
                  className={`mt-6 rounded-xl border p-5 ${
                    waitlisted
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                  role="status"
                >
                  <CheckCircle2 size={28} />
                  <p className="mt-3 font-bold">{message}</p>

                  {waitlisted && waitlistPosition !== null && (
                    <p className="mt-2 text-sm font-semibold">
                      {t.waitlistPosition}: {waitlistPosition}
                    </p>
                  )}

                  <p className="mt-2 text-sm leading-6">
                    {t.successDetail}
                  </p>
                </div>
              ) : now === null ? (
                <div className="mt-5 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                  <Loader2 className="mx-auto animate-spin" />
                  <p className="mt-2">{t.loading}</p>
                </div>
              ) : !registrationOpen ? (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  {t.closed}
                </div>
              ) : (
                <form
                  onSubmit={submitRegistration}
                  className="mt-5 space-y-4"
                >
                  {full && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                      {t.waitlistOpen}
                    </div>
                  )}

                  <label className="block space-y-1.5 text-sm font-semibold">
                    {t.name}
                    <input
                      name="full_name"
                      required
                      minLength={2}
                      maxLength={150}
                      autoComplete="name"
                      disabled={submitting}
                      className="w-full rounded-lg border bg-white px-3 py-2.5 font-normal outline-none transition focus:border-[#B68D38] disabled:bg-slate-100"
                    />
                  </label>

                  <label className="block space-y-1.5 text-sm font-semibold">
                    {t.email}
                    <input
                      name="email"
                      type="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                      disabled={submitting}
                      className="w-full rounded-lg border bg-white px-3 py-2.5 font-normal outline-none transition focus:border-[#B68D38] disabled:bg-slate-100"
                    />
                  </label>

                  <label className="block space-y-1.5 text-sm font-semibold">
                    {t.phone}
                    <input
                      name="phone"
                      type="tel"
                      maxLength={40}
                      autoComplete="tel"
                      disabled={submitting}
                      className="w-full rounded-lg border bg-white px-3 py-2.5 font-normal outline-none transition focus:border-[#B68D38] disabled:bg-slate-100"
                    />
                  </label>

                  <label className="block space-y-1.5 text-sm font-semibold">
                    {t.institution}
                    <input
                      name="institution"
                      maxLength={200}
                      autoComplete="organization"
                      disabled={submitting}
                      className="w-full rounded-lg border bg-white px-3 py-2.5 font-normal outline-none transition focus:border-[#B68D38] disabled:bg-slate-100"
                    />
                  </label>

                  {message && (
                    <p
                      role="alert"
                      className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                    >
                      {message}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#10233F] px-5 py-3 font-bold text-white transition hover:bg-[#C49A42] hover:text-[#10233F] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting && (
                      <Loader2 size={17} className="animate-spin" />
                    )}
                    {submitting ? t.submitting : t.submit}
                  </button>

                  <p className="text-xs leading-5 text-slate-500">
                    {t.notes}
                  </p>
                </form>
              )}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default function EventDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="text-center">
            <Loader2
              size={36}
              className="mx-auto animate-spin text-[#B68D38]"
            />
            <p className="mt-4 text-sm font-medium text-slate-500">
              Loading event...
            </p>
          </div>
        </main>
      }
    >
      <EventDetailContent />
    </Suspense>
  );
}
