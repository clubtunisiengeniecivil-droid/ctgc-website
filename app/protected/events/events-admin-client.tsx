
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  CalendarDays, Check, Clock3, Loader2, MapPin, Plus, RefreshCw,
  Users, X, UserCheck, ClipboardCheck, ListChecks, Pencil, Trash2,
} from "lucide-react";

type EventCategory = {
  id: string;
  name_fr: string;
  name_en: string;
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
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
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

function statusClass(status: string) {
  switch (status) {
    case "confirmed":
    case "published":
    case "checked_in":
      return "bg-emerald-50 text-emerald-700";
    case "waitlisted":
    case "pending":
      return "bg-amber-50 text-amber-800";
    case "cancelled":
    case "no_show":
      return "bg-red-50 text-red-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

export default function EventsAdminClient() {
  const supabase = useMemo(() => createClient(), []);

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [activeTab, setActiveTab] = useState<"events" | "registrations">("events");
  const [selectedEvent, setSelectedEvent] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);
  // Snapshot of "now", refreshed whenever data (re)loads. Reading it from
  // state instead of calling `Date.now()` directly in the render body keeps
  // the component's render pure.
  const [now, setNow] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    const [eventResult, categoryResult, registrationResult] = await Promise.all([
      supabase.from("events").select("*").order("start_date", { ascending: false }),
      supabase.from("event_categories").select("id,name_fr,name_en").order("name_fr"),
      supabase.from("event_registrations").select("*").order("registered_at", { ascending: false }),
    ]);

    if (eventResult.error || categoryResult.error || registrationResult.error) {
      console.error("Events admin loading:", eventResult.error, categoryResult.error, registrationResult.error);
      setError("Unable to load event management data. Check your admin access and database permissions.");
      setLoading(false);
      setNow(Date.now());
      return;
    }

    setEvents((eventResult.data ?? []) as EventRecord[]);
    setCategories((categoryResult.data ?? []) as EventCategory[]);
    setRegistrations((registrationResult.data ?? []) as Registration[]);
    setLoading(false);
    setNow(Date.now());
  }, [supabase]);

  useEffect(() => {
    // `load` sets loading/error state before its first `await`. Running it
    // from a microtask keeps those updates out of the effect's synchronous
    // render pass.
    void Promise.resolve().then(() => load());
  }, [load]);

  const confirmed = registrations.filter((r) => r.registration_status === "confirmed");
  const waitlisted = registrations.filter((r) => r.registration_status === "waitlisted");
  const pending = registrations.filter((r) => r.registration_status === "pending");
  const checkedIn = registrations.filter((r) => r.attendance_status === "checked_in");
  const noShow = registrations.filter((r) => r.attendance_status === "no_show");

  const publishedCount = events.filter((e) => e.status === "published").length;
  const upcomingCount =
    now === null
      ? 0
      : events.filter((e) => new Date(e.end_date).getTime() >= now).length;

  const visibleRegistrations = registrations.filter((r) =>
    selectedEvent === "all" || r.event_id === selectedEvent
  );

  function updateForm<K extends keyof EventForm>(key: K, value: EventForm[K]) {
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

    if (!form.title_fr.trim() || !form.title_en.trim() || !form.start_date || !form.end_date) {
      setError("Complete both titles and the event start and end dates.");
      return;
    }

    const start = new Date(form.start_date);
    const end = new Date(form.end_date);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      setError("The event end date must be after its start date.");
      return;
    }

    const capacity = form.capacity.trim() ? Number(form.capacity) : null;
    if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1)) {
      setError("Capacity must be a positive whole number, or left empty for unlimited capacity.");
      return;
    }

    const slug = form.slug.trim() || makeSlug(form.title_en || form.title_fr);
    if (!slug) {
      setError("A valid event slug is required.");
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
      meeting_url: form.is_online ? form.meeting_url.trim() || null : null,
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
      ? await supabase.from("events").update(payload).eq("id", editingId)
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
    setNotice(editingId ? "Event updated successfully." : "Event created successfully.");
    setSaving(false);
    await load();
  }

  async function deleteEvent(event: EventRecord) {
    if (!window.confirm(`Delete "${event.title_en}"? This cannot be undone.`)) return;

    setError("");
    setNotice("");

    const { error: deleteError } = await supabase.from("events").delete().eq("id", event.id);

    if (deleteError) {
      console.error("Deleting event:", deleteError);
      setError(deleteError.message || "Unable to delete this event. It may still have registrations.");
      return;
    }

    setNotice("Event deleted.");
    await load();
  }

  async function updateRegistrationStatus(registration: Registration, status: string) {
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
      setError(rpcError.message || "Unable to update registration status.");
      return;
    }

    const result = data as { success?: boolean; code?: string; promoted_registration_id?: string } | null;

    if (!result?.success) {
      setError(
        result?.code === "event_full"
          ? "No places are available. The participant cannot be confirmed."
          : result?.code === "not_authorized"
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

  async function updateAttendance(registration: Registration, attendanceStatus: string) {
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

    const result = data as { success?: boolean; code?: string } | null;

    if (!result?.success) {
      setError(
        result?.code === "registration_not_confirmed"
          ? "Only confirmed participants can be checked in."
          : result?.code === "not_authorized"
            ? "You are not authorized to manage attendance."
            : "Attendance could not be updated.",
      );
      return;
    }

    setNotice("Attendance updated.");
    await load();
  }

  function eventName(eventId: string) {
    const event = events.find((item) => item.id === eventId);
    return event?.title_en || event?.title_fr || "Unknown event";
  }

  function registrationCount(eventId: string, status: string) {
    return registrations.filter(
      (r) => r.event_id === eventId && r.registration_status === status,
    ).length;
  }

  const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#B68D38]";
  const labelClass = "mb-1.5 block text-xs font-bold text-slate-600";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#B68D38]">CTGC · MANAGEMENT</p>
          <h1 className="mt-1 text-2xl font-black text-[#10233F]">Events management</h1>
          <p className="mt-1 text-sm text-slate-500">Manage events, registrations, waitlists and attendance.</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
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
        <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}><X size={16} /></button>
        </div>
      )}

      {notice && (
        <div role="status" className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")}><X size={16} /></button>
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
          { label: "No-show", value: noShow.length, icon: X },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{metric.label}</span>
                <Icon size={17} className="text-[#B68D38]" />
              </div>
              <p className="mt-3 text-2xl font-black tabular-nums text-[#10233F]">{metric.value}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("events")}
          className={`border-b-2 px-4 py-3 text-sm font-bold ${activeTab === "events" ? "border-[#B68D38] text-[#10233F]" : "border-transparent text-slate-500"}`}
        >
          Events ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("registrations")}
          className={`border-b-2 px-4 py-3 text-sm font-bold ${activeTab === "registrations" ? "border-[#B68D38] text-[#10233F]" : "border-transparent text-slate-500"}`}
        >
          Registrations ({registrations.length})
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
              <CalendarDays className="mx-auto text-slate-400" size={30} />
              <p className="mt-3 font-semibold text-slate-700">No events yet</p>
              <p className="mt-1 text-sm text-slate-500">Create your first CTGC event.</p>
            </div>
          ) : events.map((event) => (
            <article key={event.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-[#10233F]">{event.title_en || event.title_fr}</h2>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${statusClass(event.status)}`}>{event.status}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{event.title_fr}</p>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} />{dateTime(event.start_date)}</span>
                    <span className="inline-flex items-center gap-1.5"><MapPin size={14} />{event.is_online ? "Online" : event.location_en || event.location_fr || "Location TBD"}</span>
                    <span className="inline-flex items-center gap-1.5"><Users size={14} />{event.capacity === null ? "Unlimited capacity" : `Capacity: ${event.capacity}`}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-md bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-700">{registrationCount(event.id, "confirmed")} confirmed</span>
                    <span className="rounded-md bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-800">{registrationCount(event.id, "waitlisted")} waitlisted</span>
                    <span className="rounded-md bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-600">{registrationCount(event.id, "pending")} pending</span>
                  </div>
                </div>

                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => openEdit(event)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">
                    <Pencil size={14} /> Edit
                  </button>
                  <button type="button" onClick={() => void deleteEvent(event)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-50">
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#10233F]">Participant registrations</h2>
              <p className="mt-1 text-xs text-slate-500">
                {pending.length} pending · {confirmed.length} confirmed · {waitlisted.length} waitlisted
              </p>
            </div>
            <select
              value={selectedEvent}
              onChange={(e) => setSelectedEvent(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
            >
              <option value="all">All events</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>{event.title_en || event.title_fr}</option>
              ))}
            </select>
          </div>

          {visibleRegistrations.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-white p-12 text-center text-sm text-slate-500">
              No registrations found for this selection.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Registered</th>
                    <th className="px-4 py-3">Registration status</th>
                    <th className="px-4 py-3">Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRegistrations.map((registration) => (
                    <tr key={registration.id} className="align-top hover:bg-slate-50/70">
                      <td className="px-4 py-4">
                        <p className="font-bold text-[#10233F]">{registration.full_name}</p>
                        <p className="mt-1 text-xs text-slate-500">{registration.email}</p>
                        {registration.phone && <p className="mt-1 text-xs text-slate-500">{registration.phone}</p>}
                        {registration.institution && <p className="mt-1 text-xs text-slate-500">{registration.institution}</p>}
                      </td>
                      <td className="max-w-[220px] px-4 py-4">
                        <p className="font-semibold text-slate-700">{eventName(registration.event_id)}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                        {dateTime(registration.registered_at)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="space-y-2">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${statusClass(registration.registration_status)}`}>
                            {registration.registration_status}
                          </span>
                          <select
                            value={registration.registration_status}
                            onChange={(e) => void updateRegistrationStatus(registration, e.target.value)}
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
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${statusClass(registration.attendance_status)}`}>
                              {registration.attendance_status.replaceAll("_", " ")}
                            </span>
                            <select
                              value={registration.attendance_status || "not_checked_in"}
                              onChange={(e) => void updateAttendance(registration, e.target.value)}
                              className="block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                            >
                              <option value="not_checked_in">Not checked in</option>
                              <option value="checked_in">Checked in</option>
                              <option value="no_show">No-show</option>
                            </select>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Confirm registration first</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 sm:p-6">
          <div className="my-auto w-full max-w-4xl rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-2xl border-b bg-white px-5 py-4">
              <div>
                <h2 className="text-lg font-black text-[#10233F]">{editingId ? "Edit event" : "Create event"}</h2>
                <p className="mt-0.5 text-xs text-slate-500">Complete the event information in French and English.</p>
              </div>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button>
            </div>

            <form onSubmit={saveEvent} className="space-y-6 p-5">
              <section>
                <h3 className="mb-3 text-sm font-extrabold text-[#10233F]">Event identity</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <label><span className={labelClass}>Title (French) *</span><input required value={form.title_fr} onChange={(e) => updateForm("title_fr", e.target.value)} className={inputClass} /></label>
                  <label><span className={labelClass}>Title (English) *</span><input required value={form.title_en} onChange={(e) => updateForm("title_en", e.target.value)} className={inputClass} /></label>
                  <label><span className={labelClass}>Slug</span><input value={form.slug} onChange={(e) => updateForm("slug", makeSlug(e.target.value))} placeholder="generated-from-title" className={inputClass} /></label>
                  <label><span className={labelClass}>Category</span><select value={form.category_id} onChange={(e) => updateForm("category_id", e.target.value)} className={inputClass}><option value="">No category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name_en || category.name_fr}</option>)}</select></label>
                  <label className="md:col-span-2"><span className={labelClass}>Cover image URL</span><input type="url" value={form.cover_image_url} onChange={(e) => updateForm("cover_image_url", e.target.value)} className={inputClass} /></label>
                  <label><span className={labelClass}>Description (French)</span><textarea rows={4} value={form.description_fr} onChange={(e) => updateForm("description_fr", e.target.value)} className={inputClass} /></label>
                  <label><span className={labelClass}>Description (English)</span><textarea rows={4} value={form.description_en} onChange={(e) => updateForm("description_en", e.target.value)} className={inputClass} /></label>
                </div>
              </section>

              <section className="border-t pt-5">
                <h3 className="mb-3 text-sm font-extrabold text-[#10233F]">Location and format</h3>
                <label className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <input type="checkbox" checked={form.is_online} onChange={(e) => updateForm("is_online", e.target.checked)} className="h-4 w-4 accent-[#10233F]" />
                  This is an online event
                </label>
                <div className="grid gap-4 md:grid-cols-2">
                  {!form.is_online && <>
                    <label><span className={labelClass}>Location (French)</span><input value={form.location_fr} onChange={(e) => updateForm("location_fr", e.target.value)} className={inputClass} /></label>
                    <label><span className={labelClass}>Location (English)</span><input value={form.location_en} onChange={(e) => updateForm("location_en", e.target.value)} className={inputClass} /></label>
                  </>}
                  {form.is_online && <label className="md:col-span-2"><span className={labelClass}>Meeting URL (private participant information)</span><input type="url" value={form.meeting_url} onChange={(e) => updateForm("meeting_url", e.target.value)} className={inputClass} /></label>}
                </div>
              </section>

              <section className="border-t pt-5">
                <h3 className="mb-3 text-sm font-extrabold text-[#10233F]">Schedule and registration</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <label><span className={labelClass}>Start date and time *</span><input type="datetime-local" required value={form.start_date} onChange={(e) => updateForm("start_date", e.target.value)} className={inputClass} /></label>
                  <label><span className={labelClass}>End date and time *</span><input type="datetime-local" required value={form.end_date} onChange={(e) => updateForm("end_date", e.target.value)} className={inputClass} /></label>
                  <label><span className={labelClass}>Registration opens</span><input type="datetime-local" value={form.registration_open_at} onChange={(e) => updateForm("registration_open_at", e.target.value)} className={inputClass} /></label>
                  <label><span className={labelClass}>Registration closes</span><input type="datetime-local" value={form.registration_close_at} onChange={(e) => updateForm("registration_close_at", e.target.value)} className={inputClass} /></label>
                  <label><span className={labelClass}>Capacity (leave empty for unlimited)</span><input type="number" min="1" step="1" value={form.capacity} onChange={(e) => updateForm("capacity", e.target.value)} className={inputClass} /></label>
                  <label><span className={labelClass}>Timezone</span><input value={form.timezone} onChange={(e) => updateForm("timezone", e.target.value)} className={inputClass} /></label>
                  <label><span className={labelClass}>Publication status</span><select value={form.status} onChange={(e) => updateForm("status", e.target.value)} className={inputClass}><option value="draft">Draft</option><option value="published">Published</option><option value="cancelled">Cancelled</option></select></label>
                </div>
              </section>

              <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
                <button type="button" onClick={() => setFormOpen(false)} disabled={saving} className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#10233F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B68D38] disabled:opacity-60">
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  {saving ? "Saving…" : editingId ? "Save changes" : "Create event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
