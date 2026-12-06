import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { createListing } from "../actions";

export const instant = false;
const inputClass = "w-full rounded-lg border bg-background px-3 py-2.5 text-sm";

export default async function NewListingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claims?.claims) redirect("/auth/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/member");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/protected/opportunities"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={15} /> Opportunities
        </Link>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">
          Add a listing
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Publish an internship, PFE subject or job. Candidates apply through
          CTGC unless you add an external link.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <form action={createListing} className="space-y-6">
        <section className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Basics</h2>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Title *</span>
            <input
              name="title"
              required
              maxLength={200}
              placeholder="Site engineer intern"
              className={inputClass}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Company *</span>
              <input
                name="company_name"
                required
                maxLength={200}
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Type *</span>
              <select
                name="listing_type"
                defaultValue="internship"
                className={inputClass}
              >
                <option value="internship">Internship</option>
                <option value="pfe">PFE project</option>
                <option value="full_time">Full-time</option>
                <option value="part_time">Part-time</option>
                <option value="freelance">Freelance</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Description *</span>
            <textarea
              name="description"
              required
              rows={6}
              minLength={20}
              className={inputClass}
            />
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Requirements</span>
            <textarea name="requirements" rows={4} className={inputClass} />
          </label>
        </section>

        <section className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Location and terms</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">City</span>
              <input
                name="location_city"
                placeholder="Tunis"
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Country</span>
              <input
                name="location_country"
                defaultValue="Tunisia"
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Specialization</span>
              <input
                name="specialization"
                placeholder="Structures, Geotechnics, Roads..."
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Study level</span>
              <input
                name="study_level"
                placeholder="2nd year, final year, graduate"
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Duration (months)</span>
              <input
                name="duration_months"
                type="number"
                min={1}
                max={60}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Pay or salary range</span>
              <input
                name="salary_range"
                placeholder="Optional, for example 600-800 TND"
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="is_paid" defaultChecked />
              Paid
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="is_remote" />
              Remote
            </label>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Applications and visibility</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">External application link</span>
              <input
                name="application_url"
                type="url"
                placeholder="https://..."
                className={inputClass}
              />
              <span className="text-xs text-muted-foreground">
                Leave empty to collect applications and CVs through CTGC.
              </span>
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Contact email (private)</span>
              <input
                name="application_email"
                type="email"
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Contact name (private)</span>
              <input name="contact_name" className={inputClass} />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Expires on</span>
              <input name="expires_at" type="date" className={inputClass} />
              <span className="text-xs text-muted-foreground">
                The listing disappears from the public page after this date.
              </span>
            </label>
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            name="intent"
            value="publish"
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
          >
            Publish now
          </button>
          <button
            type="submit"
            name="intent"
            value="draft"
            className="rounded-lg border px-5 py-2.5 text-sm font-semibold hover:bg-muted"
          >
            Save as pending
          </button>
        </div>
      </form>
    </div>
  );
}