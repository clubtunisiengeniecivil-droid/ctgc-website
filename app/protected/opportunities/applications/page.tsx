import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Mail, Phone, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { setApplicationStatus } from "../actions";
import { CvLink } from "./cv-link";

export const instant = false;

type Application = {
  id: string;
  listing_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  cv_path: string;
  cover_note: string | null;
  status: string;
  created_at: string;
  listing_title: string;
  listing_company: string;
};

const statusStyles: Record<string, string> = {
  submitted: "bg-blue-100 text-blue-800",
  viewed: "bg-slate-100 text-slate-700",
  shortlisted: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  withdrawn: "bg-amber-100 text-amber-800",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default async function JobApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string; status?: string }>;
}) {
  const query = await searchParams;

  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claims?.claims) redirect("/auth/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/member");

  const { data, error } = await supabase.rpc("admin_list_job_applications", {
    p_listing_id: query.listing ?? null,
    p_status: query.status ?? null,
  });

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-card p-8">
        <h1 className="text-xl font-bold">Applications unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
      </div>
    );
  }

  const applications = (data ?? []) as Application[];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/protected/opportunities"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={15} /> Opportunities
        </Link>

        <h1 className="mt-3 flex items-center gap-2 text-3xl font-bold tracking-tight">
          <Users size={26} /> Applications
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {applications.length} application
          {applications.length === 1 ? "" : "s"} received.
        </p>
      </div>

      {applications.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No applications yet.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <article key={app.id} className="rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{app.full_name}</h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusStyles[app.status] ?? ""
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {app.listing_title} · {app.listing_company}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <a
                      href={`mailto:${app.email}`}
                      className="flex items-center gap-1 hover:text-foreground"
                    >
                      <Mail size={13} /> {app.email}
                    </a>
                    {app.phone && (
                      <span className="flex items-center gap-1">
                        <Phone size={13} /> {app.phone}
                      </span>
                    )}
                    <span>{formatDate(app.created_at)}</span>
                  </div>
                </div>

                <CvLink applicationId={app.id} />
              </div>

              {app.cover_note && (
                <p className="mt-4 whitespace-pre-line rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">
                  {app.cover_note}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                {["viewed", "shortlisted", "rejected"].map((status) => (
                  <form key={status} action={setApplicationStatus}>
                    <input
                      type="hidden"
                      name="application_id"
                      value={app.id}
                    />
                    <input type="hidden" name="status" value={status} />
                    <button
                      type="submit"
                      disabled={app.status === status}
                      className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-40"
                    >
                      Mark {status}
                    </button>
                  </form>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}