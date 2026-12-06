"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, UploadCloud } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ApplyPanelProps = {
  listingId: string;
  isSignedIn: boolean;
  alreadyApplied: boolean;
  externalUrl: string | null;
};

const MAX_CV_BYTES = 10 * 1024 * 1024;
const card = "mt-6 rounded-2xl border bg-card p-6 text-card-foreground shadow-sm md:p-8";
const input =
  "w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground";
const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-600 disabled:opacity-60";

export function ApplyPanel({ listingId, isSignedIn, alreadyApplied, externalUrl }: ApplyPanelProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(alreadyApplied);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setSubmitting(true);
    setError("");

    const form = new FormData(formElement);
    const cv = form.get("cv");

    if (!(cv instanceof File) || cv.size === 0) {
      setError("Please attach your CV as a PDF.");
      setSubmitting(false);
      return;
    }
    if (cv.size > MAX_CV_BYTES) {
      setError("Your CV must be 10 MB or smaller.");
      setSubmitting(false);
      return;
    }
    if (!cv.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are accepted.");
      setSubmitting(false);
      return;
    }

    const supabase = createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const uid = claims?.claims?.sub;
    if (!uid) {
      setError("Your session expired. Please sign in again.");
      setSubmitting(false);
      return;
    }

    const path = `job-applications/${uid}/${listingId}-${crypto.randomUUID()}.pdf`;

    const { error: uploadError } = await supabase.storage
      .from("application-cvs")
      .upload(path, cv, { contentType: "application/pdf", upsert: false });

    if (uploadError) {
      setError("Your CV could not be uploaded. Try again.");
      setSubmitting(false);
      return;
    }

    const { error: insertError } = await supabase.from("job_applications").insert({
      listing_id: listingId,
      user_id: uid,
      full_name: String(form.get("full_name") || "").trim(),
      email: String(form.get("email") || "").trim(),
      phone: String(form.get("phone") || "").trim() || null,
      cv_path: path,
      cover_note: String(form.get("cover_note") || "").trim() || null,
    });

    if (insertError) {
      await supabase.storage.from("application-cvs").remove([path]);
      setError(
        insertError.code === "23505"
          ? "You have already applied to this opportunity."
          : "Your application could not be saved.",
      );
      setSubmitting(false);
      return;
    }

    setDone(true);
    setSubmitting(false);
  }

  if (done) {
    return (
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-green-300 bg-green-50 p-6 text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-200">
        <CheckCircle2 size={22} className="mt-0.5 shrink-0" />
        <div>
          <p className="font-semibold">Application submitted</p>
          <p className="mt-1 text-sm">The company will review your CV.</p>
        </div>
      </div>
    );
  }

  if (externalUrl) {
    return (
      <div className={`${card} text-center`}>
        <p className="text-sm text-muted-foreground">
          This company accepts applications on its own site.
        </p>
        <a href={externalUrl} target="_blank" rel="noopener noreferrer" className={`mt-4 ${primaryButton}`}>
          Apply on company site
        </a>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className={`${card} text-center`}>
        <p className="font-semibold text-foreground">Create a free account to apply</p>
        <p className="mt-1 text-sm text-muted-foreground">
          It takes a minute and lets you apply to every opportunity with one CV.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link href={`/auth/sign-up?next=/opportunities/${listingId}`} className={primaryButton}>
            Create free account
          </Link>
          <Link
            href={`/auth/login?next=/opportunities/${listingId}`}
            className="rounded-lg border px-5 py-2.5 font-semibold text-foreground hover:bg-muted"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={`${card} space-y-4`}>
      <h2 className="text-lg font-bold text-foreground">Apply now</h2>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium text-foreground">Full name</span>
          <input name="full_name" required minLength={2} maxLength={150} className={input} />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium text-foreground">Email</span>
          <input name="email" type="email" required className={input} />
        </label>
      </div>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium text-foreground">Phone (optional)</span>
        <input name="phone" className={input} />
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium text-foreground">Cover note (optional)</span>
        <textarea name="cover_note" rows={4} maxLength={1500} className={input} />
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium text-foreground">CV (PDF, max 10 MB)</span>
        <input
          name="cv"
          type="file"
          accept="application/pdf"
          required
          className={`${input} file:mr-3 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-foreground`}
        />
      </label>

      <button type="submit" disabled={submitting} className={primaryButton}>
        {submitting ? <Loader2 size={18} className="animate-spin" /> : <UploadCloud size={18} />}
        {submitting ? "Submitting..." : "Submit application"}
      </button>
    </form>
  );
}