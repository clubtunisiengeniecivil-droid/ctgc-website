
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Briefcase, Eye, Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export const instant = false;

async function setListingStatus(formData: FormData) {
  "use server";

  const id = formData.get("id");
  const status = formData.get("status");

  if (
    typeof id !== "string" ||
    !id ||
    (status !== "published" && status !== "rejected")
  ) {
    return;
  }

  const supabase = await createClient();
  const { data: claims, error } = await supabase.auth.getClaims();

  if (error || !claims?.claims) return;

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return;

  await supabase.from("job_listings").update({ status }).eq("id", id);
  revalidatePath("/protected/opportunities");
}

type Listing = {
  id: string;
  title: string;
  company_name: string;
  listing_type: string;
  status: string;
  view_count: number;
  created_at: string;
  expires_at: string | null;
};

const statusStyles: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  published: "bg-green-100 text-green-800",
  closed: "bg-slate-100 text-slate-600",
  rejected: "bg-red-100 text-red-800",
};

export default async function AdminOpportunitiesPage() {
  const supabase = await createClient();

  const { data: claims, error } = await supabase.auth.getClaims();
  if (error || !claims?.claims) redirect("/auth/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/member");

  const { data: listingsRaw } = await supabase
    .from("job_listings")
    .select(
      "id, title, company_name, listing_type, status, view_count, created_at, expires_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const listings = (listingsRaw ?? []) as Listing[];
  const pending = listings.filter((l) => l.status === "pending");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Briefcase size={17} /> CTGC Administration
          </div>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Opportunities
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Review submitted listings and manage the public job board.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/protected/opportunities/applications"
            className="rounded-lg border px-4 py-2.5 text-sm font-semibold hover:bg-muted"
          >
            View applications
          </Link>

          <Link
            href="/protected/opportunities/new"
            className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
          >
            Add listing
          </Link>
        </div>
      </div>

      {pending.length > 0 && (
        <section className="rounded-xl border border-amber-300 bg-amber-50/50 p-5">
          <h2 className="font-semibold text-amber-900">
            {pending.length} listing{pending.length > 1 ? "s" : ""} awaiting
            review
          </h2>
        </section>
      )}

      <section className="overflow-hidden rounded-xl border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Listing</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Views</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y">
            {listings.map((listing) => (
              <tr key={listing.id} className="hover:bg-muted/20">
                <td className="px-4 py-3">
                  <p className="font-medium">{listing.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {listing.company_name}
                  </p>
                </td>

                <td className="px-4 py-3 text-muted-foreground">
                  {listing.listing_type}
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      statusStyles[listing.status] ?? ""
                    }`}
                  >
                    {listing.status}
                  </span>
                </td>

                <td className="px-4 py-3 text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Eye size={13} /> {listing.view_count}
                  </span>
                </td>

                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/protected/opportunities/applications?listing=${listing.id}`}
                      className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
                    >
                      Applicants
                    </Link>

                    {listing.status !== "published" && (
                      <form action={setListingStatus}>
                        <input type="hidden" name="id" value={listing.id} />
                        <input
                          type="hidden"
                          name="status"
                          value="published"
                        />
                        <button
                          className="inline-flex items-center gap-1 rounded-md bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-green-500"
                          type="submit"
                        >
                          <Check size={13} /> Publish
                        </button>
                      </form>
                    )}

                    {listing.status !== "rejected" && (
                      <form action={setListingStatus}>
                        <input type="hidden" name="id" value={listing.id} />
                        <input
                          type="hidden"
                          name="status"
                          value="rejected"
                        />
                        <button
                          className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
                          type="submit"
                        >
                          <X size={13} /> Reject
                        </button>
                      </form>
                    )}
                  </div>
                </td>
              </tr>
            ))}

            {listings.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-sm text-muted-foreground"
                >
                  No opportunity listings found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
