"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const PROJECT_STATUSES = [
  "planning",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
] as const;

const TASK_STATUSES = [
  "todo",
  "in_progress",
  "review",
  "completed",
  "blocked",
] as const;

const PRIORITIES = ["low", "medium", "high", "urgent"] as const;

function getText(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function getOptionalDate(value: string) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  return value;
}

function getOptionalAmount(value: string) {
  if (!value) return null;

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    return undefined;
  }

  return amount;
}

function resultRedirect(type: "success" | "error", message: string): never {
  redirect(
    `/protected/projects?${type}=${encodeURIComponent(message)}`,
  );
}

async function getAdminClient() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    redirect("/auth/login");
  }

  return {
    supabase,
    userId: data.claims.sub,
  };
}

function refreshProjects() {
  revalidatePath("/protected/projects");
  revalidatePath("/protected");
}

export async function createProjectAction(formData: FormData) {
  const { supabase, userId } = await getAdminClient();

  const titleFr = getText(formData, "title_fr");
  const titleEn = getText(formData, "title_en");
  const descriptionFr = getText(formData, "description_fr");
  const descriptionEn = getText(formData, "description_en");
  const departmentId = getText(formData, "department_id");
  const managerId = getText(formData, "manager_id");
  const status = getText(formData, "status");
  const priority = getText(formData, "priority");
  const startDate = getOptionalDate(getText(formData, "start_date"));
  const deadline = getOptionalDate(getText(formData, "deadline"));
  const budget = getOptionalAmount(getText(formData, "budget"));

  if (!titleFr || !titleEn) {
    resultRedirect("error", "Project titles in French and English are required.");
  }

  if (
    !PROJECT_STATUSES.includes(
      status as (typeof PROJECT_STATUSES)[number],
    ) ||
    !PRIORITIES.includes(priority as (typeof PRIORITIES)[number])
  ) {
    resultRedirect("error", "Invalid project status or priority.");
  }

  if (
    startDate === undefined ||
    deadline === undefined ||
    budget === undefined
  ) {
    resultRedirect("error", "Check the project dates and budget.");
  }

  if (departmentId && !isUuid(departmentId)) {
    resultRedirect("error", "Invalid department.");
  }

  if (managerId && !isUuid(managerId)) {
    resultRedirect("error", "Invalid project manager.");
  }

  if (startDate && deadline && deadline < startDate) {
    resultRedirect("error", "The deadline cannot be before the start date.");
  }

  const { error } = await supabase.from("projects").insert({
    title_fr: titleFr,
    title_en: titleEn,
    description_fr: descriptionFr || null,
    description_en: descriptionEn || null,
    department_id: departmentId || null,
    manager_id: managerId || null,
    status,
    priority,
    start_date: startDate,
    deadline,
    budget,
    created_by: userId,
  });

  if (error) {
    resultRedirect("error", `Project creation failed: ${error.message}`);
  }

  refreshProjects();
  resultRedirect("success", "Project created successfully.");
}

export async function updateProjectAction(formData: FormData) {
  const { supabase } = await getAdminClient();

  const projectId = getText(formData, "project_id");
  const titleFr = getText(formData, "title_fr");
  const titleEn = getText(formData, "title_en");
  const descriptionFr = getText(formData, "description_fr");
  const descriptionEn = getText(formData, "description_en");
  const departmentId = getText(formData, "department_id");
  const managerId = getText(formData, "manager_id");
  const status = getText(formData, "status");
  const priority = getText(formData, "priority");
  const startDate = getOptionalDate(getText(formData, "start_date"));
  const deadline = getOptionalDate(getText(formData, "deadline"));
  const budget = getOptionalAmount(getText(formData, "budget"));

  if (!isUuid(projectId)) {
    resultRedirect("error", "Invalid project.");
  }

  if (!titleFr || !titleEn) {
    resultRedirect("error", "Project titles in French and English are required.");
  }

  if (
    !PROJECT_STATUSES.includes(
      status as (typeof PROJECT_STATUSES)[number],
    ) ||
    !PRIORITIES.includes(priority as (typeof PRIORITIES)[number])
  ) {
    resultRedirect("error", "Invalid project status or priority.");
  }

  if (
    startDate === undefined ||
    deadline === undefined ||
    budget === undefined
  ) {
    resultRedirect("error", "Check the project dates and budget.");
  }

  if (
    (departmentId && !isUuid(departmentId)) ||
    (managerId && !isUuid(managerId))
  ) {
    resultRedirect("error", "Invalid department or manager.");
  }

  if (startDate && deadline && deadline < startDate) {
    resultRedirect("error", "The deadline cannot be before the start date.");
  }

  const { error } = await supabase
    .from("projects")
    .update({
      title_fr: titleFr,
      title_en: titleEn,
      description_fr: descriptionFr || null,
      description_en: descriptionEn || null,
      department_id: departmentId || null,
      manager_id: managerId || null,
      status,
      priority,
      start_date: startDate,
      deadline,
      budget,
      updated_at: new Date().toISOString(),
    })
    .eq("id", projectId);

  if (error) {
    resultRedirect("error", `Project update failed: ${error.message}`);
  }

  refreshProjects();
  resultRedirect("success", "Project updated successfully.");
}

export async function addProjectMemberAction(formData: FormData) {
  const { supabase } = await getAdminClient();

  const projectId = getText(formData, "project_id");
  const memberId = getText(formData, "member_id");
  const projectRole = getText(formData, "project_role");

  const allowedRoles = [
    "project_manager",
    "team_lead",
    "contributor",
    "observer",
  ];

  if (!isUuid(projectId) || !isUuid(memberId)) {
    resultRedirect("error", "Invalid project or member.");
  }

  if (!allowedRoles.includes(projectRole)) {
    resultRedirect("error", "Invalid project role.");
  }

  const { data: existing, error: existingError } = await supabase
    .from("project_members")
    .select("id")
    .eq("project_id", projectId)
    .eq("member_id", memberId)
    .maybeSingle();

  if (existingError) {
    resultRedirect("error", `Could not check project membership: ${existingError.message}`);
  }

  if (existing) {
    resultRedirect("error", "This member is already assigned to the project.");
  }

  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("id, status")
    .eq("id", memberId)
    .maybeSingle();

  if (memberError || !member || member.status !== "active") {
    resultRedirect("error", "Only active CTGC members can be assigned.");
  }

  const { error } = await supabase.from("project_members").insert({
    project_id: projectId,
    member_id: memberId,
    project_role: projectRole,
  });

  if (error) {
    resultRedirect("error", `Member assignment failed: ${error.message}`);
  }

  refreshProjects();
  resultRedirect("success", "Member assigned to the project.");
}

export async function removeProjectMemberAction(formData: FormData) {
  const { supabase } = await getAdminClient();

  const assignmentId = getText(formData, "assignment_id");

  if (!isUuid(assignmentId)) {
    resultRedirect("error", "Invalid project team assignment.");
  }

  const { error } = await supabase
    .from("project_members")
    .delete()
    .eq("id", assignmentId);

  if (error) {
    resultRedirect("error", `Could not remove project member: ${error.message}`);
  }

  refreshProjects();
  resultRedirect("success", "Project team member removed.");
}

export async function createTaskAction(formData: FormData) {
  const { supabase, userId } = await getAdminClient();

  const projectId = getText(formData, "project_id");
  const titleFr = getText(formData, "title_fr");
  const titleEn = getText(formData, "title_en");
  const descriptionFr = getText(formData, "description_fr");
  const descriptionEn = getText(formData, "description_en");
  const assignedTo = getText(formData, "assigned_to");
  const status = getText(formData, "status");
  const priority = getText(formData, "priority");
  const startDate = getOptionalDate(getText(formData, "start_date"));
  const deadline = getOptionalDate(getText(formData, "deadline"));

  if (!isUuid(projectId)) {
    resultRedirect("error", "Invalid project.");
  }

  if (!titleFr || !titleEn) {
    resultRedirect("error", "Task titles in French and English are required.");
  }

  if (
    !TASK_STATUSES.includes(
      status as (typeof TASK_STATUSES)[number],
    ) ||
    !PRIORITIES.includes(priority as (typeof PRIORITIES)[number])
  ) {
    resultRedirect("error", "Invalid task status or priority.");
  }

  if (startDate === undefined || deadline === undefined) {
    resultRedirect("error", "Invalid task dates.");
  }

  if (startDate && deadline && deadline < startDate) {
    resultRedirect("error", "The task deadline cannot be before its start date.");
  }

  if (assignedTo && !isUuid(assignedTo)) {
    resultRedirect("error", "Invalid assigned member.");
  }

  if (assignedTo) {
    const { data: member, error: memberError } = await supabase
      .from("members")
      .select("id, status")
      .eq("id", assignedTo)
      .maybeSingle();

    if (memberError || !member || member.status !== "active") {
      resultRedirect("error", "Tasks can only be assigned to active members.");
    }
  }

  const { error } = await supabase.from("tasks").insert({
    project_id: projectId,
    title_fr: titleFr,
    title_en: titleEn,
    description_fr: descriptionFr || null,
    description_en: descriptionEn || null,
    assigned_to: assignedTo || null,
    status,
    priority,
    start_date: startDate,
    deadline,
    created_by: userId,
    completed_at: status === "completed" ? new Date().toISOString() : null,
  });

  if (error) {
    resultRedirect("error", `Task creation failed: ${error.message}`);
  }

  refreshProjects();
  resultRedirect("success", "Task created successfully.");
}

export async function updateTaskStatusAction(formData: FormData) {
  const { supabase } = await getAdminClient();

  const taskId = getText(formData, "task_id");
  const status = getText(formData, "status");

  if (!isUuid(taskId)) {
    resultRedirect("error", "Invalid task.");
  }

  if (!TASK_STATUSES.includes(status as (typeof TASK_STATUSES)[number])) {
    resultRedirect("error", "Invalid task status.");
  }

  const { error } = await supabase
    .from("tasks")
    .update({
      status,
      completed_at:
        status === "completed" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", taskId);

  if (error) {
    resultRedirect("error", `Task update failed: ${error.message}`);
  }

  refreshProjects();
  resultRedirect("success", "Task status updated.");
}