
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createFinancialTransactionAction(formData: FormData) {
  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  if (authError || !authData?.claims) {
    redirect("/auth/login");
  }

  const type = String(formData.get("transaction_type") ?? "");
  const amount = Number(formData.get("amount"));
  const category = String(formData.get("category") ?? "");
  const description = String(formData.get("description") ?? "");
  const paymentMethod = String(formData.get("payment_method") ?? "");
  const reference = String(formData.get("reference_number") ?? "");
  const donorName = String(formData.get("donor_name") ?? "");
  const anonymous = formData.get("is_anonymous") === "on";
  const memberId = String(formData.get("member_id") ?? "").trim();
  const transactionDate = String(formData.get("transaction_date") ?? "");

  if (
    !["membership_fee", "donation", "expense", "other_income"].includes(type) ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !category
  ) {
    redirect("/protected/finance?error=Invalid transaction details");
  }

  const { error } = await supabase.rpc(
    "admin_create_financial_transaction",
    {
      p_transaction_type: type,
      p_amount: amount,
      p_category: category,
      p_description: description || null,
      p_payment_method: paymentMethod || null,
      p_reference_number: reference || null,
      p_donor_name: donorName || null,
      p_is_anonymous: anonymous,
      p_member_id: memberId || null,
      p_transaction_date: transactionDate || null,
    },
  );

  if (error) {
    redirect(
      `/protected/finance?error=${encodeURIComponent(error.message)}`,
    );
  }

  revalidatePath("/protected/finance");
  revalidatePath("/protected");

  redirect("/protected/finance?success=Transaction recorded successfully");
}
