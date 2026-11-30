"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function submitMembershipRenewalAction() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/auth/login?next=/member");
  }

  const db = supabase as any;
  const { error } = await db.rpc("submit_membership_renewal_request");

  if (error) {
    const message = encodeURIComponent(
      error.message || "Unable to submit the renewal request.",
    );
    redirect(`/member?renewal_error=${message}`);
  }

  revalidatePath("/member");
  redirect("/member?renewal=submitted");
}



export type ProfileUpdateResult = { success: boolean; error?: string; fullName?: string; phone?: string | null };

export async function updateMemberProfile(formData: FormData): Promise<ProfileUpdateResult> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const rawPhone = String(formData.get("phone") ?? "").trim();
  const phone = rawPhone || null;

  if (fullName.length < 2 || fullName.length > 100)
    return { success: false, error: "invalid_name" };

  if (phone && phone.length > 30)
    return { success: false, error: "invalid_phone" };

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user)
    return { success: false, error: "unauthorized" };

  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Member profile update failed:", error);
    return { success: false, error: "save_failed" };
  }

  if (!data)
    return { success: false, error: "profile_not_found" };

  return { success: true, fullName, phone };
}

