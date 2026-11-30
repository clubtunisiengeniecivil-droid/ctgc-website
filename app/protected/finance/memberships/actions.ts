
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function addOneYear(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const targetYear = year + 1;
  const lastDay = new Date(Date.UTC(targetYear, month, 0)).getUTCDate();
  const targetDay = Math.min(day, lastDay);

  return `${targetYear}-${String(month).padStart(2, "0")}-${String(
    targetDay
  ).padStart(2, "0")}`;
}

export async function recordMembershipPaymentAction(formData: FormData) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();

  if (!claimsData?.claims) {
    redirect("/auth/login");
  }

  const memberId = String(formData.get("member_id") ?? "");
  const amount = Number(formData.get("amount"));
  const periodStart = String(formData.get("period_start") ?? "");
  const periodEnd = String(formData.get("period_end") ?? "");
  const paymentMethod = String(formData.get("payment_method") ?? "");
  const referenceNumber =
    String(formData.get("reference_number") ?? "").trim() || null;
  const transactionDate = String(formData.get("transaction_date") ?? "");
  const description =
    String(formData.get("description") ?? "").trim() || null;

  const basePath = "/protected/finance/memberships";

  const validDate = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

  if (
    !memberId ||
    amount !== 30 ||
    !validDate(periodStart) ||
    !validDate(periodEnd) ||
    !validDate(transactionDate) ||
    periodEnd !== addOneYear(periodStart) ||
    !["cash", "bank_transfer", "card", "other"].includes(paymentMethod)
  ) {
    redirect(`${basePath}?error=invalid-payment-data`);
  }

  const { data, error } = await (supabase as unknown as {
    rpc: (name: string, args?: Record<string, unknown>) => Promise<{
      data: unknown;
      error: { message: string } | null;
    }>;
  }).rpc(
    "admin_record_membership_payment",
    {
      p_member_id: memberId,
      p_amount: amount,
      p_period_start: periodStart,
      p_period_end: periodEnd,
      p_payment_method: paymentMethod,
      p_reference_number: referenceNumber,
      p_transaction_date: transactionDate,
      p_description: description,
    }
  );

  if (error || !(data as { success?: boolean } | null)?.success) {
    redirect(`${basePath}?error=payment-failed`);
  }

  revalidatePath("/protected/finance");
  revalidatePath(basePath);
  revalidatePath(`${basePath}/history`);
  revalidatePath("/protected/members");

  redirect(`${basePath}?success=payment-recorded`);
}
