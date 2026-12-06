"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function setApplicationStatus(formData: FormData) {
  const id = String(formData.get("application_id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !status) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_job_application_status", {
    p_application_id: id,
    p_status: status,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/protected/opportunities/applications");
}


export async function setListingStatus(formData: FormData) {
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !status) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_listing_status", {
    p_listing_id: id,
    p_status: status,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/protected/opportunities");
  revalidatePath("/opportunities");
}

const LISTING_TYPES = [
  "internship",
  "pfe",
  "full_time",
  "part_time",
  "freelance",
];

function field(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function optional(form: FormData, name: string): string | null {
  const value = field(form, name);
  return value === "" ? null : value;
}

export async function createListing(formData: FormData) {
  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) redirect("/auth/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/member");

  const title = field(formData, "title");
  const companyName = field(formData, "company_name");
  const description = field(formData, "description");
  const listingType = field(formData, "listing_type");
  const applicationUrl = optional(formData, "application_url");
  const applicationEmail = optional(formData, "application_email");
  const durationRaw = field(formData, "duration_months");
  const expiresAt = optional(formData, "expires_at");
  const intent = field(formData, "intent");

  let error = "";

  if (title.length < 3 || title.length > 200) {
    error = "Title must contain between 3 and 200 characters.";
  } else if (companyName.length < 2 || companyName.length > 200) {
    error = "Company name must contain between 2 and 200 characters.";
  } else if (description.length < 20) {
    error = "Description must contain at least 20 characters.";
  } else if (!LISTING_TYPES.includes(listingType)) {
    error = "Choose a valid listing type.";
  } else if (applicationUrl && !/^https?:\/\//i.test(applicationUrl)) {
    error = "The application link must start with https://";
  } else if (
    applicationEmail &&
    !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(applicationEmail)
  ) {
    error = "The application email is not valid.";
  }

  let durationMonths: number | null = null;
  if (!error && durationRaw !== "") {
    durationMonths = Number(durationRaw);
    if (
      !Number.isInteger(durationMonths) ||
      durationMonths < 1 ||
      durationMonths > 60
    ) {
      error = "Duration must be a whole number between 1 and 60 months.";
    }
  }

  if (error) {
    redirect(`/protected/opportunities/new?error=${encodeURIComponent(error)}`);
  }

  const publish = intent === "publish";

  const { error: insertError } = await supabase.from("job_listings").insert({
    title,
    company_name: companyName,
    listing_type: listingType,
    location_city: optional(formData, "location_city"),
    location_country: field(formData, "location_country") || "Tunisia",
    is_remote: formData.get("is_remote") === "on",
    description,
    requirements: optional(formData, "requirements"),
    specialization: optional(formData, "specialization"),
    study_level: optional(formData, "study_level"),
    duration_months: durationMonths,
    is_paid: formData.get("is_paid") === "on",
    salary_range: optional(formData, "salary_range"),
    application_url: applicationUrl,
    application_email: applicationEmail,
    contact_name: optional(formData, "contact_name"),
    expires_at: expiresAt,
    status: publish ? "published" : "pending",
    published_at: publish ? new Date().toISOString() : null,
    posted_by_user_id: uid,
    reviewed_by: publish ? uid : null,
  });

  if (insertError) {
    redirect(
      `/protected/opportunities/new?error=${encodeURIComponent(
        "The listing could not be saved. " + insertError.message,
      )}`,
    );
  }

  revalidatePath("/protected/opportunities");
  revalidatePath("/opportunities");
  redirect("/protected/opportunities");
}