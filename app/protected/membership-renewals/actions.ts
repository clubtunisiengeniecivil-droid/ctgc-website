"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function getAuthenticatedClient() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login?next=/protected/membership-renewals");
  }

  return supabase;
}

function validUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function reviewMembershipRenewalAction(formData: FormData) {
  const requestId = String(formData.get("request_id") || "");
  const decision = String(formData.get("decision") || "");
  const note = String(formData.get("admin_note") || "").slice(0, 2000);

  if (!validUuid(requestId) || !["approved", "rejected"].includes(decision)) {
    redirect("/protected/membership-renewals?error=invalid");
  }

  const supabase = await getAuthenticatedClient();
  const { error } = await (supabase as any).rpc(
    "admin_review_membership_renewal_request",
    {
      p_request_id: requestId,
      p_decision: decision,
      p_admin_note: note || null,
    },
  );

  if (error) {
    redirect("/protected/membership-renewals?error=review");
  }

  revalidatePath("/protected/membership-renewals");
  revalidatePath("/member");
  redirect("/protected/membership-renewals?success=reviewed");
}

export async function completeMembershipRenewalAction(formData: FormData) {
  const requestId = String(formData.get("request_id") || "");

  if (!validUuid(requestId)) {
    redirect("/protected/membership-renewals?error=invalid");
  }

  const supabase = await getAuthenticatedClient();
  const { error } = await (supabase as any).rpc(
    "admin_complete_membership_renewal",
    { p_request_id: requestId },
  );

  if (error) {
    redirect("/protected/membership-renewals?error=complete");
  }

  revalidatePath("/protected/membership-renewals");
  revalidatePath("/protected/members");
  revalidatePath("/member");
  revalidatePath("/protected");
  redirect("/protected/membership-renewals?success=completed");
}
