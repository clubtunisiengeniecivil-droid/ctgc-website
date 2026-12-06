import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Banknote, Building2, Clock3, GraduationCap, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ApplyPanel } from "./apply-panel";

export const instant = false;

type Listing = {
  id: string;
  title: string;
  company_name: string;
  listing_type: string;
  location_city: string | null;
  location_country: string;
  is_remote: boolean;
  description: string;
  requirements: string | null;
  specialization: string | null;
  study_level: string | null;
  duration_months: number | null;
  is_paid: boolean;
  salary_range: string | null;
  application_url: string | null;
};

const typeLabels: Record<string, string> = {
  internship: "Internship",
  pfe: "PFE project",
  full_time: "Full-time",
  part_time: "Part-time",
  freelance: "Freelance",
};

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("job_listings")
    .select(
      "id, title, company_name, listing_type, location_city, location_country, is_remote, description, requirements, specialization, study_level, duration_months, is_paid, salary_range, application_url",
    )
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (!data) notFound();
  const listing = data as Listing;

  await supabase.rpc("increment_job_view", { p_listing_id: id });

  const { data: claims } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(claims?.claims?.sub);

  let alreadyApplied = false;
  if (isSignedIn) {
    const { data: existing } = await supabase
      .from("job_applications")
      .select("id")
      .eq("listing_id", id)
      .maybeSingle();
    alreadyApplied = Boolean(existing);
  }

  const location = listing.is_remote
    ? "Remote"
    : [listing.location_city, listing.location_country].filter(Boolean).join(", ");

  return (
    <main className="mx-auto max-w-4xl px-5 py-12 text-foreground">
      <Link
        href="/opportunities"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={15} /> All opportunities
      </Link>

      <article className="mt-6 rounded-2xl border bg-card p-6 text-card-foreground shadow-sm md:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-muted">
            <Building2 className="text-muted-foreground" size={26} />
          </div>
          <div className="min-w-0">
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-950 dark:text-blue-200">
              {typeLabels[listing.listing_type] ?? listing.listing_type}
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
              {listing.title}
            </h1>
            <p className="mt-1 text-muted-foreground">{listing.company_name}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 border-y py-5 text-sm text-muted-foreground sm:grid-cols-2">
          <span className="flex items-center gap-2">
            <MapPin size={15} /> {location}
          </span>
          {listing.duration_months && (
            <span className="flex items-center gap-2">
              <Clock3 size={15} /> {listing.duration_months} month
              {listing.duration_months > 1 ? "s" : ""}
            </span>
          )}
          <span className="flex items-center gap-2">
            <Banknote size={15} />
            {listing.is_paid ? listing.salary_range || "Paid" : "Unpaid"}
          </span>
          {(listing.specialization || listing.study_level) && (
            <span className="flex items-center gap-2">
              <GraduationCap size={15} />
              {[listing.specialization, listing.study_level].filter(Boolean).join(" · ")}
            </span>
          )}
        </div>

        <section className="mt-6 space-y-6">
          <div>
            <h2 className="font-semibold text-foreground">Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-muted-foreground">
              {listing.description}
            </p>
          </div>
          {listing.requirements && (
            <div>
              <h2 className="font-semibold text-foreground">Requirements</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-muted-foreground">
                {listing.requirements}
              </p>
            </div>
          )}
        </section>
      </article>

      <ApplyPanel
        listingId={listing.id}
        isSignedIn={isSignedIn}
        alreadyApplied={alreadyApplied}
        externalUrl={listing.application_url}
      />
    </main>
  );
}