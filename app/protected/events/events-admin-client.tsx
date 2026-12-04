"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { createClient } from "@/lib/supabase/client";
import CertificateDownloadButton from "@/components/events/certificate-download-button";
import {
  CalendarDays,
  Check,
  Clock3,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Users,
  X,
  UserCheck,
  ClipboardCheck,
  ListChecks,
  Pencil,
  Trash2,
  Award,
  Tags,
  Ban,
  RotateCcw,
  Search,
} from "lucide-react";

type EventCategory = {
  id: string;
  name_fr: string;
  name_en: string;
  slug: string;
  description_fr?: string | null;
  description_en?: string | null;
};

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
  meeting_url: string | null;
  start_date: string;
  end_date: string;
  timezone: string | null;
  capacity: number | null;
  registration_open_at: string | null;
  registration_close_at: string | null;
  status: string;
  created_at: string;
};

type Registration = {
  id: string;
  event_id: string;
  user_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  institution: string | null;
  registration_status: string;
  attendance_status: string;
  registered_at: string;
  updated_at: string | null;
  checked_in_at: string | null;
};

type Certificate = {
  id: string;
  registration_id: string;
  certificate_number: string;
  verification_code: string | null;
  recipient_name: string;
  certificate_type: string | null;
  file_url: string | null;
  status: string | null;
  issued_at: string;
  issued_by: string | null;
};

type EventForm = {
  category_id: string;
  title_fr: string;
  title_en: string;
  description_fr: string;
  description_en: string;
  slug: string;
  cover_image_url: string;
  location_fr: string;
  location_en: string;
  is_online: boolean;
  meeting_url: string;
  start_date: string;
  end_date: string;
  timezone: string;
  capacity: string;
  registration_open_at: string;
  registration_close_at: string;
  status: string;
};

const emptyForm: EventForm = {
  category_id: "",
  title_fr: "",
  title_en: "",
  description_fr: "",
  description_en: "",
  slug: "",
  cover_image_url: "",
  location_fr: "",
  location_en: "",
  is_online: false,
  meeting_url: "",
  start_date: "",
  end_date: "",
  timezone: "Africa/Tunis",
  capacity: "",
  registration_open_at: "",
  registration_close_at: "",
  status: "draft",
};

function toLocalInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000)
    .toISOString()
    .slice(0, 16);
}

function toIso(value: string) {
  return value ? new Date(value).toISOString() : null;
}

function makeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function dateTime(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Tunis",
  }).format(new Date(value));
}

function statusClass(status: string | null) {
  switch (status) {
    case "confirmed":
    case "published":
    case "checked_in":
    case "issued":
    case "completed":
      return "bg-emerald-50 text-emerald-700";
    case "waitlisted":
    case "pending":
      return "bg-amber-50 text-amber-800";
    case "cancelled":
    case "no_show":
    case "revoked":
      return "bg-red-50 text-red-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function generateCertificateNumber() {
  const year = new Date().getFullYear();
  const random = Math.floor(10000 + Math.random() * 90000);
  return `CTGC-${year}-${random}`;
}

export default function EventsAdminClient() {
  const supabase = useMemo(() => createClient(), []);

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);

  const [activeTab, setActiveTab] = useState<
    "events" | "registrations" | "certificates" | "categories"
  >("events");

  const [selectedEvent, setSelectedEvent] = useState("all");
  const [registrationSearch, setRegistrationSearch] = useState("");
  const [certificateSearch, setCertificateSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);
  const [now, setNow] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    const [
      eventResult,
      categoryResult,
      registrationResult,
      certificateResult,
    ] = await Promise.all([
      supabase
        .from("events")
        .select("*")
        .order("start_date", { ascending: false }),
      supabase
        .from("event_categories")
        .select("*")
        .order("name_fr"),
      supabase
        .from("event_registrations")
        .select("*")
        .order("registered_at", { ascending: false }),
      supabase
        .from("event_certificates")
        .select("*")
        .order("issued_at", { ascending: false }),
    ]);

    const firstError =
      eventResult.error ||
      categoryResult.error ||
      registrationResult.error ||
      certificateResult.error;

    if (firstError) {
      console.error("Events admin loading:", firstError);
      setError(
        "Unable to load event management data. Check your admin access and database permissions.",
      );
      setLoading(false);
      setNow(Date.now());
      return;
    }

    setEvents((eventResult.data ?? []) as EventRecord[]);
    setCategories((categoryResult.data ?? []) as EventCategory[]);
    setRegistrations((registrationResult.data ?? []) as Registration[]);
    setCertificates((certificateResult.data ?? []) as Certificate[]);

    setLoading(false);
    setNow(Date.now());
  }, [supabase]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const confirmed = registrations.filter(
    (r) => r.registration_status === "confirmed",
  );

  const waitlisted = registrations.filter(
    (r) => r.registration_status === "waitlisted",
  );

  const pending = registrations.filter(
    (r) => r.registration_status === "pending",
  );

  const checkedIn = registrations.filter(
    (r) => r.attendance_status === "checked_in",
  );

  const noShow = registrations.filter(
    (r) => r.attendance_status === "no_show",
  );

  const publishedCount = events.filter(
    (e) => e.status === "published",
  ).length;

  const upcomingCount =
    now === null
      ? 0
      : events.filter(
          (e) => new Date(e.end_date).getTime() >= now,
        ).length;

  const issuedCertificates = certificates.filter(
    (c) => c.status === "issued",
  );

  const visibleRegistrations = registrations.filter((r) => {
    const matchesEvent =
      selectedEvent === "all" || r.event_id === selectedEvent;

    const query = registrationSearch.trim().toLowerCase();

    const matchesSearch =
      !query ||
      r.full_name.toLowerCase().includes(query) ||
      r.email.toLowerCase().includes(query) ||
      (r.institution ?? "").toLowerCase().includes(query);

    return matchesEvent && matchesSearch;
  });

  const visibleCertificates = certificates.filter((certificate) => {
    const registration = registrations.find(
      (r) => r.id === certificate.registration_id,
    );

    const query = certificateSearch.trim().toLowerCase();

    return (
      !query ||
      certificate.recipient_name.toLowerCase().includes(query) ||
      certificate.certificate_number.toLowerCase().includes(query) ||
      (registration?.email ?? "").toLowerCase().includes(query)
    );
  });

  function updateForm<K extends keyof EventForm>(
    key: K,
    value: EventForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
    setError("");
    setNotice("");
  }

  function openEdit(event: EventRecord) {
    setEditingId(event.id);

    setForm({
      category_id: event.category_id ?? "",
      title_fr: event.title_fr,
      title_en: event.title_en,
      description_fr: event.description_fr ?? "",
      description_en: event.description_en ?? "",
      slug: event.slug,
      cover_image_url: event.cover_image_url ?? "",
      location_fr: event.location_fr ?? "",
      location_en: event.location_en ?? "",
      is_online: event.is_online,
      meeting_url: event.meeting_url ?? "",
      start_date: toLocalInput(event.start_date),
      end_date: toLocalInput(event.end_date),
      timezone: event.timezone ?? "Africa/Tunis",
      capacity: event.capacity === null ? "" : String(event.capacity),
      registration_open_at: toLocalInput(event.registration_open_at),
      registration_close_at: toLocalInput(event.registration_close_at),
      status: event.status,
    });

    setFormOpen(true);
    setError("");
    setNotice("");
  }

  async function saveEvent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    if (
      !form.title_fr.trim() ||
      !form.title_en.trim() ||
      !form.start_date ||
      !form.end_date
    ) {
      setError(
        "Complete both titles and the event start and end dates.",
      );
      return;
    }

    const start = new Date(form.start_date);
    const end = new Date(form.end_date);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      setError("The event end date must be after its start date.");
      return;
    }

    const capacity = form.capacity.trim()
      ? Number(form.capacity)
      : null;

    if (
      capacity !== null &&
      (!Number.isInteger(capacity) || capacity < 1)
    ) {
      setError(
        "Capacity must be a positive whole number, or left empty for unlimited capacity.",
      );
      return;
    }

    const slug = form.slug.trim() || makeSlug(form.title_en);

    if (!slug) {
      setError("A valid event slug is required.");
      return;
    }

    if (
      form.registration_open_at &&
      form.registration_close_at &&
      new Date(form.registration_close_at) <
        new Date(form.registration_open_at)
    ) {
      setError(
        "Registration closing time must be after its opening time.",
      );
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      category_id: form.category_id || null,
      title_fr: form.title_fr.trim(),
      title_en: form.title_en.trim(),
      description_fr: form.description_fr.trim() || null,
      description_en: form.description_en.trim() || null,
      slug,
      cover_image_url: form.cover_image_url.trim() || null,
      location_fr: form.location_fr.trim() || null,
      location_en: form.location_en.trim() || null,
      is_online: form.is_online,
      meeting_url: form.is_online
        ? form.meeting_url.trim() || null
        : null,
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      timezone: form.timezone || "Africa/Tunis",
      capacity,
      registration_open_at: toIso(form.registration_open_at),
      registration_close_at: toIso(form.registration_close_at),
      status: form.status,
      updated_at: new Date().toISOString(),
    };

    const result = editingId
      ? await supabase
          .from("events")
          .update(payload)
          .eq("id", editingId)
      : await supabase.from("events").insert(payload);

    if (result.error) {
      console.error("Saving event:", result.error);
      setError(result.error.message || "Unable to save this event.");
      setSaving(false);
      return;
    }

    setFormOpen(false);
    setForm(emptyForm);
    setEditingId(null);
    setNotice(
      editingId
        ? "Event updated successfully."
        : "Event created successfully.",
    );
    setSaving(false);

    await load();
  }

  async function deleteEvent(event: EventRecord) {
    if (
      !window.confirm(
        `Delete "${event.title_en}"? This cannot be undone.`,
      )
    ) {
      return;
    }

    setError("");
    setNotice("");

    const { error: deleteError } = await supabase
      .from("events")
      .delete()
      .eq("id", event.id);

    if (deleteError) {
      console.error("Deleting event:", deleteError);
      setError(
        deleteError.message ||
          "Unable to delete this event. It may still have registrations.",
      );
      return;
    }

    setNotice("Event deleted.");
    await load();
  }

  async function updateRegistrationStatus(
    registration: Registration,
    status: string,
  ) {
    if (registration.registration_status === status) return;

    setError("");
    setNotice("");

    const { data, error: rpcError } = await supabase.rpc(
      "admin_update_event_registration_status",
      {
        p_registration_id: registration.id,
        p_status: status,
      },
    );

    if (rpcError) {
      console.error("Registration status update:", rpcError);
      setError(
        rpcError.message || "Unable to update registration status.",
      );
      return;
    }

    const result = data as {
      success?: boolean;
      code?: string;
      promoted_registration_id?: string;
    } | null;

    if (!result?.success) {
      setError(
        result?.code === "event_full"
          ? "No places are available. The participant cannot be confirmed."
          : result?.code === "unauthorized"
            ? "You are not authorized to manage event registrations."
            : "The registration status could not be updated.",
      );
      return;
    }

    setNotice(
      result.promoted_registration_id
        ? "Registration updated. The next waitlisted participant was automatically promoted."
        : "Registration status updated.",
    );

    await load();
  }

  async function updateAttendance(
    registration: Registration,
    attendanceStatus: string,
  ) {
    if (registration.attendance_status === attendanceStatus) return;

    setError("");
    setNotice("");

    const { data, error: rpcError } = await supabase.rpc(
      "admin_set_event_attendance",
      {
        p_registration_id: registration.id,
        p_attendance_status: attendanceStatus,
      },
    );

    if (rpcError) {
      console.error("Attendance update:", rpcError);
      setError(rpcError.message || "Unable to update attendance.");
      return;
    }

    const result = data as {
      success?: boolean;
      code?: string;
    } | null;

    if (!result?.success) {
      setError(
        result?.code === "registration_not_confirmed"
          ? "Only confirmed participants can be checked in."
          : result?.code === "unauthorized"
            ? "You are not authorized to manage attendance."
            : "Attendance could not be updated.",
      );
      return;
    }

    setNotice("Attendance updated.");
    await load();
  }

  async function saveCategory(
    existing?: EventCategory,
  ) {
    const nameFr = window.prompt(
      existing ? "French category name:" : "New category name (French):",
      existing?.name_fr ?? "",
    );

    if (nameFr === null || !nameFr.trim()) return;

    const nameEn = window.prompt(
      "English category name:",
      existing?.name_en ?? "",
    );

    if (nameEn === null || !nameEn.trim()) return;

    const slug = makeSlug(nameEn);

    if (!slug) {
      setError("A valid category name is required.");
      return;
    }

    setError("");
    setNotice("");

    const payload = {
      name_fr: nameFr.trim(),
      name_en: nameEn.trim(),
      slug,
    };

    const result = existing
      ? await supabase
          .from("event_categories")
          .update(payload)
          .eq("id", existing.id)
      : await supabase.from("event_categories").insert(payload);

    if (result.error) {
      console.error("Saving category:", result.error);
      setError(result.error.message);
      return;
    }

    setNotice(
      existing
        ? "Category updated successfully."
        : "Category created successfully.",
    );

    await load();
  }

  async function deleteCategory(category: EventCategory) {
    const inUse = events.some(
      (event) => event.category_id === category.id,
    );

    if (
      !window.confirm(
        inUse
          ? `The category "${category.name_en}" is assigned to existing events. Delete it anyway?`
          : `Delete category "${category.name_en}"?`,
      )
    ) {
      return;
    }

    setError("");
    setNotice("");

    const { error: deleteError } = await supabase
      .from("event_categories")
      .delete()
      .eq("id", category.id);

    if (deleteError) {
      setError(
        deleteError.message ||
          "Unable to delete this category. Check whether it is still assigned to events.",
      );
      return;
    }

    setNotice("Category deleted.");
    await load();
  }

  async function issueCertificate(registration: Registration) {
    if (registration.registration_status !== "confirmed") {
      setError("A certificate can only be issued to a confirmed participant.");
      return;
    }

    if (registration.attendance_status !== "checked_in") {
      setError(
        "The participant must be checked in before a certificate can be issued.",
      );
      return;
    }

    const alreadyIssued = certificates.some(
      (certificate) =>
        certificate.registration_id === registration.id &&
        certificate.status === "issued",
    );

    if (alreadyIssued) {
      setError(
        "This participant already has an active certificate for this registration.",
      );
      return;
    }

    const certificateType = window.prompt(
      "Certificate type: participation, completion, achievement or speaker",
      "participation",
    );

    if (certificateType === null) return;

    const allowedTypes = [
      "participation",
      "completion",
      "achievement",
      "speaker",
    ];

    if (!allowedTypes.includes(certificateType.trim().toLowerCase())) {
      setError(
        "Invalid certificate type. Use participation, completion, achievement or speaker.",
      );
      return;
    }

    const certificateNumber = generateCertificateNumber();

    setError("");
    setNotice("");

    const { error: insertError } = await supabase
      .from("event_certificates")
      .insert({
        registration_id: registration.id,
        certificate_number: certificateNumber,
        recipient_name: registration.full_name,
        certificate_type: certificateType.trim().toLowerCase(),
        status: "issued",
      });

    if (insertError) {
      console.error("Issuing certificate:", insertError);
      setError(
        insertError.message ||
          "Unable to issue the certificate. The generated certificate number may already exist; try again.",
      );
      return;
    }

    setNotice(
      `Certificate ${certificateNumber} issued to ${registration.full_name}.`,
    );

    await load();
  }

  async function revokeCertificate(certificate: Certificate) {
    if (certificate.status === "revoked") return;

    if (
      !window.confirm(
        `Revoke certificate ${certificate.certificate_number} issued to ${certificate.recipient_name}?`,
      )
    ) {
      return;
    }

    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from("event_certificates")
      .update({ status: "revoked" })
      .eq("id", certificate.id);

    if (updateError) {
      console.error("Revoking certificate:", updateError);
      setError(updateError.message || "Unable to revoke certificate.");
      return;
    }

    setNotice(
      `Certificate ${certificate.certificate_number} has been revoked.`,
    );

    await load();
  }

  async function restoreCertificate(certificate: Certificate) {
    if (
      !window.confirm(
        `Reissue certificate ${certificate.certificate_number}?`,
      )
    ) {
      return;
    }

    const hasAnotherActive = certificates.some(
      (item) =>
        item.registration_id === certificate.registration_id &&
        item.status === "issued" &&
        item.id !== certificate.id,
    );

    if (hasAnotherActive) {
      setError(
        "This registration already has another active certificate.",
      );
      return;
    }

    const { error: updateError } = await supabase
      .from("event_certificates")
      .update({ status: "issued" })
      .eq("id", certificate.id);

    if (updateError) {
      setError(updateError.message || "Unable to reissue certificate.");
      return;
    }

    setNotice("Certificate reissued successfully.");
    await load();
  }

  function eventName(eventId: string) {
    const event = events.find((item) => item.id === eventId);
    return event?.title_en || event?.title_fr || "Unknown event";
  }

  function eventForRegistration(registrationId: string) {
    const registration = registrations.find(
      (item) => item.id === registrationId,
    );

    return registration ? eventName(registration.event_id) : "Unknown event";
  }

  function registrationCount(eventId: string, status: string) {
    return registrations.filter(
      (r) =>
        r.event_id === eventId &&
        r.registration_status === status,
    ).length;
  }

  function categoryName(categoryId: string | null) {
    if (!categoryId) return "Uncategorized";

    const category = categories.find(
      (item) => item.id === categoryId,
    );

    return category?.name_en || category?.name_fr || "Uncategorized";
  }

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#B68D38]";

  const labelClass =
    "mb-1.5 block text-xs font-bold text-slate-600";

  const tabClass = (tab: typeof activeTab) =>
    `border-b-2 px-4 py-3 text-sm font-bold ${
      activeTab === tab
        ? "border-[#B68D38] text-[#10233F]"
        : "border-transparent text-slate-500 hover:text-slate-800"
    }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#B68D38]">
            CTGC · MANAGEMENT
          </p>
          <h1 className="mt-1 text-2xl font-black text-[#10233F]">
            Events management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage events, registrations, categories, attendance and certificates.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-[#10233F] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#B68D38]"
          >
            <Plus size={16} />
            Create event
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total events", value: events.length, icon: CalendarDays },
          { label: "Published events", value: publishedCount, icon: Check },
          { label: "Upcoming events", value: upcomingCount, icon: Clock3 },
          { label: "Total registrations", value: registrations.length, icon: Users },
          { label: "Confirmed", value: confirmed.length, icon: UserCheck },
          { label: "Waitlisted", value: waitlisted.length, icon: ListChecks },
          { label: "Checked in", value: checkedIn.length, icon: ClipboardCheck },
          { label: "Active certificates", value: issuedCertificates.length, icon: Award },
        ].map((metric) => {
          const Icon = metric.icon;

          return (
            <div
              key={metric.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {metric.label}
                </span>
                <Icon size={17} className="text-[#B68D38]" />
              </div>
              <p className="mt-3 text-2xl font-black tabular-nums text-[#10233F]">
                {metric.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("events")}
          className={tabClass("events")}
        >
          Events ({events.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("registrations")}
          className={tabClass("registrations")}
        >
          Registrations ({registrations.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("certificates")}
          className={tabClass("certificates")}
        >
          Certificates ({certificates.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className={tabClass("categories")}
        >
          Categories ({categories.length})
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border bg-white p-12 text-center text-slate-500">
          <Loader2 className="mx-auto animate-spin" />
          <p className="mt-3 text-sm">Loading event data…</p>
        </div>
      ) : activeTab === "events" ? (
        <div className="space-y-4">
          {events.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-white p-12 text-center">
              <CalendarDays
                className="mx-auto text-slate-400"
                size={30}
              />
              <p className="mt-3 font-semibold text-slate-700">
                No events yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Create your first CTGC event.
              </p>
            </div>
          ) : (
            events.map((event) => (
              <article
                key={event.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-[#10233F]">
                        {event.title_en || event.title_fr}
                      </h2>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${statusClass(event.status)}`}
                      >
                        {event.status}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                      {event.title_fr}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        {dateTime(event.start_date)}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={14} />
                        {event.is_online
                          ? "Online"
                          : event.location_en ||
                            event.location_fr ||
                            "Location TBD"}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <Users size={14} />
                        {event.capacity === null
                          ? "Unlimited capacity"
                          : `Capacity: ${event.capacity}`}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <Tags size={14} />
                        {categoryName(event.category_id)}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-md bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-700">
                        {registrationCount(event.id, "confirmed")} confirmed
                      </span>

                      <span className="rounded-md bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-800">
                        {registrationCount(event.id, "waitlisted")} waitlisted
                      </span>

                      <span className="rounded-md bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-600">
                        {registrationCount(event.id, "pending")} pending
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(event)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => void deleteEvent(event)}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      ) : activeTab === "registrations" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#10233F]">
                Participant registrations
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {pending.length} pending · {confirmed.length} confirmed ·{" "}
                {waitlisted.length} waitlisted · {checkedIn.length} checked in ·{" "}
                {noShow.length} no-show
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={registrationSearch}
                  onChange={(e) => setRegistrationSearch(e.target.value)}
                  placeholder="Search participants"
                  className="rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm"
                />
              </div>

              <select
                value={selectedEvent}
                onChange={(e) => setSelectedEvent(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
              >
                <option value="all">All events</option>
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.title_en || event.title_fr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {visibleRegistrations.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-white p-12 text-center text-sm text-slate-500">
              No registrations found for this selection.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[1250px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Registered</th>
                    <th className="px-4 py-3">Registration status</th>
                    <th className="px-4 py-3">Attendance</th>
                    <th className="px-4 py-3">Certificate</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {visibleRegistrations.map((registration) => {
                    const activeCertificate = certificates.find(
                      (certificate) =>
                        certificate.registration_id === registration.id &&
                        certificate.status === "issued",
                    );

                    return (
                      <tr
                        key={registration.id}
                        className="align-top hover:bg-slate-50/70"
                      >
                        <td className="px-4 py-4">
                          <p className="font-bold text-[#10233F]">
                            {registration.full_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {registration.email}
                          </p>
                          {registration.phone && (
                            <p className="mt-1 text-xs text-slate-500">
                              {registration.phone}
                            </p>
                          )}
                          {registration.institution && (
                            <p className="mt-1 text-xs text-slate-500">
                              {registration.institution}
                            </p>
                          )}
                        </td>

                        <td className="max-w-[220px] px-4 py-4">
                          <p className="font-semibold text-slate-700">
                            {eventName(registration.event_id)}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                          {dateTime(registration.registered_at)}
                        </td>

                        <td className="px-4 py-4">
                          <div className="space-y-2">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${statusClass(registration.registration_status)}`}
                            >
                              {registration.registration_status}
                            </span>

                            <select
                              value={registration.registration_status}
                              onChange={(e) =>
                                void updateRegistrationStatus(
                                  registration,
                                  e.target.value,
                                )
                              }
                              className="block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="waitlisted">Waitlisted</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          {registration.registration_status === "confirmed" ? (
                            <div className="space-y-2">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${statusClass(registration.attendance_status)}`}
                              >
                                {registration.attendance_status.replaceAll(
                                  "_",
                                  " ",
                                )}
                              </span>

                              <select
                                value={
                                  registration.attendance_status ||
                                  "not_checked_in"
                                }
                                onChange={(e) =>
                                  void updateAttendance(
                                    registration,
                                    e.target.value,
                                  )
                                }
                                className="block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                              >
                                <option value="not_checked_in">
                                  Not checked in
                                </option>
                                <option value="checked_in">
                                  Checked in
                                </option>
                                <option value="no_show">No-show</option>
                              </select>

                              {registration.checked_in_at && (
                                <p className="text-[11px] text-slate-400">
                                  {dateTime(registration.checked_in_at)}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Confirm registration first
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          {activeCertificate ? (
                            <div className="space-y-1">
                              <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                                Issued
                              </span>
                              <p className="text-xs text-slate-500">
                                {activeCertificate.certificate_number}
                              </p>
                            </div>
                          ) : registration.registration_status === "confirmed" &&
                            registration.attendance_status === "checked_in" ? (
                            <button
                              type="button"
                              onClick={() =>
                                void issueCertificate(registration)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#B68D38] px-2.5 py-2 text-xs font-bold text-[#10233F] hover:bg-amber-50"
                            >
                              <Award size={14} />
                              Issue
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Check in participant first
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activeTab === "certificates" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#10233F]">
                Event certificates
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Issue and manage participant certificates.
              </p>
            </div>

            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={certificateSearch}
                onChange={(e) => setCertificateSearch(e.target.value)}
                placeholder="Search certificates"
                className="rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm"
              />
            </div>
          </div>

          {visibleCertificates.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-white p-12 text-center">
              <Award className="mx-auto text-slate-400" size={30} />
              <p className="mt-3 font-semibold text-slate-700">
                No certificates found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Certificates can be issued to confirmed participants after check-in.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Certificate number</th>
                    <th className="px-4 py-3">Recipient</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Issued</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {visibleCertificates.map((certificate) => (
                    <tr key={certificate.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-4 font-mono text-xs font-bold text-[#10233F]">
                        {certificate.certificate_number}
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-bold text-slate-800">
                          {certificate.recipient_name}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-xs text-slate-600">
                        {eventForRegistration(certificate.registration_id)}
                      </td>

                      <td className="px-4 py-4 text-xs capitalize text-slate-600">
                        {(certificate.certificate_type ?? "participation").replaceAll(
                          "_",
                          " ",
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                        {dateTime(certificate.issued_at)}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${statusClass(certificate.status)}`}
                        >
                          {certificate.status ?? "issued"}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {certificate.status === "issued" && (() => {
                            const registration = registrations.find(
                              (item) => item.id === certificate.registration_id,
                            );
                            const event = registration
                              ? events.find((item) => item.id === registration.event_id)
                              : undefined;

                            return certificate.verification_code && event ? (
                              <CertificateDownloadButton
                                certificateNumber={certificate.certificate_number}
                                verificationCode={certificate.verification_code}
                                recipientName={certificate.recipient_name}
                                certificateType={certificate.certificate_type ?? "participation"}
                                issuedAt={certificate.issued_at}
                                eventTitle={event.title_fr || event.title_en}
                                eventStart={event.start_date}
                                eventEnd={event.end_date}
                                eventLocation={
                                  event.is_online
                                    ? "En ligne / Online"
                                    : event.location_fr || event.location_en || ""
                                }
                              />
                            ) : (
                              <span className="text-xs text-amber-700">
                                Verification data unavailable
                              </span>
                            );
                          })()}

                          {certificate.status === "revoked" ? (
                            <button
                              type="button"
                              onClick={() =>
                                void restoreCertificate(certificate)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-2.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                            >
                              <RotateCcw size={13} />
                              Reissue
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                void revokeCertificate(certificate)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-2.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                            >
                              <Ban size={13} />
                              Revoke
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-5 text-slate-600">
            <strong>Certificate verification:</strong> Downloadable PDF
            certificates include a QR code and verification URL. Anyone can
            scan the QR code or enter the verification link to check the
            certificate status. Revoked certificates are displayed as invalid.
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#10233F]">
                Event categories
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Organize CTGC events using bilingual categories.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void saveCategory()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#10233F] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#B68D38]"
            >
              <Plus size={15} />
              Add category
            </button>
          </div>

          {categories.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-white p-12 text-center">
              <Tags className="mx-auto text-slate-400" size={30} />
              <p className="mt-3 font-semibold text-slate-700">
                No categories yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Create categories to organize your events.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              {categories.map((category) => {
                const assignedEvents = events.filter(
                  (event) => event.category_id === category.id,
                ).length;

                return (
                  <div
                    key={category.id}
                    className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-4 last:border-b-0"
                  >
                    <div>
                      <p className="font-bold text-[#10233F]">
                        {category.name_en}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {category.name_fr}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Slug: {category.slug} · {assignedEvents} assigned event(s)
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void saveCategory(category)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil size={13} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => void deleteCategory(category)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 size={13} />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 sm:p-6">
          <div className="my-auto w-full max-w-4xl rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-2xl border-b bg-white px-5 py-4">
              <div>
                <h2 className="text-lg font-black text-[#10233F]">
                  {editingId ? "Edit event" : "Create event"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Complete the event information in French and English.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveEvent} className="space-y-6 p-5">
              <section>
                <h3 className="mb-3 text-sm font-extrabold text-[#10233F]">
                  Event identity
                </h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <label>
                    <span className={labelClass}>Title (French) *</span>
                    <input
                      required
                      value={form.title_fr}
                      onChange={(e) =>
                        updateForm("title_fr", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Title (English) *</span>
                    <input
                      required
                      value={form.title_en}
                      onChange={(e) =>
                        updateForm("title_en", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Slug</span>
                    <input
                      value={form.slug}
                      onChange={(e) =>
                        updateForm("slug", makeSlug(e.target.value))
                      }
                      placeholder="generated-from-title"
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Category</span>
                    <select
                      value={form.category_id}
                      onChange={(e) =>
                        updateForm("category_id", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="">No category</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name_en || category.name_fr}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="md:col-span-2">
                    <span className={labelClass}>Cover image URL</span>
                    <input
                      type="url"
                      value={form.cover_image_url}
                      onChange={(e) =>
                        updateForm("cover_image_url", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Description (French)</span>
                    <textarea
                      rows={4}
                      value={form.description_fr}
                      onChange={(e) =>
                        updateForm("description_fr", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Description (English)</span>
                    <textarea
                      rows={4}
                      value={form.description_en}
                      onChange={(e) =>
                        updateForm("description_en", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
              </section>

              <section className="border-t pt-5">
                <h3 className="mb-3 text-sm font-extrabold text-[#10233F]">
                  Location and format
                </h3>

                <label className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.is_online}
                    onChange={(e) =>
                      updateForm("is_online", e.target.checked)
                    }
                    className="h-4 w-4 accent-[#10233F]"
                  />
                  This is an online event
                </label>

                <div className="grid gap-4 md:grid-cols-2">
                  {!form.is_online && (
                    <>
                      <label>
                        <span className={labelClass}>Location (French)</span>
                        <input
                          value={form.location_fr}
                          onChange={(e) =>
                            updateForm("location_fr", e.target.value)
                          }
                          className={inputClass}
                        />
                      </label>

                      <label>
                        <span className={labelClass}>Location (English)</span>
                        <input
                          value={form.location_en}
                          onChange={(e) =>
                            updateForm("location_en", e.target.value)
                          }
                          className={inputClass}
                        />
                      </label>
                    </>
                  )}

                  {form.is_online && (
                    <label className="md:col-span-2">
                      <span className={labelClass}>
                        Meeting URL (private participant information)
                      </span>
                      <input
                        type="url"
                        value={form.meeting_url}
                        onChange={(e) =>
                          updateForm("meeting_url", e.target.value)
                        }
                        className={inputClass}
                      />
                    </label>
                  )}
                </div>
              </section>

              <section className="border-t pt-5">
                <h3 className="mb-3 text-sm font-extrabold text-[#10233F]">
                  Schedule and registration
                </h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <label>
                    <span className={labelClass}>Start date and time *</span>
                    <input
                      type="datetime-local"
                      required
                      value={form.start_date}
                      onChange={(e) =>
                        updateForm("start_date", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>End date and time *</span>
                    <input
                      type="datetime-local"
                      required
                      value={form.end_date}
                      onChange={(e) =>
                        updateForm("end_date", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Registration opens</span>
                    <input
                      type="datetime-local"
                      value={form.registration_open_at}
                      onChange={(e) =>
                        updateForm("registration_open_at", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Registration closes</span>
                    <input
                      type="datetime-local"
                      value={form.registration_close_at}
                      onChange={(e) =>
                        updateForm("registration_close_at", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>
                      Capacity (leave empty for unlimited)
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={form.capacity}
                      onChange={(e) =>
                        updateForm("capacity", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Timezone</span>
                    <input
                      value={form.timezone}
                      onChange={(e) =>
                        updateForm("timezone", e.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Publication status</span>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        updateForm("status", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </label>
                </div>
              </section>

              <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#10233F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B68D38] disabled:opacity-60"
                >
                  {saving && (
                    <Loader2 size={15} className="animate-spin" />
                  )}
                  {saving
                    ? "Saving…"
                    : editingId
                      ? "Save changes"
                      : "Create event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}