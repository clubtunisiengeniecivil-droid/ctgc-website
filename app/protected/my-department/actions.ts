"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RpcResult = {
  success?: boolean;
  message?: string;
};

function redirectWithMessage(
  type: "success" | "error",
  message: string,
): never {
  redirect(
    `/protected/my-department?${type}=${encodeURIComponent(message)}`,
  );
}

async function getAuthenticatedClient() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  return supabase;
}

export async function assignDepartmentMemberAction(formData: FormData) {
  const departmentId = String(formData.get("department_id") ?? "");
  const memberId = String(formData.get("member_id") ?? "");

  if (!uuidPattern.test(departmentId) || !uuidPattern.test(memberId)) {
    redirectWithMessage("error", "Invalid department or member.");
  }

  const supabase = await getAuthenticatedClient();
  const { data, error } = await supabase.rpc("assign_department_member", {
    p_department_id: departmentId,
    p_member_id: memberId,
  });

  const result = data as RpcResult | null;

  if (error || !result?.success) {
    redirectWithMessage(
      "error",
      result?.message ?? "The member could not be added. Check your department permissions.",
    );
  }

  revalidatePath("/protected/my-department");
  revalidatePath("/protected/departments");
  revalidatePath("/member");

  redirectWithMessage(
    "success",
    result.message ?? "Member added to your department.",
  );
}

export async function endDepartmentMemberAssignmentAction(
  formData: FormData,
) {
  const assignmentId = String(formData.get("assignment_id") ?? "");

  if (!uuidPattern.test(assignmentId)) {
    redirectWithMessage("error", "Invalid department assignment.");
  }

  const supabase = await getAuthenticatedClient();
  const { data, error } = await supabase.rpc(
    "end_department_member_assignment",
    { p_assignment_id: assignmentId },
  );

  const result = data as RpcResult | null;

  if (error || !result?.success) {
    redirectWithMessage(
      "error",
      result?.message ?? "The assignment could not be ended. Check your department permissions.",
    );
  }

  revalidatePath("/protected/my-department");
  revalidatePath("/protected/departments");
  revalidatePath("/member");

  redirectWithMessage(
    "success",
    result.message ?? "Department assignment ended.",
  );
}
