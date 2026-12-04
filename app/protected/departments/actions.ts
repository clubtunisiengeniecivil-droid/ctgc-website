"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function redirectWithMessage(
  type: "success" | "error",
  message: string,
): never {
  redirect(
    `/protected/departments?${type}=${encodeURIComponent(message)}`,
  );
}

async function getAdminClient() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  return {
    supabase,
    userId: String(data.claims.sub ?? ""),
  };
}

function getTunisiaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Tunis",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function validateDepartmentFields(formData: FormData) {
  const nameFr = String(formData.get("name_fr") ?? "").trim();
  const nameEn = String(formData.get("name_en") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const descriptionFr = String(
    formData.get("description_fr") ?? "",
  ).trim();
  const descriptionEn = String(
    formData.get("description_en") ?? "",
  ).trim();

  if (!nameFr || !nameEn || !slug) {
    redirectWithMessage(
      "error",
      "French name, English name and slug are required.",
    );
  }

  if (nameFr.length > 150 || nameEn.length > 150) {
    redirectWithMessage("error", "Department names are too long.");
  }

  if (!/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(slug)) {
    redirectWithMessage(
      "error",
      "The slug must contain lowercase letters, numbers and underscores only.",
    );
  }

  if (descriptionFr.length > 2000 || descriptionEn.length > 2000) {
    redirectWithMessage(
      "error",
      "Department descriptions must not exceed 2,000 characters.",
    );
  }

  return {
    name_fr: nameFr,
    name_en: nameEn,
    slug,
    description_fr: descriptionFr || null,
    description_en: descriptionEn || null,
  };
}

export async function createDepartmentAction(formData: FormData) {
  const department = validateDepartmentFields(formData);
  const isActive = formData.get("is_active") === "on";

  const { supabase } = await getAdminClient();

  const { error } = await supabase.from("departments").insert({
    ...department,
    is_active: isActive,
  });

  if (error) {
    redirectWithMessage("error", error.message);
  }

  revalidatePath("/protected/departments");
  revalidatePath("/protected");

  redirectWithMessage("success", "Department created successfully.");
}

export async function updateDepartmentAction(formData: FormData) {
  const departmentId = String(formData.get("department_id") ?? "");

  if (!uuidPattern.test(departmentId)) {
    redirectWithMessage("error", "Invalid department.");
  }

  const department = validateDepartmentFields(formData);
  const isActive = formData.get("is_active") === "on";

  const { supabase } = await getAdminClient();

  const { error } = await supabase
    .from("departments")
    .update({
      ...department,
      is_active: isActive,
    })
    .eq("id", departmentId);

  if (error) {
    redirectWithMessage("error", error.message);
  }

  revalidatePath("/protected/departments");
  revalidatePath("/protected");

  redirectWithMessage("success", "Department updated successfully.");
}

export async function assignDepartmentMemberAction(
  formData: FormData,
) {
  const departmentId = String(formData.get("department_id") ?? "");
  const memberId = String(formData.get("member_id") ?? "");
  const positionCode = String(formData.get("position_code") ?? "");

  if (
    !uuidPattern.test(departmentId) ||
    !uuidPattern.test(memberId)
  ) {
    redirectWithMessage("error", "Invalid department or member.");
  }

  if (
    !["department_head", "department_member"].includes(positionCode)
  ) {
    redirectWithMessage("error", "Invalid department position.");
  }

  const { supabase, userId } = await getAdminClient();

  const { data: department, error: departmentError } = await supabase
    .from("departments")
    .select("id, name_en, is_active")
    .eq("id", departmentId)
    .single();

  if (departmentError || !department) {
    redirectWithMessage("error", "Department not found.");
  }

  if (!department.is_active) {
    redirectWithMessage(
      "error",
      "You cannot assign members to an inactive department.",
    );
  }

  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("id, status")
    .eq("id", memberId)
    .single();

  if (memberError || !member) {
    redirectWithMessage("error", "Member not found.");
  }

  if (member.status !== "active") {
    redirectWithMessage(
      "error",
      "Only active CTGC members can be assigned to a department.",
    );
  }

  const { data: position, error: positionError } = await supabase
    .from("positions")
    .select("id, code, is_active")
    .eq("code", positionCode)
    .single();

  if (positionError || !position || !position.is_active) {
    redirectWithMessage(
      "error",
      "The selected department position is unavailable.",
    );
  }

  const today = getTunisiaDate();

  const { data: existingAssignments, error: assignmentsError } =
    await supabase
      .from("team_assignments")
      .select("id, member_id, position_id, start_date, end_date")
      .eq("department_id", departmentId);

  if (assignmentsError) {
    redirectWithMessage("error", assignmentsError.message);
  }

  const activeAssignments = (existingAssignments ?? []).filter(
    (assignment) =>
      assignment.start_date <= today &&
      (!assignment.end_date || assignment.end_date >= today),
  );

  const existingMemberAssignment = activeAssignments.find(
    (assignment) => assignment.member_id === memberId,
  );

  if (positionCode === "department_head") {
    const existingHead = activeAssignments.find(
      (assignment) =>
        assignment.position_id === position.id &&
        assignment.member_id !== memberId,
    );

    if (existingHead) {
      redirectWithMessage(
        "error",
        "This department already has an active department head. End the existing assignment before appointing another head.",
      );
    }
  }

  if (existingMemberAssignment) {
    const { error } = await supabase
      .from("team_assignments")
      .update({
        position_id: position.id,
        is_primary: positionCode === "department_head",
        assigned_by: uuidPattern.test(userId) ? userId : null,
      })
      .eq("id", existingMemberAssignment.id);

    if (error) {
      redirectWithMessage("error", error.message);
    }
  } else {
    const { error } = await supabase.from("team_assignments").insert({
      member_id: memberId,
      department_id: departmentId,
      position_id: position.id,
      start_date: today,
      end_date: null,
      is_primary: positionCode === "department_head",
      assigned_by: uuidPattern.test(userId) ? userId : null,
    });

    if (error) {
      redirectWithMessage("error", error.message);
    }
  }

  revalidatePath("/protected/departments");
  revalidatePath("/protected/members");
  revalidatePath("/member");

  redirectWithMessage(
    "success",
    "Department assignment saved successfully.",
  );
}

export async function endDepartmentAssignmentAction(
  formData: FormData,
) {
  const assignmentId = String(formData.get("assignment_id") ?? "");

  if (!uuidPattern.test(assignmentId)) {
    redirectWithMessage("error", "Invalid department assignment.");
  }

  const { supabase } = await getAdminClient();

  const { data: assignment, error: assignmentError } = await supabase
    .from("team_assignments")
    .select("id, start_date, end_date")
    .eq("id", assignmentId)
    .single();

  if (assignmentError || !assignment) {
    redirectWithMessage("error", "Assignment not found.");
  }

  const today = getTunisiaDate();

  if (assignment.start_date > today) {
    redirectWithMessage(
      "error",
      "A future assignment cannot be ended before its start date.",
    );
  }

  if (assignment.end_date && assignment.end_date < today) {
    redirectWithMessage(
      "error",
      "This assignment has already ended.",
    );
  }

  const { error } = await supabase
    .from("team_assignments")
    .update({ end_date: today })
    .eq("id", assignmentId);

  if (error) {
    redirectWithMessage("error", error.message);
  }

  revalidatePath("/protected/departments");
  revalidatePath("/protected/members");
  revalidatePath("/member");

  redirectWithMessage(
    "success",
    "Department assignment end date saved.",
  );
}