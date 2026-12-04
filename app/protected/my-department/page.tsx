import Link from "next/link";
import { redirect } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Crown,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  assignDepartmentMemberAction,
  endDepartmentMemberAssignmentAction,
} from "./actions";

export const instant = false;

type PageProps = {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

type TeamMember = {
  assignment_id: string;
  member_id: string;
  full_name: string;
  membership_number: string | null;
  position_name_en: string | null;
  start_date: string;
};

type Candidate = {
  member_id: string;
  full_name: string;
  membership_number: string | null;
};

type DepartmentWorkspace = {
  id: string;
  name_en: string;
  name_fr: string;
  slug: string;
  description_en: string | null;
  description_fr: string | null;
  team: TeamMember[];
  candidates: Candidate[];
};

type WorkspacePayload = {
  departments?: DepartmentWorkspace[];
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <Icon size={18} className="text-muted-foreground" />
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

export default async function MyDepartmentPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    redirect("/auth/login");
  }

  const { data, error: workspaceError } = await supabase.rpc(
    "get_my_department_workspace",
  );

  if (workspaceError) {
    return (
      <section className="mx-auto max-w-3xl space-y-4 rounded-xl border bg-card p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
          <AlertCircle size={18} />
          Department workspace is not configured
        </div>
        <h1 className="text-2xl font-bold">My Department</h1>
        <p className="text-sm text-muted-foreground">
          Apply the migration
          <code className="mx-1 rounded bg-muted px-1.5 py-0.5">
            202612040001_department_leader_workspace.sql
          </code>
          to the CTGC Supabase database, then refresh this page. No live database
          changes are made by this page.
        </p>
        <Link
          href="/protected"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft size={15} /> Back to administration
        </Link>
      </section>
    );
  }

  const payload = data as WorkspacePayload | null;
  const departments = Array.isArray(payload?.departments)
    ? payload.departments
    : [];

  if (departments.length === 0) {
    redirect("/protected");
  }

  const totalTeamMembers = departments.reduce(
    (total, department) => total + (department.team?.length ?? 0),
    0,
  );
  const totalOpenPlaces = departments.reduce(
    (total, department) => total + (department.candidates?.length ?? 0),
    0,
  );

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Building2 size={17} />
            Department workspace
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            My Department
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Manage the team and current assignments for the department(s) you
            lead. Your access is limited to your own department(s).
          </p>
        </div>
        <Link
          href="/protected"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft size={15} /> Administration dashboard
        </Link>
      </section>

      {params.success && (
        <div
          className="flex items-start gap-2 rounded-lg border border-green-300 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300"
          role="status"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {params.success}
        </div>
      )}

      {params.error && (
        <div
          className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
          role="alert"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {params.error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Departments you lead"
          value={departments.length}
          icon={Building2}
        />
        <StatCard
          label="Active team members"
          value={totalTeamMembers}
          icon={Users}
        />
        <StatCard
          label="Eligible members to add"
          value={totalOpenPlaces}
          icon={UserPlus}
        />
      </section>

      <section className="space-y-6">
        {departments.map((department) => {
          const team = department.team ?? [];
          const candidates = department.candidates ?? [];

          return (
            <article
              key={department.id}
              className="overflow-hidden rounded-xl border bg-card"
            >
              <header className="flex flex-col gap-3 border-b p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold">
                      {department.name_en}
                    </h2>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                      Department head
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {department.name_fr} · {department.slug}
                  </p>
                  {(department.description_en ||
                    department.description_fr) && (
                    <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
                      {department.description_en || department.description_fr}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Crown size={15} />
                  Scoped department access
                </div>
              </header>

              <div className="grid gap-6 p-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 font-semibold">
                      <Users size={17} /> Current team
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      {team.length} active {team.length === 1 ? "member" : "members"}
                    </span>
                  </div>

                  {team.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
                      No department members are currently assigned. Add your
                      first team member using the form.
                    </div>
                  ) : (
                    <div className="divide-y rounded-lg border">
                      {team.map((member) => (
                        <div
                          key={member.assignment_id}
                          className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="font-medium">{member.full_name}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {member.membership_number || "Membership number unavailable"}
                              {member.position_name_en
                                ? ` · ${member.position_name_en}`
                                : ""}
                            </p>
                            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                              <CalendarDays size={13} />
                              Assigned since {formatDate(member.start_date)}
                            </p>
                          </div>
                          <form action={endDepartmentMemberAssignmentAction}>
                            <input
                              type="hidden"
                              name="assignment_id"
                              value={member.assignment_id}
                            />
                            <button
                              type="submit"
                              className="inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10"
                            >
                              <UserMinus size={14} /> End assignment
                            </button>
                          </form>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <aside className="h-fit rounded-xl border bg-muted/20 p-4">
                  <div className="flex items-center gap-2 font-semibold">
                    <UserPlus size={17} /> Add a team member
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Select an active CTGC member. Department heads can add
                    members but cannot appoint or remove another department head.
                  </p>
                  <form
                    action={assignDepartmentMemberAction}
                    className="mt-4 space-y-3"
                  >
                    <input
                      type="hidden"
                      name="department_id"
                      value={department.id}
                    />
                    <label
                      htmlFor={`member-${department.id}`}
                      className="text-sm font-medium"
                    >
                      Active member
                    </label>
                    <select
                      id={`member-${department.id}`}
                      name="member_id"
                      required
                      disabled={candidates.length === 0}
                      defaultValue=""
                      className="w-full rounded-md border bg-background px-3 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="" disabled>
                        {candidates.length > 0
                          ? "Choose a member"
                          : "No eligible members available"}
                      </option>
                      {candidates.map((candidate) => (
                        <option
                          key={candidate.member_id}
                          value={candidate.member_id}
                        >
                          {candidate.full_name}
                          {candidate.membership_number
                            ? ` · ${candidate.membership_number}`
                            : ""}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={candidates.length === 0}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <UserPlus size={15} /> Add member
                    </button>
                    <p className="text-xs text-muted-foreground">
                      The list is limited to active CTGC members and displays
                      only their name and membership number.
                    </p>
                  </form>
                </aside>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
