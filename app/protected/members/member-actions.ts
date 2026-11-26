"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function redirectWithMessage(type: "success" | "error", message: string): never {
  redirect(`/protected/members?${type}=${encodeURIComponent(message)}`);
}

async function getAdminClient() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  return supabase;
}

export async function updateMemberStatusAction(formData: FormData) {
  const memberId = String(formData.get("member_id") ?? "");
  const newStatus = String(formData.get("new_status") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memberId)
  ) {
    redirectWithMessage("error", "Invalid membership record.");
  }

  if (!["active", "suspended", "rejected"].includes(newStatus)) {
    redirectWithMessage("error", "Invalid membership status.");
  }

  const supabase = await getAdminClient();

  const { data, error } = await supabase.rpc("admin_update_member_status", {
    p_member_id: memberId,
    p_new_status: newStatus,
    p_note: note || null,
  });

  if (error) {
    redirectWithMessage("error", error.message);
  }

  if (!data || data.success !== true) {
    redirectWithMessage("error", data?.message || "The membership status could not be updated.");
  }

  revalidatePath("/protected/members");
  revalidatePath("/protected");
  redirectWithMessage(
    "success",
    `Membership status changed to ${newStatus}.`
  );
}

export async function renewMemberAction(formData: FormData) {
  const memberId = String(formData.get("member_id") ?? "");

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memberId)
  ) {
    redirectWithMessage("error", "Invalid membership record.");
  }

  const supabase = await getAdminClient();

  const { data, error } = await supabase.rpc("renew_membership", {
    p_member_id: memberId,
  });

  if (error) {
    redirectWithMessage("error", error.message);
  }

  if (!data || (Array.isArray(data) && data.length === 0)) {
    redirectWithMessage("error", "The membership could not be renewed.");
  }

  revalidatePath("/protected/members");
  revalidatePath("/protected");
  redirectWithMessage("success", "Membership renewed for 12 months.");
}
