import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  Building2,
  Users,
  UserRound,
  Crown,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
  CalendarDays,
} from "lucide-react";

import {
  assignDepartmentMemberAction,
  createDepartmentAction,
  endDepartmentAssignmentAction,
  updateDepartmentAction,
} from "./actions";

export const instant = false;

type PageProps = {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

type Department = {
  id: string;
  name_fr: string;
  name_en: string;
  slug: string;
  description_fr: string | null;
  description_en: string | null;
  is_active: boolean;
  created_at: string;
};

type Position = {
  id: string;
  code: string;
  name_fr: string;
  name_en: string;
  is_leadership: boolean;
  is_active: boolean;
};

type ActiveMember = {
  id: string;
  membership_number: string | null;
  profile:
    | {
        full_name: string | null;
      }
    | {
        full_name: string | null;
      }[]
    | null;
};

type Assignment = {
  id: string;
  department_id: string | null;
  member_id: string;
  position_id: string;
  start_date: string;
  end_date: string | null;
  is_primary: boolean;
  member:
    | {
        id: string;
        membership_number: string | null;
        status: string;
        profile:
          | {
              full_name: string | null;
            }
          | {
              full_name: string | null;
            }[]
          | null;
      }
    | null;
  position:
    | {
        id: string;
        code: string;
        name_fr: string;
        name_en: string;
        is_leadership: boolean;
      }
    | null;
};

function getProfileName(
  profile: ActiveMember["profile"] | Assignment["member"] extends never
    ? never
    : ActiveMember["profile"],
) {
  if (Array.isArray(profile)) {
    return profile[0]?.full_name || "Unnamed member";
  }

  return profile?.full_name || "Unnamed member";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-TN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

function getTunisiaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Tunis",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function StatCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">
          {label}
        </p>
        <Icon size={19} className="text-muted-foreground" />
      </div>
      <p className="mt-3 text-3xl font-bold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

export default async function DepartmentsPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;
  const today = getTunisiaDate();

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    redirect("/auth/login");
  }

  const [
    { data: departmentData, error: departmentError },
    { data: positionData, error: positionError },
    { data: memberData, error: memberError },
    { data: assignmentData, error: assignmentError },
  ] = await Promise.all([
    supabase
      .from("departments")
      .select(
        "id, name_fr, name_en, slug, description_fr, description_en, is_active, created_at",
      )
      .order("name_en"),
    supabase
      .from("positions")
      .select("id, code, name_fr, name_en, is_leadership, is_active")
      .eq("is_active", true)
      .in("code", ["department_head", "department_member"])
      .order("code"),
    supabase
      .from("members")
      .select(
        "id, membership_number, profile:profiles!members_user_id_fkey(full_name)",
      )
      .eq("status", "active")
      .order("created_at", { ascending: false }),
    supabase
      .from("team_assignments")
      .select(
        `
          id,
          department_id,
          member_id,
          position_id,
          start_date,
          end_date,
          is_primary,
          member:members!team_assignments_member_id_fkey(
            id,
            membership_number,
            status,
            profile:profiles!members_user_id_fkey(full_name)
          ),
          position:positions!team_assignments_position_id_fkey(
            id,
            code,
            name_fr,
            name_en,
            is_leadership
          )
        `,
      )
      .not("department_id", "is", null)
      .order("created_at", { ascending: false }),
  ]);

  const departments = (departmentData ?? []) as Department[];
  const positions = (positionData ?? []) as Position[];
  const activeMembers = (memberData ?? []) as ActiveMember[];
  const assignments = (assignmentData ?? []).map((assignment) => ({
  ...assignment,
  member: Array.isArray(assignment.member)
    ? assignment.member[0] ?? null
    : assignment.member,
  position: Array.isArray(assignment.position)
    ? assignment.position[0] ?? null
    : assignment.position,
})) as unknown as Assignment[];

  const dataErrors = [
    departmentError?.message,
    positionError?.message,
    memberError?.message,
    assignmentError?.message,
  ].filter(Boolean);

  const currentAssignments = assignments.filter(
    (assignment) =>
      assignment.start_date <= today &&
      (!assignment.end_date || assignment.end_date >= today),
  );

  const totalAssignments = currentAssignments.length;

  const departmentHeads = currentAssignments.filter(
    (assignment) => assignment.position?.code === "department_head",
  );

  const assignedMemberIds = new Set(
    currentAssignments.map((assignment) => assignment.member_id),
  );

  const departmentMembersCount = currentAssignments.filter(
    (assignment) =>
      assignment.position?.code === "department_member",
  ).length;

  const activeDepartmentCount = departments.filter(
    (department) => department.is_active,
  ).length;

  const headPosition = positions.find(
    (position) => position.code === "department_head",
  );

  const memberPosition = positions.find(
    (position) => position.code === "department_member",
  );

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Building2 size={17} />
            CTGC Administration
          </div>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Department Management
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Manage CTGC departments, appoint department heads and organize
            member assignments.
          </p>
        </div>

        <Link
          href="/protected"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          Back to Dashboard
          <ArrowUpRight size={15} />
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

      {dataErrors.length > 0 && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <p className="font-semibold">Some department data could not load.</p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            {dataErrors.map((error, index) => (
              <li key={`${index}-${error}`}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total departments"
          value={departments.length}
          description="Registered CTGC departments"
          icon={Building2}
        />
        <StatCard
          label="Active departments"
          value={activeDepartmentCount}
          description="Currently operational"
          icon={CheckCircle2}
        />
        <StatCard
          label="Department heads"
          value={departmentHeads.length}
          description="Current leadership assignments"
          icon={Crown}
        />
        <StatCard
          label="Department assignments"
          value={totalAssignments}
          description={`${departmentMembersCount} department member positions`}
          icon={Users}
        />
      </section>

      <section className="rounded-xl border bg-card p-5">
        <div className="mb-5">
          <h2 className="text-lg font-semibold">Create department</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Add a new organizational department to CTGC.
          </p>
        </div>

        <form action={createDepartmentAction} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="new-name-fr"
                className="mb-1.5 block text-sm font-medium"
              >
                Department name (French)
              </label>
              <input
                id="new-name-fr"
                name="name_fr"
                required
                maxLength={150}
                placeholder="Nom du département"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="new-name-en"
                className="mb-1.5 block text-sm font-medium"
              >
                Department name (English)
              </label>
              <input
                id="new-name-en"
                name="name_en"
                required
                maxLength={150}
                placeholder="Department name"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="new-slug"
                className="mb-1.5 block text-sm font-medium"
              >
                Slug
              </label>
              <input
                id="new-slug"
                name="slug"
                required
                maxLength={100}
                pattern="[a-z0-9]+(_[a-z0-9]+)*"
                placeholder="department_name"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Use lowercase letters, numbers and underscores.
              </p>
            </div>

            <div>
              <label
                htmlFor="new-description-fr"
                className="mb-1.5 block text-sm font-medium"
              >
                Description (French)
              </label>
              <textarea
                id="new-description-fr"
                name="description_fr"
                maxLength={2000}
                rows={3}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="new-description-en"
                className="mb-1.5 block text-sm font-medium"
              >
                Description (English)
              </label>
              <textarea
                id="new-description-en"
                name="description_en"
                maxLength={2000}
                rows={3}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="is_active"
              defaultChecked
              className="size-4 rounded border"
            />
            Activate department immediately
          </label>

          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Building2 size={16} />
            Create department
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">CTGC departments</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit department information and manage the teams assigned to
            each department.
          </p>
        </div>

        {departments.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <Building2
              size={32}
              className="mx-auto text-muted-foreground"
            />
            <h3 className="mt-3 font-semibold">No departments found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first department using the form above.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">
            {departments.map((department) => {
              const departmentAssignments = currentAssignments.filter(
                (assignment) =>
                  assignment.department_id === department.id,
              );

              const head = departmentAssignments.find(
                (assignment) =>
                  assignment.position?.code === "department_head",
              );

              const assignedIds = new Set(
                departmentAssignments.map(
                  (assignment) => assignment.member_id,
                ),
              );

              const availableMembers = activeMembers.filter(
                (member) => !assignedIds.has(member.id),
              );

              return (
                <article
                  key={department.id}
                  className="overflow-hidden rounded-xl border bg-card"
                >
                  <div className="flex items-start justify-between gap-3 border-b p-5">
                    <div className="min-w-0">
                      <h3 className="font-semibold">
                        {department.name_en}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {department.name_fr}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {department.slug}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                        department.is_active
                          ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {department.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="space-y-5 p-5">
                    <div className="rounded-lg bg-muted/40 p-4">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Crown size={16} className="text-amber-600" />
                        Department head
                      </div>

                      {head ? (
                        <div className="mt-2">
                          <p className="font-semibold">
                            {getProfileName(
                              head.member?.profile ?? null,
                            )}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {head.member?.membership_number ||
                              "Membership number unavailable"}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-2 text-sm text-muted-foreground">
                          No department head currently assigned.
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg border p-3">
                        <p className="text-xs text-muted-foreground">
                          Total assignments
                        </p>
                        <p className="mt-1 text-xl font-bold">
                          {departmentAssignments.length}
                        </p>
                      </div>

                      <div className="rounded-lg border p-3">
                        <p className="text-xs text-muted-foreground">
                          Department members
                        </p>
                        <p className="mt-1 text-xl font-bold">
                          {
                            departmentAssignments.filter(
                              (assignment) =>
                                assignment.position?.code ===
                                "department_member",
                            ).length
                          }
                        </p>
                      </div>
                    </div>

                    <div>
                      <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                        <Users size={16} />
                        Current team
                      </h4>

                      {departmentAssignments.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                          No members assigned to this department yet.
                        </p>
                      ) : (
                        <div className="divide-y rounded-lg border">
                          {departmentAssignments.map((assignment) => (
                            <div
                              key={assignment.id}
                              className="flex items-start justify-between gap-3 p-3"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium">
                                  {getProfileName(
                                    assignment.member?.profile ?? null,
                                  )}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {assignment.position?.name_en ??
                                    "Unknown position"}
                                  {assignment.member?.membership_number
                                    ? ` · ${assignment.member.membership_number}`
                                    : ""}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  Since {formatDate(assignment.start_date)}
                                </p>
                              </div>

                              <form
                                action={endDepartmentAssignmentAction}
                              >
                                <input
                                  type="hidden"
                                  name="assignment_id"
                                  value={assignment.id}
                                />
                                <button
                                  type="submit"
                                  className="shrink-0 rounded-md border px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10"
                                >
                                  End assignment
                                </button>
                              </form>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {department.is_active && (
                      <div className="rounded-lg border p-4">
                        <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                          <UserPlus size={16} />
                          Assign a member
                        </h4>

                        {availableMembers.length === 0 ? (
                          <p className="text-sm text-muted-foreground">
                            No unassigned active members are available.
                          </p>
                        ) : positions.length === 0 ||
                          !headPosition ||
                          !memberPosition ? (
                          <p className="text-sm text-destructive">
                            Department positions are unavailable. Check the
                            positions table.
                          </p>
                        ) : (
                          <form
                            action={assignDepartmentMemberAction}
                            className="space-y-3"
                          >
                            <input
                              type="hidden"
                              name="department_id"
                              value={department.id}
                            />

                            <div>
                              <label className="mb-1.5 block text-xs font-medium">
                                Active member
                              </label>
                              <select
                                name="member_id"
                                required
                                defaultValue=""
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                              >
                                <option value="" disabled>
                                  Select a member
                                </option>
                                {availableMembers.map((member) => (
                                  <option
                                    key={member.id}
                                    value={member.id}
                                  >
                                    {getProfileName(member.profile)}
                                    {member.membership_number
                                      ? ` — ${member.membership_number}`
                                      : ""}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-medium">
                                Department position
                              </label>
                              <select
                                name="position_code"
                                required
                                defaultValue="department_member"
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                              >
                                <option value="department_member">
                                  Department Member
                                </option>
                                <option value="department_head">
                                  Department Head
                                </option>
                              </select>
                            </div>

                            <button
                              type="submit"
                              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
                            >
                              <UserPlus size={15} />
                              Save assignment
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    <details className="rounded-lg border">
                      <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
                        Edit department information
                      </summary>

                      <form
                        action={updateDepartmentAction}
                        className="space-y-3 border-t p-4"
                      >
                        <input
                          type="hidden"
                          name="department_id"
                          value={department.id}
                        />

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            French name
                          </label>
                          <input
                            name="name_fr"
                            required
                            maxLength={150}
                            defaultValue={department.name_fr}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            English name
                          </label>
                          <input
                            name="name_en"
                            required
                            maxLength={150}
                            defaultValue={department.name_en}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Slug
                          </label>
                          <input
                            name="slug"
                            required
                            maxLength={100}
                            pattern="[a-z0-9]+(_[a-z0-9]+)*"
                            defaultValue={department.slug}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            French description
                          </label>
                          <textarea
                            name="description_fr"
                            maxLength={2000}
                            rows={3}
                            defaultValue={department.description_fr ?? ""}
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            English description
                          </label>
                          <textarea
                            name="description_en"
                            maxLength={2000}
                            rows={3}
                            defaultValue={department.description_en ?? ""}
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                          />
                        </div>

                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            name="is_active"
                            defaultChecked={department.is_active}
                            className="size-4 rounded border"
                          />
                          Department is active
                        </label>

                        <button
                          type="submit"
                          className="h-10 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
                        >
                          Save department
                        </button>
                      </form>
                    </details>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border p-5">
        <div className="flex items-start gap-3">
          <CalendarDays
            size={19}
            className="mt-0.5 text-muted-foreground"
          />
          <div>
            <h2 className="font-semibold">Assignment history</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The system preserves ended assignments in the database.
              This page currently displays active assignments; historical
              assignment browsing can be added as a separate view.
            </p>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <UserRound size={14} />
        {assignedMemberIds.size} distinct active member
        {assignedMemberIds.size === 1 ? "" : "s"} assigned across departments
      </div>
    </div>
  );
}