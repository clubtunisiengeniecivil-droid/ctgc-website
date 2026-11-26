
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateMemberNotesAction } from "../member-actions";

export const instant = false;

type HistoryEntry = {
  id: string;
  old_status: string | null;
  new_status: string;
  membership_number: string | null;
  changed_by: string | null;
  changed_by_name: string | null;
  changed_by_email: string | null;
  note: string | null;
  created_at: string;
};

type Member = {
  id: string;
  user_id: string;
  membership_number: string | null;
  status: string;
  joined_at: string | null;
  expires_at: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  locale: string | null;
  email: string | null;
};

type DetailsResponse = {
  success: boolean;
  member?: Member;
  history?: HistoryEntry[];
  message?: string;
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("fr-TN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

function statusClass(status: string) {
  switch (status) {
    case "active":
      return "bg-green-100 text-green-800";
    case "pending":
      return "bg-yellow-100 text-yellow-800";
    case "suspended":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function statusLabel(status: string | null) {
  if (!status) return "—";

  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default async function MemberDetailPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const messages = await searchParams;

  if (!uuidPattern.test(id)) notFound();

  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    redirect("/auth/login");
  }

  const { data, error } = await supabase.rpc(
    "admin_get_member_details",
    {
      p_member_id: id,
    }
  );

  const result = data as DetailsResponse | null;

  if (error || !result?.success || !result.member) {
    if (error?.message?.toLowerCase().includes("not found")) {
      notFound();
    }

    return (
      <div className="space-y-4">
        <Link
          href="/protected/members"
          className="text-sm text-primary hover:underline"
        >
          ← Back to Members
        </Link>

        <div className="rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-800">
          {error?.message || "Unable to load this member profile."}
        </div>
      </div>
    );
  }

  const member = result.member;
  const history = Array.isArray(result.history)
    ? result.history
    : [];

  return (
    <div className="mx-auto max-w-5xl space-y-8">

      {/* HEADER */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            CTGC Administration / Members
          </p>

          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            Member Profile
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Membership record and administrative information.
          </p>
        </div>

        <Link
          href="/protected/members"
          className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
        >
          ← Members Directory
        </Link>
      </div>

      {/* NOTIFICATIONS */}

      {messages.success && (
        <div
          role="status"
          className="rounded-lg border border-green-300 bg-green-50 p-4 text-sm text-green-800"
        >
          {messages.success}
        </div>
      )}

      {messages.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800"
        >
          {messages.error}
        </div>
      )}

      {/* MEMBER IDENTITY */}

      <section className="rounded-xl border bg-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

          {member.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={member.avatar_url}
              alt=""
              className="h-16 w-16 rounded-full border object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-2xl font-semibold">
              {(member.full_name || "M")
                .trim()
                .charAt(0)
                .toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-semibold">
              {member.full_name || "Unnamed member"}
            </h2>

            <p className="mt-1 break-all text-sm text-muted-foreground">
              {member.email || "No email"}
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              {member.phone || "No phone number"}
            </p>
          </div>

          <span
            className={`inline-flex w-fit rounded-full px-3 py-1.5 text-sm font-semibold ${statusClass(
              member.status
            )}`}
          >
            {statusLabel(member.status)}
          </span>
        </div>
      </section>

      {/* MEMBERSHIP INFORMATION */}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            Membership Number
          </p>

          <p className="mt-2 break-all text-xl font-bold">
            {member.membership_number || "Not assigned"}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            Membership Start
          </p>

          <p className="mt-2 text-lg font-semibold">
            {formatDate(member.joined_at)}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            Membership Expiry
          </p>

          <p className="mt-2 text-lg font-semibold">
            {formatDate(member.expires_at)}
          </p>
        </div>

      </section>

      {/* ACCOUNT INFORMATION */}

      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-lg font-semibold">
          Account Information
        </h2>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2">

          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              Account ID
            </dt>

            <dd className="mt-1 break-all text-sm">
              {member.user_id}
            </dd>
          </div>

          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              Preferred Language
            </dt>

            <dd className="mt-1 text-sm">
              {member.locale || "Not specified"}
            </dd>
          </div>

          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              Record Created
            </dt>

            <dd className="mt-1 text-sm">
              {formatDate(member.created_at)}
            </dd>
          </div>

          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              Last Updated
            </dt>

            <dd className="mt-1 text-sm">
              {formatDate(member.updated_at)}
            </dd>
          </div>

        </dl>
      </section>

      {/* INTERNAL NOTES */}

      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-lg font-semibold">
          Internal Administrative Notes
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Private notes for authorized CTGC administrators.
        </p>

        <form
          action={updateMemberNotesAction}
          className="mt-4 space-y-3"
        >
          <input
            type="hidden"
            name="member_id"
            value={member.id}
          />

          <textarea
            name="internal_notes"
            defaultValue={member.internal_notes || ""}
            maxLength={5000}
            rows={5}
            placeholder="Add internal administrative notes..."
            className="w-full rounded-md border bg-background p-3 text-sm"
          />

          <button
            type="submit"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Save Administrative Notes
          </button>
        </form>
      </section>

      {/* MEMBERSHIP HISTORY */}

      <section className="overflow-hidden rounded-xl border bg-card">

        <div className="border-b p-6">
          <h2 className="text-lg font-semibold">
            Membership History
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Chronological record of membership changes.
          </p>
        </div>

        {history.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">
            No membership history is available.
          </p>
        ) : (
          <ol className="divide-y">

            {history.map((entry) => (
              <li key={entry.id} className="p-5 sm:p-6">

                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">

                  <div>
                    <p className="font-medium">
                      {statusLabel(entry.old_status)}
                      {" → "}
                      {statusLabel(entry.new_status)}
                    </p>

                    {entry.membership_number && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        Membership number: {entry.membership_number}
                      </p>
                    )}
                  </div>

                  <time className="text-xs text-muted-foreground">
                    {formatDate(entry.created_at)}
                  </time>

                </div>

                <p className="mt-2 text-sm text-muted-foreground">
                  Changed by:{" "}
                  {entry.changed_by_name ||
                    entry.changed_by_email ||
                    "System / unavailable"}
                </p>

                {entry.note && (
                  <p className="mt-2 whitespace-pre-wrap rounded-md bg-muted/50 p-3 text-sm">
                    {entry.note}
                  </p>
                )}

              </li>
            ))}

          </ol>
        )}

      </section>

    </div>
  );
}
