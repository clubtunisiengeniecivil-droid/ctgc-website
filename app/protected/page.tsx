
import { connection } from "next/server";
import Link from "next/link";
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
  UserCheck,
  UserX,
  Hourglass,
  ExternalLink,
  Activity,
  RefreshCw,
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

type MembershipStatistics = {
  total_members: number;
  active_members: number;
  pending_members: number;
  suspended_members: number;
  expired_members: number;
  rejected_members: number;
  expiring_within_7_days: number;
  expiring_within_30_days: number;
  expiring_within_60_days: number;
  past_expiry_date: number;
  new_members_last_12_months: number;
  monthly_membership_growth: {
    month: string;
    new_members: number;
  }[];
};

type MembershipDashboardData = {
  success: boolean;
  generated_at?: string;
  statistics?: MembershipStatistics;
  message?: string;
};

type MembershipActivity = {
  id: string;
  member_id: string;
  member_name: string;
  membership_number: string | null;
  old_status: string | null;
  new_status: string;
  note: string | null;
  created_at: string;
  actor_name: string | null;
};

type MembershipActivityData = {
  success: boolean;
  activity: MembershipActivity[];
};

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("fr-TN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("fr-TN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatMonth(value: string) {
  const [year, month] = value.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);

  return new Intl.DateTimeFormat("fr-TN", {
    month: "short",
    year: "2-digit",
  }).format(date);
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
    active: "Active",
    suspended: "Suspended",
    expired: "Expired",
    pending: "Pending",
  };

  return labels[status] ?? status.replaceAll("_", " ");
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
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <Icon size={19} className="shrink-0 text-muted-foreground" />
      </div>
      <p className="mt-3 text-3xl font-bold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

function QuickAction({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 rounded-xl border bg-card p-4 transition hover:border-primary/50 hover:bg-muted/40"
    >
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </div>
      <ArrowUpRight
        size={18}
        className="shrink-0 text-muted-foreground transition group-hover:text-primary"
      />
    </Link>
  );
}

function ActivityIcon({ status }: { status: string }) {
  if (status === "active") {
    return <UserCheck size={17} className="text-green-600" />;
  }

  if (status === "suspended" || status === "rejected") {
    return <UserX size={17} className="text-destructive" />;
  }

  if (status === "expired") {
    return <Clock size={17} className="text-muted-foreground" />;
  }

  return <RefreshCw size={17} className="text-primary" />;
}

export default async function ProtectedPage() {
    await connection();

  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  if (authError || !authData?.claims) {
    redirect("/auth/login");
  }

  const [
    { data: campaignResult, error: campaignError },
    { data: applicationResult, error: applicationError },
    { data: membershipResult, error: membershipError },
    { data: activityResult, error: activityError },
  ] = await Promise.all([
    supabase.rpc("get_recruitment_campaign_dashboard"),
    supabase.rpc("search_recruitment_applications", {
      p_limit: 5,
      p_offset: 0,
    }),
    supabase.rpc("get_membership_dashboard"),
    supabase.rpc("admin_get_recent_membership_activity", {
      p_limit: 10,
    }),
  ]);

  const dashboard = campaignResult as DashboardData | null;
  const applicationData = applicationResult as ApplicationsData | null;
  const membershipDashboard =
    membershipResult as MembershipDashboardData | null;
  const activityData = activityResult as MembershipActivityData | null;

  const membershipStats = membershipDashboard?.statistics;
  const activity = activityData?.activity ?? [];

  const hasAdminError = campaignError || !dashboard?.success;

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
          Your session is active, but the database did not authorize access
          to the administration dashboard.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          {campaignError?.message ?? "Unable to retrieve dashboard data."}
        </p>
      </div>
    );
  }

  const campaigns = dashboard.campaigns ?? [];
  const applications = applicationData?.applications ?? [];
  const totalApplications = applicationData?.total_applications ?? 0;

  const openCampaigns = campaigns.filter(
    (campaign) => campaign.status === "open",
  ).length;

  const pendingApplications = campaigns.reduce(
    (total, campaign) =>
      total + campaign.submitted + campaign.under_review,
    0,
  );

  const growth = membershipStats?.monthly_membership_growth ?? [];
  const maxGrowth = Math.max(1, ...growth.map((item) => item.new_members));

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
            CTGC administration overview and operational activity.
          </p>
        </div>

        <div className="rounded-lg border px-4 py-2 text-sm">
          <span className="text-muted-foreground">System status: </span>
          <span className="font-medium text-green-600">Connected</span>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Membership overview</h2>
          <p className="text-sm text-muted-foreground">
            Current membership statistics from the CTGC database.
          </p>
        </div>

        {membershipError || !membershipDashboard?.success || !membershipStats ? (
          <div className="rounded-xl border border-destructive/30 p-5">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="text-destructive" />
              <p className="font-medium">Membership statistics unavailable</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {membershipError?.message ??
                membershipDashboard?.message ??
                "The membership dashboard did not return statistics. Recruitment data remains available."}
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <StatCard
                title="Total members"
                value={membershipStats.total_members}
                description="All membership records"
                icon={Users}
              />
              <StatCard
                title="Active members"
                value={membershipStats.active_members}
                description="Currently active"
                icon={UserCheck}
              />
              <StatCard
                title="Pending members"
                value={membershipStats.pending_members}
                description="Awaiting processing"
                icon={Hourglass}
              />
              <StatCard
                title="Expired members"
                value={membershipStats.expired_members}
                description="Membership has expired"
                icon={Clock}
              />
              <StatCard
                title="Suspended members"
                value={membershipStats.suspended_members}
                description="Temporarily suspended"
                icon={UserX}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-xl border bg-card p-5">
                <p className="text-sm text-muted-foreground">
                  Expiring within 7 days
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums">
                  {membershipStats.expiring_within_7_days}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Active memberships nearing expiry
                </p>
              </div>
              <div className="rounded-xl border bg-card p-5">
                <p className="text-sm text-muted-foreground">
                  Expiring within 30 days
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums">
                  {membershipStats.expiring_within_30_days}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Plan renewal follow-up
                </p>
              </div>
              <div className="rounded-xl border bg-card p-5">
                <p className="text-sm text-muted-foreground">
                  New members · last 12 months
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums">
                  {membershipStats.new_members_last_12_months}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Membership records created
                </p>
              </div>
            </div>

            {membershipStats.past_expiry_date > 0 && (
              <div className="flex flex-col gap-3 rounded-xl border border-amber-300/60 bg-amber-50/60 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between dark:bg-amber-950/20 dark:text-amber-100">
                <div>
                  <p className="font-semibold">
                    {membershipStats.past_expiry_date} active membership(s)
                    have passed their expiry date
                  </p>
                  <p className="mt-1 text-sm opacity-80">
                    Review these records and update their membership status.
                  </p>
                </div>
                <Link
                  href="/protected/members"
                  className="inline-flex w-fit items-center gap-2 rounded-lg border border-current/20 px-3 py-2 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Review members <ArrowUpRight size={15} />
                </Link>
              </div>
            )}

            {growth.length > 0 && (
              <div className="rounded-xl border bg-card p-5">
                <div className="mb-5 flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-semibold">Membership growth</h3>
                    <p className="text-xs text-muted-foreground">
                      New membership records by month · last 12 months
                    </p>
                  </div>
                  <span className="text-sm font-semibold">
                    {membershipStats.new_members_last_12_months} new members
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-3 sm:grid-cols-12">
                  {growth.map((item) => (
                    <div
                      key={item.month}
                      className="flex min-w-0 flex-col items-center gap-2"
                    >
                      <span className="text-xs font-medium tabular-nums">
                        {item.new_members}
                      </span>
                      <div className="flex h-24 w-full items-end justify-center rounded-md bg-muted/60 p-1">
                        <div
                          className="w-full max-w-8 rounded-sm bg-primary"
                          style={{
                            height: `${Math.max(
                              item.new_members > 0 ? 8 : 0,
                              (item.new_members / maxGrowth) * 100,
                            )}%`,
                          }}
                          title={`${item.new_members} new members`}
                        />
                      </div>
                      <span className="truncate text-[10px] text-muted-foreground">
                        {formatMonth(item.month)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Recent membership activity */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Activity size={19} className="text-primary" />
              <h2 className="text-xl font-semibold">
                Recent membership activity
              </h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Latest membership changes recorded in the CTGC database.
            </p>
          </div>
          <Link
            href="/protected/members"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            Manage members <ArrowUpRight size={15} />
          </Link>
        </div>

        {activityError || !activityData?.success ? (
          <div className="rounded-xl border border-destructive/30 p-5">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="text-destructive" />
              <p className="font-medium">Membership activity unavailable</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {activityError?.message ??
                "Unable to retrieve recent membership activity."}
            </p>
          </div>
        ) : activity.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <Activity
              size={30}
              className="mx-auto text-muted-foreground"
            />
            <h3 className="mt-3 font-semibold">No membership activity yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              New memberships and status changes will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="divide-y">
              {activity.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                      <ActivityIcon status={item.new_status} />
                    </div>

                    <div className="min-w-0">
                      <Link
                        href={`/protected/members/${item.member_id}`}
                        className="font-semibold hover:text-primary hover:underline"
                      >
                        {item.member_name}
                      </Link>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        {item.membership_number && (
                          <span>{item.membership_number}</span>
                        )}

                        {item.old_status && (
                          <>
                            <span>·</span>
                            <span>{statusLabel(item.old_status)}</span>
                            <ArrowUpRight size={13} />
                          </>
                        )}

                        <span className="font-medium text-foreground">
                          {statusLabel(item.new_status)}
                        </span>
                      </div>

                      {item.note && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Note: {item.note}
                        </p>
                      )}

                      {item.actor_name && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Recorded by {item.actor_name}
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="shrink-0 text-xs text-muted-foreground sm:text-right">
                    {formatDateTime(item.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Quick actions</h2>
          <p className="text-sm text-muted-foreground">
            Shortcuts to the main administration areas.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <QuickAction
            href="/protected/members"
            title="Manage members"
            description="Profiles, status, renewals and history"
          />
          <QuickAction
            href="/protected/applications"
            title="Review applications"
            description="Evaluate candidates and decisions"
          />
          <QuickAction
            href="#campaigns"
            title="Recruitment campaigns"
            description="Create and manage campaigns"
          />
          <QuickAction
            href="#applications"
            title="Recent applications"
            description="View the latest submissions"
          />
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

      <section id="campaigns" className="scroll-mt-8 space-y-4">
        <CampaignForm />
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Recruitment campaigns</h2>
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
            <h3 className="mt-3 font-semibold">No campaigns yet</h3>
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
                    <h3 className="font-semibold">{campaign.name_en}</h3>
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

      <section id="applications" className="scroll-mt-8 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Recent applications</h2>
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
            <h3 className="mt-3 font-semibold">No applications yet</h3>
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
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {applications.map((application) => (
                  <tr key={application.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{application.full_name}</p>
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
                    <td className="px-4 py-3">
                      <Link
                        href={`/protected/applications/${application.id}`}
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        Open <ExternalLink size={13} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div>
          <Link
            href="/protected/applications"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            View all applications <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <ArrowUpRight size={14} />
        CTGC administration · Data retrieved from Supabase
      </div>
    </div>
  );
}
