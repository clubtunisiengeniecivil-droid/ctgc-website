
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function refreshDonationPages() {
  revalidatePath("/protected/finance");
  revalidatePath("/protected/finance/donations");
  revalidatePath("/protected/finance/donations/campaigns");
  revalidatePath("/protected/finance/donations/reports");
  revalidatePath("/donations");
}

async function authenticatedClient() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/login");
  }

  return supabase;
}

export async function updateDonationAction(formData: FormData) {
  const supabase = await authenticatedClient();

  const transactionId = String(
    formData.get("transaction_id") || ""
  );
  const verificationStatus = String(
    formData.get("verification_status") || ""
  );
  const donorType = String(formData.get("donor_type") || "");
  const recognitionType = String(
    formData.get("recognition_type") || ""
  );
  const publicName = String(formData.get("public_name") || "");
  const campaignLabel = String(
    formData.get("campaign_label") || ""
  );

  if (!transactionId) {
    redirect("/protected/finance/donations?error=missing_id");
  }

  const { error } = await supabase.rpc("admin_update_donation", {
    p_transaction_id: transactionId,
    p_verification_status: verificationStatus,
    p_donor_type: donorType,
    p_recognition_type: recognitionType,
    p_public_name: publicName,
    p_campaign_label: campaignLabel,
  });

  if (error) {
    redirect(
      `/protected/finance/donations?error=${encodeURIComponent(
        error.message
      )}`
    );
  }

  refreshDonationPages();

  redirect("/protected/finance/donations?success=updated");
}

export async function saveDonationCampaignAction(formData: FormData) {
  const supabase = await authenticatedClient();

  const campaignId = String(
    formData.get("campaign_id") || ""
  ).trim();

  const titleFr = String(formData.get("title_fr") || "").trim();
  const titleEn = String(formData.get("title_en") || "").trim();
  const titleAr = String(formData.get("title_ar") || "").trim();

  const descriptionFr = String(
    formData.get("description_fr") || ""
  ).trim();
  const descriptionEn = String(
    formData.get("description_en") || ""
  ).trim();
  const descriptionAr = String(
    formData.get("description_ar") || ""
  ).trim();

  const targetAmount = Number(formData.get("target_amount"));
  const startsAt = String(formData.get("starts_at") || "");
  const endsAt = String(formData.get("ends_at") || "");
  const status = String(formData.get("status") || "draft");

  const coverImageUrl = String(
    formData.get("cover_image_url") || ""
  ).trim();

  if (!titleFr || !titleEn || !titleAr) {
    redirect(
      "/protected/finance/donations/campaigns?error=missing_titles"
    );
  }

  if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
    redirect(
      "/protected/finance/donations/campaigns?error=invalid_target"
    );
  }

  if (!startsAt || !endsAt || endsAt < startsAt) {
    redirect(
      "/protected/finance/donations/campaigns?error=invalid_dates"
    );
  }

  const allowedStatuses = [
    "draft",
    "open",
    "paused",
    "completed",
    "closed",
  ];

  if (!allowedStatuses.includes(status)) {
    redirect(
      "/protected/finance/donations/campaigns?error=invalid_status"
    );
  }

  const { error } = await supabase.rpc(
    "admin_save_donation_campaign",
    {
      p_campaign_id: campaignId || null,
      p_title_fr: titleFr,
      p_title_en: titleEn,
      p_title_ar: titleAr,
      p_description_fr: descriptionFr,
      p_description_en: descriptionEn,
      p_description_ar: descriptionAr,
      p_target_amount: targetAmount,
      p_starts_at: startsAt,
      p_ends_at: endsAt,
      p_status: status,
      p_cover_image_url: coverImageUrl || null,
    }
  );

  if (error) {
    redirect(
      `/protected/finance/donations/campaigns?error=${encodeURIComponent(
        error.message
      )}`
    );
  }

  refreshDonationPages();

  redirect(
    `/protected/finance/donations/campaigns?success=${
      campaignId ? "updated" : "created"
    }`
  );
}

export async function setDonationCampaignAction(formData: FormData) {
  const supabase = await authenticatedClient();

  const transactionId = String(
    formData.get("transaction_id") || ""
  ).trim();

  const campaignId = String(
    formData.get("campaign_id") || ""
  ).trim();

  if (!transactionId) {
    redirect("/protected/finance/donations?error=missing_id");
  }

  const { error } = await supabase.rpc(
    "admin_set_donation_campaign",
    {
      p_transaction_id: transactionId,
      p_campaign_id: campaignId || null,
    }
  );

  if (error) {
    redirect(
      `/protected/finance/donations?error=${encodeURIComponent(
        error.message
      )}`
    );
  }

  refreshDonationPages();

  redirect(
    "/protected/finance/donations?success=campaign_linked"
  );
}
