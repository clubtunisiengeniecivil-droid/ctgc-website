import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  FolderKanban,
  Plus,
  Users,
  ListTodo,
  CheckCircle2,
  Clock,
  AlertCircle,
  CalendarDays,
  Wallet,
  UserPlus,
  ArrowUpRight,
  ClipboardList,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  addProjectMemberAction,
  createProjectAction,
  createTaskAction,
  removeProjectMemberAction,
  updateProjectAction,
  updateTaskStatusAction,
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
  is_active: boolean;
};

type Member = {
  id: string;
  membership_number: string | null;
  status: string;
  profile:
    | { full_name: string | null }
    | { full_name: string | null }[]
    | null;
};

type Project = {
  id: string;
  title_fr: string;
  title_en: string;
  description_fr: string | null;
  description_en: string | null;
  department_id: string | null;
  manager_id: string | null;
  status: string;
  priority: string;
  start_date: string | null;
  deadline: string | null;
  budget: number | string | null;
  actual_cost: number | string | null;
  created_at: string;
};

type ProjectMember = {
  id: string;
  project_id: string;
  member_id: string;
  project_role: string;
  assigned_at: string;
};

type Task = {
  id: string;
  project_id: string;
  title_fr: string;
  title_en: string;
  description_fr: string | null;
  description_en: string | null;
  assigned_to: string | null;
  status: string;
  priority: string;
  start_date: string | null;
  deadline: string | null;
  completed_at: string | null;
  created_at: string;
};

const PROJECT_STATUSES = [
  { value: "planning", label: "Planning" },
  { value: "in_progress", label: "In progress" },
  { value: "on_hold", label: "On hold" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const TASK_STATUSES = [
  { value: "todo", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "review", label: "In review" },
  { value: "completed", label: "Completed" },
  { value: "blocked", label: "Blocked" },
];

const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

function getProfileName(member: Member | undefined | null) {
  if (!member?.profile) return "Unknown member";

  const profile = Array.isArray(member.profile)
    ? member.profile[0]
    : member.profile;

  return profile?.full_name || "Unnamed member";
}

function formatDate(value: string | null) {
  if (!value) return "Not set";

  const date = new Date(`${value}T12:00:00`);

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Tunis",
  }).format(date);
}

function getToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Tunis",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatAmount(value: number | string | null) {
  if (value === null || value === undefined || value === "") {
    return "Not specified";
  }

  return `${Number(value).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  })} TND`;
}

function humanize(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase(),
  );
}

function statusClass(status: string) {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300";
    case "in_progress":
      return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
    case "on_hold":
    case "blocked":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
    case "cancelled":
      return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function priorityClass(priority: string) {
  switch (priority) {
    case "urgent":
      return "text-red-600 dark:text-red-400";
    case "high":
      return "text-orange-600 dark:text-orange-400";
    case "medium":
      return "text-blue-600 dark:text-blue-400";
    default:
      return "text-muted-foreground";
  }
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
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <Icon size={19} className="text-muted-foreground" />
      </div>
      <p className="mt-3 text-3xl font-bold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

export default async function ProjectsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const today = getToday();

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    redirect("/auth/login");
  }

  const [
    { data: projectData, error: projectError },
    { data: departmentData, error: departmentError },
    { data: memberData, error: memberError },
    { data: projectMemberData, error: projectMemberError },
    { data: taskData, error: taskError },
  ] = await Promise.all([
    supabase.from("projects").select("*").order("created_at", {
      ascending: false,
    }),
    supabase
      .from("departments")
      .select("id, name_fr, name_en, is_active")
      .order("name_en"),
    supabase
      .from("members")
      .select(
        "id, membership_number, status, profile:profiles!members_user_id_fkey(full_name)",
      )
      .eq("status", "active")
      .order("created_at", { ascending: false }),
    supabase
      .from("project_members")
      .select("id, project_id, member_id, project_role, assigned_at")
      .order("assigned_at", { ascending: false }),
    supabase.from("tasks").select("*").order("created_at", {
      ascending: false,
    }),
  ]);

  const projects = (projectData ?? []) as unknown as Project[];
  const departments = (departmentData ?? []) as Department[];
  const members = (memberData ?? []) as unknown as Member[];
  const projectMembers = (projectMemberData ?? []) as ProjectMember[];
  const tasks = (taskData ?? []) as Task[];

  const dataErrors = [
    projectError?.message,
    departmentError?.message,
    memberError?.message,
    projectMemberError?.message,
    taskError?.message,
  ].filter(Boolean);

  const memberMap = new Map(members.map((member) => [member.id, member]));
  const departmentMap = new Map(
    departments.map((department) => [department.id, department]),
  );

  const completedProjects = projects.filter(
    (project) => project.status === "completed",
  ).length;

  const activeProjects = projects.filter(
    (project) => project.status === "in_progress",
  ).length;

  const completedTasks = tasks.filter(
    (task) => task.status === "completed",
  ).length;

  const overdueTasks = tasks.filter(
    (task) =>
      task.deadline &&
      task.deadline < today &&
      task.status !== "completed",
  );

  const overdueProjects = projects.filter(
    (project) =>
      project.deadline &&
      project.deadline < today &&
      !["completed", "cancelled"].includes(project.status),
  );

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FolderKanban size={17} />
            CTGC Operations
          </div>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Projects & Tasks
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Plan CTGC projects, organize project teams, assign tasks and
            monitor execution.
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
          role="status"
          className="flex items-start gap-2 rounded-lg border border-green-300 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {params.success}
        </div>
      )}

      {params.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {params.error}
        </div>
      )}

      {dataErrors.length > 0 && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <p className="font-semibold">Some project data could not load.</p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            {dataErrors.map((error, index) => (
              <li key={`${index}-${error}`}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total projects"
          value={projects.length}
          description="All registered CTGC projects"
          icon={FolderKanban}
        />
        <StatCard
          label="In progress"
          value={activeProjects}
          description="Projects currently being executed"
          icon={Clock}
        />
        <StatCard
          label="Completed tasks"
          value={completedTasks}
          description={`${tasks.length} tasks registered`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Overdue work"
          value={overdueTasks.length + overdueProjects.length}
          description="Projects and tasks past deadline"
          icon={AlertCircle}
        />
      </section>

      <section className="rounded-xl border bg-card p-5">
        <div className="mb-5 flex items-center gap-2">
          <Plus size={19} />
          <div>
            <h2 className="text-lg font-semibold">Create a project</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Register a new CTGC project or initiative.
            </p>
          </div>
        </div>

        <form action={createProjectAction} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Project title (French)
              </label>
              <input
                name="title_fr"
                required
                maxLength={200}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                placeholder="Titre du projet"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Project title (English)
              </label>
              <input
                name="title_en"
                required
                maxLength={200}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                placeholder="Project title"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Department
              </label>
              <select
                name="department_id"
                defaultValue=""
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">No department</option>
                {departments
                  .filter((department) => department.is_active)
                  .map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name_en}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Project manager
              </label>
              <select
                name="manager_id"
                defaultValue=""
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">Not assigned</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {getProfileName(member)}
                    {member.membership_number
                      ? ` — ${member.membership_number}`
                      : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Status
              </label>
              <select
                name="status"
                defaultValue="planning"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                {PROJECT_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Priority
              </label>
              <select
                name="priority"
                defaultValue="medium"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority.value} value={priority.value}>
                    {priority.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Start date
              </label>
              <input
                type="date"
                name="start_date"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Deadline
              </label>
              <input
                type="date"
                name="deadline"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Planned budget (TND)
              </label>
              <input
                type="number"
                name="budget"
                min="0"
                step="0.01"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                placeholder="0.00"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">
                Description (French)
              </label>
              <textarea
                name="description_fr"
                rows={3}
                maxLength={5000}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">
                Description (English)
              </label>
              <textarea
                name="description_en"
                rows={3}
                maxLength={5000}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Plus size={16} />
            Create project
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Project portfolio</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review projects, manage teams and track their tasks.
          </p>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <FolderKanban
              size={34}
              className="mx-auto text-muted-foreground"
            />
            <h3 className="mt-3 font-semibold">No projects yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first project using the form above.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {projects.map((project) => {
              const projectTasks = tasks.filter(
                (task) => task.project_id === project.id,
              );

              const projectTeam = projectMembers.filter(
                (assignment) => assignment.project_id === project.id,
              );

              const department = project.department_id
                ? departmentMap.get(project.department_id)
                : null;

              const manager = project.manager_id
                ? memberMap.get(project.manager_id)
                : null;

              const taskCompleted = projectTasks.filter(
                (task) => task.status === "completed",
              ).length;

              const taskProgress =
                projectTasks.length > 0
                  ? Math.round(
                      (taskCompleted / projectTasks.length) * 100,
                    )
                  : 0;

              const assignedIds = new Set(
                projectTeam.map((assignment) => assignment.member_id),
              );

              const availableMembers = members.filter(
                (member) => !assignedIds.has(member.id),
              );

              return (
                <article
                  key={project.id}
                  className="overflow-hidden rounded-xl border bg-card"
                >
                  <div className="flex flex-col justify-between gap-4 border-b p-5 lg:flex-row lg:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold">
                          {project.title_en}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(project.status)}`}
                        >
                          {humanize(project.status)}
                        </span>
                        <span
                          className={`text-xs font-semibold ${priorityClass(project.priority)}`}
                        >
                          {humanize(project.priority)} priority
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {project.title_fr}
                      </p>

                      {project.description_en && (
                        <p className="mt-3 max-w-3xl text-sm text-muted-foreground">
                          {project.description_en}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
                        <span>
                          Department: {department?.name_en ?? "Unassigned"}
                        </span>
                        <span>
                          Manager: {getProfileName(manager)}
                        </span>
                        <span>
                          Deadline: {formatDate(project.deadline)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:min-w-52">
                      <div className="rounded-lg bg-muted/50 p-3">
                        <p className="text-xs text-muted-foreground">
                          Team members
                        </p>
                        <p className="mt-1 text-xl font-bold">
                          {projectTeam.length}
                        </p>
                      </div>
                      <div className="rounded-lg bg-muted/50 p-3">
                        <p className="text-xs text-muted-foreground">
                          Tasks
                        </p>
                        <p className="mt-1 text-xl font-bold">
                          {projectTasks.length}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6 p-5">
                    <div>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="font-medium">Task completion</span>
                        <span className="tabular-nums text-muted-foreground">
                          {taskCompleted}/{projectTasks.length} ({taskProgress}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${taskProgress}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid gap-6 xl:grid-cols-2">
                      <div>
                        <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                          <Users size={16} />
                          Project team
                        </h4>

                        {projectTeam.length === 0 ? (
                          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                            No members assigned to this project.
                          </p>
                        ) : (
                          <div className="divide-y rounded-lg border">
                            {projectTeam.map((assignment) => {
                              const member = memberMap.get(assignment.member_id);

                              return (
                                <div
                                  key={assignment.id}
                                  className="flex items-center justify-between gap-3 p-3"
                                >
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium">
                                      {getProfileName(member)}
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                      {humanize(assignment.project_role)}
                                      {member?.membership_number
                                        ? ` · ${member.membership_number}`
                                        : ""}
                                    </p>
                                  </div>

                                  <form action={removeProjectMemberAction}>
                                    <input
                                      type="hidden"
                                      name="assignment_id"
                                      value={assignment.id}
                                    />
                                    <button
                                      type="submit"
                                      className="rounded-md border px-2.5 py-1.5 text-xs text-destructive hover:bg-destructive/10"
                                    >
                                      Remove
                                    </button>
                                  </form>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {availableMembers.length > 0 && (
                          <form
                            action={addProjectMemberAction}
                            className="mt-3 space-y-2 rounded-lg border p-3"
                          >
                            <input
                              type="hidden"
                              name="project_id"
                              value={project.id}
                            />
                            <div className="flex items-center gap-2 text-sm font-medium">
                              <UserPlus size={15} />
                              Add project member
                            </div>
                            <select
                              name="member_id"
                              required
                              defaultValue=""
                              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                            >
                              <option value="" disabled>
                                Select active member
                              </option>
                              {availableMembers.map((member) => (
                                <option key={member.id} value={member.id}>
                                  {getProfileName(member)}
                                  {member.membership_number
                                    ? ` — ${member.membership_number}`
                                    : ""}
                                </option>
                              ))}
                            </select>
                            <select
                              name="project_role"
                              defaultValue="contributor"
                              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                            >
                              <option value="project_manager">
                                Project Manager
                              </option>
                              <option value="team_lead">Team Lead</option>
                              <option value="contributor">Contributor</option>
                              <option value="observer">Observer</option>
                            </select>
                            <button
                              type="submit"
                              className="h-9 w-full rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
                            >
                              Add member
                            </button>
                          </form>
                        )}
                      </div>

                      <div>
                        <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                          <ListTodo size={16} />
                          Project tasks
                        </h4>

                        {projectTasks.length === 0 ? (
                          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                            No tasks have been created for this project.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {projectTasks.map((task) => {
                              const assignee = task.assigned_to
                                ? memberMap.get(task.assigned_to)
                                : null;

                              return (
                                <div
                                  key={task.id}
                                  className="rounded-lg border p-3"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium">
                                        {task.title_en}
                                      </p>
                                      <p className="mt-1 text-xs text-muted-foreground">
                                        {getProfileName(assignee)}
                                        {" · "}
                                        Deadline: {formatDate(task.deadline)}
                                      </p>
                                    </div>
                                    <span
                                      className={`rounded-full px-2 py-1 text-xs ${statusClass(task.status)}`}
                                    >
                                      {humanize(task.status)}
                                    </span>
                                  </div>

                                  <div className="mt-2 flex items-center justify-between gap-3">
                                    <span
                                      className={`text-xs font-semibold ${priorityClass(task.priority)}`}
                                    >
                                      {humanize(task.priority)} priority
                                    </span>
                                    <form
                                      action={updateTaskStatusAction}
                                      className="flex items-center gap-2"
                                    >
                                      <input
                                        type="hidden"
                                        name="task_id"
                                        value={task.id}
                                      />
                                      <select
                                        name="status"
                                        defaultValue={task.status}
                                        className="h-8 max-w-36 rounded-md border bg-background px-2 text-xs"
                                      >
                                        {TASK_STATUSES.map((status) => (
                                          <option
                                            key={status.value}
                                            value={status.value}
                                          >
                                            {status.label}
                                          </option>
                                        ))}
                                      </select>
                                      <button
                                        type="submit"
                                        className="h-8 rounded-md border px-2 text-xs font-medium hover:bg-muted"
                                      >
                                        Update
                                      </button>
                                    </form>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    <details className="rounded-lg border">
                      <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
                        <span className="inline-flex items-center gap-2">
                          <Plus size={15} />
                          Create task
                        </span>
                      </summary>

                      <form
                        action={createTaskAction}
                        className="grid gap-4 border-t p-4 md:grid-cols-2"
                      >
                        <input
                          type="hidden"
                          name="project_id"
                          value={project.id}
                        />

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Task title (French)
                          </label>
                          <input
                            name="title_fr"
                            required
                            maxLength={200}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Task title (English)
                          </label>
                          <input
                            name="title_en"
                            required
                            maxLength={200}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Assign to
                          </label>
                          <select
                            name="assigned_to"
                            defaultValue=""
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          >
                            <option value="">Unassigned</option>
                            {members.map((member) => (
                              <option key={member.id} value={member.id}>
                                {getProfileName(member)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Task status
                          </label>
                          <select
                            name="status"
                            defaultValue="todo"
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          >
                            {TASK_STATUSES.map((status) => (
                              <option key={status.value} value={status.value}>
                                {status.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Priority
                          </label>
                          <select
                            name="priority"
                            defaultValue="medium"
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          >
                            {PRIORITIES.map((priority) => (
                              <option
                                key={priority.value}
                                value={priority.value}
                              >
                                {priority.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Start date
                          </label>
                          <input
                            type="date"
                            name="start_date"
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Deadline
                          </label>
                          <input
                            type="date"
                            name="deadline"
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="mb-1 block text-xs font-medium">
                            Description (French)
                          </label>
                          <textarea
                            name="description_fr"
                            rows={2}
                            maxLength={3000}
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="mb-1 block text-xs font-medium">
                            Description (English)
                          </label>
                          <textarea
                            name="description_en"
                            rows={2}
                            maxLength={3000}
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                          />
                        </div>

                        <button
                          type="submit"
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground md:col-span-2"
                        >
                          <Plus size={15} />
                          Create task
                        </button>
                      </form>
                    </details>

                    <details className="rounded-lg border">
                      <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
                        Edit project details
                      </summary>

                      <form
                        action={updateProjectAction}
                        className="grid gap-4 border-t p-4 md:grid-cols-2"
                      >
                        <input
                          type="hidden"
                          name="project_id"
                          value={project.id}
                        />

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            French title
                          </label>
                          <input
                            name="title_fr"
                            required
                            maxLength={200}
                            defaultValue={project.title_fr}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            English title
                          </label>
                          <input
                            name="title_en"
                            required
                            maxLength={200}
                            defaultValue={project.title_en}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Department
                          </label>
                          <select
                            name="department_id"
                            defaultValue={project.department_id ?? ""}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          >
                            <option value="">No department</option>
                            {departments
                              .filter((item) => item.is_active)
                              .map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.name_en}
                                </option>
                              ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Project manager
                          </label>
                          <select
                            name="manager_id"
                            defaultValue={project.manager_id ?? ""}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          >
                            <option value="">Not assigned</option>
                            {members.map((member) => (
                              <option key={member.id} value={member.id}>
                                {getProfileName(member)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Status
                          </label>
                          <select
                            name="status"
                            defaultValue={project.status}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          >
                            {PROJECT_STATUSES.map((status) => (
                              <option key={status.value} value={status.value}>
                                {status.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Priority
                          </label>
                          <select
                            name="priority"
                            defaultValue={project.priority}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          >
                            {PRIORITIES.map((priority) => (
                              <option
                                key={priority.value}
                                value={priority.value}
                              >
                                {priority.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Start date
                          </label>
                          <input
                            type="date"
                            name="start_date"
                            defaultValue={project.start_date ?? ""}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Deadline
                          </label>
                          <input
                            type="date"
                            name="deadline"
                            defaultValue={project.deadline ?? ""}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Budget (TND)
                          </label>
                          <input
                            type="number"
                            name="budget"
                            min="0"
                            step="0.01"
                            defaultValue={project.budget ?? ""}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="mb-1 block text-xs font-medium">
                            French description
                          </label>
                          <textarea
                            name="description_fr"
                            rows={3}
                            maxLength={5000}
                            defaultValue={project.description_fr ?? ""}
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="mb-1 block text-xs font-medium">
                            English description
                          </label>
                          <textarea
                            name="description_en"
                            rows={3}
                            maxLength={5000}
                            defaultValue={project.description_en ?? ""}
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                          />
                        </div>

                        <button
                          type="submit"
                          className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground md:col-span-2"
                        >
                          Save project changes
                        </button>
                      </form>
                    </details>

                    <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        Started: {formatDate(project.start_date)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Wallet size={14} />
                        Budget: {formatAmount(project.budget)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border p-5">
        <div className="flex items-start gap-3">
          <ClipboardList
            size={19}
            className="mt-0.5 text-muted-foreground"
          />
          <div>
            <h2 className="font-semibold">Project operations overview</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {completedProjects} projects completed. {overdueProjects.length}{" "}
              projects and {overdueTasks.length} tasks are past their deadlines.
              Project and task records are retained in the database.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}