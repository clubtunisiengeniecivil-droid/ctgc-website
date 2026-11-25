import CampaignActions from "./campaign-actions";
import CampaignForm from "./campaign-form";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  Users,
  UserRoundPlus,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
export const instant = false;

type Campaign = {
  id: string;
  name_fr: string;
  name_en: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  total_applications: number;
  submitted: number;
  under_review: number;
  interview: number;
  accepted: number;
  rejected: number;
  waitlisted: number;
  withdrawn: number;
  description_fr: string | null;
  description_en: string | null;
};

type Application = {
  id: string;
  full_name: string;
  email: string;
  status: string;
  submitted_at: string;
  campaign_name_fr: string | null;
  campaign_name_en: string | null;
};

type DashboardData = {
  success: boolean;
  total_campaigns: number;
  campaigns: Campaign[];
};

type ApplicationsData = {
  success: boolean;
  total_applications: number;
  applications: Application[];
};

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("fr-TN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    submitted: "Submitted",
    under_review: "Under review",
    interview: "Interview",
    accepted: "Accepted",
    rejected: "Rejected",
    waitlisted: "Waitlisted",
    withdrawn: "Withdrawn",
    open: "Open",
    closed: "Closed",
    draft: "Draft",
  };

  return labels[status] ?? status;
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <Icon size={19} className="text-muted-foreground" />
      </div>
      <p className="mt-3 text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

export default async function ProtectedPage() {
  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  if (authError || !authData?.claims) {
    redirect("/auth/login");
  }

  const [
    { data: campaignResult, error: campaignError },
    { data: applicationResult, error: applicationError },
  ] = await Promise.all([
    supabase.rpc("get_recruitment_campaign_dashboard"),
    supabase.rpc("search_recruitment_applications", {
      p_limit: 5,
      p_offset: 0,
    }),
  ]);

  const dashboard = campaignResult as DashboardData | null;
  const applicationData = applicationResult as ApplicationsData | null;

  const hasAdminError =
    campaignError ||
    !dashboard?.success;

  if (hasAdminError) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-destructive/30 p-6">
        <div className="flex items-center gap-3">
          <AlertCircle className="text-destructive" />
          <h1 className="text-lg font-semibold">
            Administrator access required
          </h1>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Your session is active, but the database did not authorize
          access to the administration dashboard.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          {campaignError?.message ?? "Unable to retrieve dashboard data."}
        </p>
      </div>
    );
  }

  const campaigns = dashboard.campaigns ?? [];
  const applications = applicationData?.applications ?? [];

  const totalApplications =
    applicationData?.total_applications ?? 0;

  const openCampaigns = campaigns.filter(
    (campaign) => campaign.status === "open",
  ).length;

  const pendingApplications = campaigns.reduce(
    (total, campaign) =>
      total + campaign.submitted + campaign.under_review,
    0,
  );

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={20} className="text-primary" />
            <span className="text-sm font-medium text-muted-foreground">
              Super Admin Workspace
            </span>
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome to the CTGC administration portal.
          </p>
        </div>

        <div className="rounded-lg border px-4 py-2 text-sm">
          <span className="text-muted-foreground">System status: </span>
          <span className="font-medium text-green-600">
            Connected
          </span>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total campaigns"
          value={dashboard.total_campaigns}
          description="All recruitment campaigns"
          icon={CalendarDays}
        />
        <StatCard
          title="Open campaigns"
          value={openCampaigns}
          description="Currently accepting applications"
          icon={Users}
        />
        <StatCard
          title="Total applications"
          value={totalApplications}
          description="All submitted applications"
          icon={UserRoundPlus}
        />
        <StatCard
          title="Pending applications"
          value={pendingApplications}
          description="Submitted or under review"
          icon={Clock}
        />
      </section>

      <section
        id="campaigns"
        className="scroll-mt-8 space-y-4"
      >
        <CampaignForm />
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">
              Recruitment campaigns
            </h2>
            <p className="text-sm text-muted-foreground">
              Overview of your recruitment campaigns.
            </p>
          </div>
          <CalendarDays className="text-muted-foreground" />
        </div>

        {campaigns.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <CalendarDays
              className="mx-auto text-muted-foreground"
              size={32}
            />
            <h3 className="mt-3 font-semibold">
              No campaigns yet
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Your recruitment campaigns will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {campaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="rounded-xl border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">
                      {campaign.name_en}
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {campaign.name_fr}
                    </p>
                  </div>
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                    {statusLabel(campaign.status)}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Applications
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {campaign.total_applications}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Under review
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {campaign.under_review}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex justify-between border-t pt-3 text-xs text-muted-foreground">
                  <span>Start: {formatDate(campaign.start_date)}</span>
                  <span>End: {formatDate(campaign.end_date)}</span>
                </div>
                <CampaignActions campaign={campaign} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section
        id="applications"
        className="scroll-mt-8 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">
              Recent applications
            </h2>
            <p className="text-sm text-muted-foreground">
              The latest recruitment applications.
            </p>
          </div>
          <UserRoundPlus className="text-muted-foreground" />
        </div>

        {applicationError ? (
          <div className="rounded-xl border border-destructive/30 p-5 text-sm">
            Unable to retrieve applications: {applicationError.message}
          </div>
        ) : applications.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <UserRoundPlus
              className="mx-auto text-muted-foreground"
              size={32}
            />
            <h3 className="mt-3 font-semibold">
              No applications yet
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Applications will appear here when candidates submit them.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Applicant</th>
                  <th className="px-4 py-3 font-medium">Campaign</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {applications.map((application) => (
                  <tr key={application.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">
                        {application.full_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {application.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {application.campaign_name_en ??
                        application.campaign_name_fr ??
                        "General application"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs">
                        {statusLabel(application.status)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDate(application.submitted_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <ArrowUpRight size={14} />
        CTGC administration · Data retrieved from Supabase
      </div>
    </div>
  );
}
