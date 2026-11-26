
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export const instant = false;
type Application = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  institution: string | null;
  study_level: string | null;
  specialization: string | null;
  status: string;
  submitted_at: string;
  campaign_name_fr: string | null;
  campaign_name_en: string | null;
  department_name_fr: string | null;
  department_name_en: string | null;
};

type ApplicationsResponse = {
  success: boolean;
  total_applications: number;
  applications: Application[];
  message?: string;
};

type Campaign = {
  id: string;
  name_fr: string;
  name_en: string;
};

type Department = {
  id: string;
  name_fr: string;
  name_en: string;
};

const PAGE_SIZE = 15;

const statuses = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under review" },
  { value: "interview", label: "Interview" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "withdrawn", label: "Withdrawn" },
];

function statusLabel(status: string) {
  return statuses.find((item) => item.value === status)?.label ?? status;
}

function statusStyle(status: string) {
  switch (status) {
    case "accepted":
      return "bg-green-100 text-green-800";
    case "rejected":
      return "bg-red-100 text-red-800";
    case "interview":
      return "bg-purple-100 text-purple-800";
    case "under_review":
      return "bg-blue-100 text-blue-800";
    case "waitlisted":
      return "bg-yellow-100 text-yellow-800";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    status?: string;
    campaign?: string;
    department?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;

  const search = params.search?.trim() ?? "";
  const status = statuses.some((item) => item.value === params.status)
    ? params.status!
    : "";
  const campaign = params.campaign ?? "";
  const department = params.department ?? "";

  const requestedPage = Number(params.page ?? "1");
  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();

  if (!claims?.claims) {
    redirect("/auth/login");
  }

  const [applicationsResult, campaignsResult, departmentsResult] =
    await Promise.all([
      supabase.rpc("search_recruitment_applications", {
        p_search: search || null,
        p_status: status || null,
        p_campaign_id: campaign || null,
        p_department_id: department || null,
        p_limit: PAGE_SIZE,
        p_offset: (currentPage - 1) * PAGE_SIZE,
      }),
      supabase
        .from("recruitment_campaigns")
        .select("id, name_fr, name_en")
        .order("created_at", { ascending: false }),
      supabase
        .from("departments")
        .select("id, name_fr, name_en")
        .eq("is_active", true)
        .order("name_en"),
    ]);

  const response =
    applicationsResult.data as unknown as ApplicationsResponse | null;

  const applicationsError = applicationsResult.error;
  const applicationsErrorMessage =
    applicationsError?.message ??
    (response?.success === false
      ? response.message || "The database could not retrieve the applications."
      : null);
  const campaigns = (campaignsResult.data ?? []) as Campaign[];
  const departments = (departmentsResult.data ?? []) as Department[];

  const applications = response?.applications ?? [];
  const total = Number(response?.total_applications ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function pageUrl(page: number) {
    const query = new URLSearchParams();

    if (search) query.set("search", search);
    if (status) query.set("status", status);
    if (campaign) query.set("campaign", campaign);
    if (department) query.set("department", department);

    query.set("page", String(page));

    return `/protected/applications?${query.toString()}`;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            CTGC Administration
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            Applications
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage recruitment applications and review candidates.
          </p>
        </div>

        <Link
          href="/protected"
          className="text-sm font-medium text-primary hover:underline"
        >
          ← Back to dashboard
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            Matching applications
          </p>
          <p className="mt-2 text-3xl font-bold">{total}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            Current page
          </p>
          <p className="mt-2 text-3xl font-bold">
            {currentPage} / {totalPages}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            Displaying
          </p>
          <p className="mt-2 text-3xl font-bold">
            {applications.length}
          </p>
        </div>
      </div>

      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 text-lg font-semibold">
          Search and filters
        </h2>

        <form
          method="GET"
          action="/protected/applications"
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
        >
          <div className="space-y-2">
            <label htmlFor="search" className="text-sm font-medium">
              Search candidate
            </label>
            <input
              id="search"
              name="search"
              type="search"
              defaultValue={search}
              placeholder="Name, email or phone..."
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="status" className="text-sm font-medium">
              Application status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={status}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            >
              <option value="">All statuses</option>
              {statuses.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="campaign" className="text-sm font-medium">
              Recruitment campaign
            </label>
            <select
              id="campaign"
              name="campaign"
              defaultValue={campaign}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            >
              <option value="">All campaigns</option>
              {campaigns.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name_en || item.name_fr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="department" className="text-sm font-medium">
              Department
            </label>
            <select
              id="department"
              name="department"
              defaultValue={department}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            >
              <option value="">All departments</option>
              {departments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name_en || item.name_fr}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-4">
            <button
              type="submit"
              className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Apply filters
            </button>

            <Link
              href="/protected/applications"
              className="rounded-lg border px-5 py-2 text-sm font-medium hover:bg-muted"
            >
              Clear filters
            </Link>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h2 className="text-lg font-semibold">
              Candidate applications
            </h2>
            <p className="text-sm text-muted-foreground">
              {total} matching application{total === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        {applicationsErrorMessage ? (
          <div
            role="alert"
            className="p-6 text-sm text-red-600"
          >
            Unable to retrieve applications: {applicationsErrorMessage}
          </div>
        ) : applications.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-semibold">No applications found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">Candidate</th>
                  <th className="px-5 py-3 font-medium">Campaign</th>
                  <th className="px-5 py-3 font-medium">Department</th>
                  <th className="px-5 py-3 font-medium">Study level</th>
                  <th className="px-5 py-3 font-medium">Submitted</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {applications.map((application) => (
                  <tr key={application.id} className="hover:bg-muted/30">
                    <td className="px-5 py-4">
                      <Link
                        href={`/protected/applications/${application.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {application.full_name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {application.email}
                      </p>
                      {application.phone && (
                        <p className="text-xs text-muted-foreground">
                          {application.phone}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      {application.campaign_name_en ||
                        application.campaign_name_fr ||
                        "—"}
                    </td>

                    <td className="px-5 py-4">
                      {application.department_name_en ||
                        application.department_name_fr ||
                        "—"}
                    </td>

                    <td className="px-5 py-4">
                      {application.study_level || "—"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {formatDate(application.submitted_at)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${statusStyle(
                          application.status
                        )}`}
                      >
                        {statusLabel(application.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!applicationsErrorMessage && total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t p-5">
            <p className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </p>

            <div className="flex gap-2">
              {currentPage > 1 && (
                <Link
                  href={pageUrl(currentPage - 1)}
                  className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
                >
                  Previous
                </Link>
              )}

              {currentPage < totalPages && (
                <Link
                  href={pageUrl(currentPage + 1)}
                  className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
