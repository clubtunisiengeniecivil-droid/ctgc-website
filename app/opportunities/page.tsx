import Link from "next/link";
import { Briefcase, MapPin, Clock3, Banknote } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
export const instant = false;
type Listing = {
  id: string;
  title: string;
  company_name: string;
  company_logo_url: string | null;
  listing_type: string;
  location_city: string | null;
  location_country: string;
  is_remote: boolean;
  specialization: string | null;
  study_level: string | null;
  is_paid: boolean;
  duration_months: number | null;
  published_at: string | null;
};

const typeLabels: Record<string, string> = {
  internship: "Internship",
  pfe: "PFE project",
  full_time: "Full-time",
  part_time: "Part-time",
  freelance: "Freelance",
};

function formatDate(value: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; specialization?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("job_listings")
    .select(
      "id, title, company_name, company_logo_url, listing_type, location_city, location_country, is_remote, specialization, study_level, is_paid, duration_months, published_at",
    )
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(50);

  if (params.type) {
    query = query.eq("listing_type", params.type);
  }

  if (params.specialization) {
    query = query.ilike("specialization", `%${params.specialization}%`);
  }

  const { data: listingsRaw } = await query;
  const listings = (listingsRaw ?? []) as Listing[];

  return (
    <main className="mx-auto max-w-5xl px-5 py-14 md:py-20">
      <div className="mb-10">
        <div className="text-sm font-semibold uppercase tracking-wider text-blue-700">
          Opportunities
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Internships, PFE projects and jobs for civil engineers
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Open to every civil engineering student and young engineer in
          Tunisia. Create a free account to apply directly.
        </p>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        <Link
          href="/opportunities"
          className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
            !params.type
              ? "border-blue-700 bg-blue-50 text-blue-800"
              : "border-border text-muted-foreground hover:bg-muted"
          }`}
        >
          All
        </Link>
        {Object.entries(typeLabels).map(([key, label]) => (
          <Link
            key={key}
            href={`/opportunities?type=${key}`}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
              params.type === key
                ? "border-blue-700 bg-blue-50 text-blue-800"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {listings.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <Briefcase className="mx-auto text-muted-foreground" size={32} />
          <p className="mt-4 font-semibold">No listings right now</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a free account and set a job alert to get notified.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {listings.map((listing) => (
            <Link
              key={listing.id}
              href={`/opportunities/${listing.id}`}
              className="block rounded-xl border border-border bg-card p-5 transition hover:border-blue-300 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-foreground">
                      {listing.title}
                    </h2>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                      {typeLabels[listing.listing_type] ?? listing.listing_type}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {listing.company_name}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin size={13} />
                      {listing.is_remote
                        ? "Remote"
                        : listing.location_city || listing.location_country}
                    </span>
                    {listing.duration_months && (
                      <span className="flex items-center gap-1">
                        <Clock3 size={13} />
                        {listing.duration_months} month
                        {listing.duration_months > 1 ? "s" : ""}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Banknote size={13} />
                      {listing.is_paid ? "Paid" : "Unpaid"}
                    </span>
                  </div>
                </div>

                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDate(listing.published_at)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}