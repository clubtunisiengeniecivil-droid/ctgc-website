
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function recordMembershipPaymentAction(
  formData: FormData
) {
  const supabase = await createClient();

  const memberId = String(formData.get("member_id") ?? "");
  const amount = Number(formData.get("amount"));
  const periodStart = String(formData.get("period_start") ?? "");
  const periodEnd = String(formData.get("period_end") ?? "");
  const paymentMethod = String(formData.get("payment_method") ?? "");
  const referenceNumber =
    String(formData.get("reference_number") ?? "").trim() || null;
  const transactionDate = String(
    formData.get("transaction_date") ?? ""
  );
  const description =
    String(formData.get("description") ?? "").trim() || null;

  const basePath = "/protected/finance/memberships";

  if (
    !memberId ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !periodStart ||
    !periodEnd ||
    periodEnd < periodStart ||
    !paymentMethod ||
    !transactionDate
  ) {
    redirect(`${basePath}?error=${encodeURIComponent("Please check all required fields.")}`);
  }

  const { data, error } = await (supabase as any).rpc(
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

  if (error || !data?.success) {
    redirect(
      `${basePath}?error=${encodeURIComponent(
        error?.message ?? "Could not record the payment."
      )}`
    );
  }

  revalidatePath("/protected/finance");
  revalidatePath(basePath);
  revalidatePath("/protected/members");

  redirect(`${basePath}?success=payment-recorded`);
}
