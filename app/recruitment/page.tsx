
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  CheckCircle2,
  Loader2,
  FileText,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Campaign = {
  id: string;
  name_en: string;
  name_fr: string;
  description_en: string | null;
  description_fr: string | null;
  start_date: string | null;
  end_date: string | null;
};

type Department = {
  id: string;
  name_en: string;
  name_fr: string;
  slug: string;
};

export default function RecruitmentPage() {
  // Memoized so the client isn't recreated on every render, which would
  // otherwise turn `supabase` into an effect dependency that changes every
  // time and re-triggers the data load on every render.
  const supabase = useMemo(() => createClient(), []);

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    async function loadRecruitmentData() {
      setLoading(true);

      const today = new Date().toISOString().split("T")[0];

      const [campaignResult, departmentResult] = await Promise.all([
        supabase
          .from("recruitment_campaigns")
          .select(
            "id, name_en, name_fr, description_en, description_fr, start_date, end_date"
          )
          .eq("status", "open"),

        supabase
          .from("departments")
          .select("id, name_en, name_fr, slug")
          .eq("is_active", true)
          .order("name_en"),
      ]);

      if (campaignResult.error) {
        setError("Unable to load recruitment campaigns. Please try again later.");
      } else {
        const activeCampaigns = (campaignResult.data || []).filter(
          (campaign) =>
            (!campaign.start_date || campaign.start_date <= today) &&
            (!campaign.end_date || campaign.end_date >= today)
        );

        setCampaigns(activeCampaigns);
      }

      if (departmentResult.error) {
        setError("Unable to load departments. Please refresh the page.");
      } else {
        setDepartments(departmentResult.data || []);
      }

      setLoading(false);
    }

    loadRecruitmentData();
  }, [supabase]);

  function handleFileChange(file: File | null) {
    setError("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please upload a PDF file.");
      setSelectedFile(null);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Your CV must not exceed 10 MB.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess(false);

    const form = event.currentTarget;
    const formData = new FormData(form);

    if (!selectedFile) {
      setError("Please upload your CV in PDF format.");
      return;
    }

    if (!formData.get("privacy_consent")) {
      setError("You must accept the privacy policy before submitting.");
      return;
    }

    setSubmitting(true);

    formData.set("cv", selectedFile);

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("submit-application", {
          body: formData,
        });
if (functionError) {
  let details = "";

  if (functionError.context instanceof Response) {
    details = await functionError.context.clone().text();
  }

  console.error("Application submission error:", {
    message: functionError.message,
    status: functionError.context?.status,
    details,
  });

  throw new Error(details || functionError.message);
}
      if (functionError) {
        throw new Error(
          functionError.message || "Application submission failed."
        );
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setSuccess(true);
      setSelectedFile(null);
      form.reset();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.";

      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102849] text-white">
              <Users size={24} />
            </div>
            <div>
              <p className="text-xl font-black tracking-widest text-[#102849]">
                CTGC
              </p>
              <p className="text-[9px] font-semibold tracking-widest text-slate-500">
                GÉNIE CIVIL
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-800"
          >
            <ArrowLeft size={17} />
            Back to homepage
          </Link>
        </div>
      </header>

      {/* Intro */}
      <section className="bg-[#102849] px-5 py-16 text-white lg:py-24">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-bold tracking-[0.25em] text-blue-300">
            JOIN OUR COMMUNITY
          </p>

          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Become part of CTGC.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl leading-8 text-slate-300">
            Take the next step in your civil engineering journey.
            Join a community built around knowledge, collaboration,
            innovation and professional development.
          </p>
        </div>
      </section>

      {/* Application */}
      <section className="px-5 py-16 lg:py-20">
        <div className="mx-auto max-w-4xl">
          {success && (
            <div className="mb-8 rounded-xl border border-green-200 bg-green-50 p-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-1 text-green-700" size={23} />
                <div>
                  <h2 className="font-bold text-green-900">
                    Application submitted successfully!
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-green-800">
                    Thank you for your interest in CTGC. Your application
                    has been received. Our team will review it and contact
                    you using the information you provided.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mb-8">
            <p className="text-xs font-bold tracking-[0.2em] text-blue-700">
              APPLICATION FORM
            </p>
            <h2 className="mt-3 text-3xl font-bold text-[#102849]">
              Apply to join CTGC
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-500">
              Complete the form below. Fields marked with * are required.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-16">
              <Loader2 className="animate-spin text-blue-800" size={28} />
              <span className="ml-3 text-sm text-slate-500">
                Loading recruitment information...
              </span>
            </div>
          ) : campaigns.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <FileText className="mx-auto text-slate-400" size={38} />
              <h3 className="mt-5 text-xl font-bold text-[#102849]">
                No open recruitment campaigns
              </h3>
              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
                There are currently no active recruitment campaigns.
                Please check again later for new opportunities.
              </p>
              <Link
                href="/"
                className="mt-6 inline-flex items-center font-semibold text-blue-800 hover:text-blue-600"
              >
                Return to homepage <ArrowRight className="ml-2" size={16} />
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10"
            >
              {/* Campaign */}
              <div>
                <h3 className="text-lg font-bold text-[#102849]">
                  01. Recruitment campaign
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Select the campaign you want to apply for.
                </p>

                <div className="mt-5">
                  <label
                    htmlFor="campaign_id"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Campaign *
                  </label>

                  <select
                    id="campaign_id"
                    name="campaign_id"
                    required
                    defaultValue=""
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="" disabled>
                      Select a recruitment campaign
                    </option>
                    {campaigns.map((campaign) => (
                      <option key={campaign.id} value={campaign.id}>
                        {campaign.name_en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Personal information */}
              <div>
                <h3 className="text-lg font-bold text-[#102849]">
                  02. Personal information
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Tell us how we can identify and contact you.
                </p>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-semibold">
                      Full name *
                    </label>
                    <input
                      name="full_name"
                      type="text"
                      required
                      maxLength={150}
                      autoComplete="name"
                      placeholder="Your full name"
                      className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Email address *
                    </label>
                    <input
                      name="email"
                      type="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                      placeholder="example@email.com"
                      className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Phone number *
                    </label>
                    <input
                      name="phone"
                      type="tel"
                      required
                      maxLength={30}
                      autoComplete="tel"
                      placeholder="+216 XX XXX XXX"
                      className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Education */}
              <div>
                <h3 className="text-lg font-bold text-[#102849]">
                  03. Education and specialization
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Tell us about your academic background.
                </p>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Institution *
                    </label>
                    <input
                      name="institution"
                      type="text"
                      required
                      maxLength={200}
                      placeholder="University or institution"
                      className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Study level *
                    </label>
                    <select
                      name="study_level"
                      required
                      defaultValue=""
                      className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="" disabled>
                        Select your study level
                      </option>
                      <option value="Bachelor">Bachelor</option>
                      <option value="Engineering">Engineering</option>
                      <option value="Master">Master</option>
                      <option value="PhD">PhD</option>
                      <option value="Graduate">Graduate</option>
                      <option value="Professional">Professional</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Specialization *
                    </label>
                    <input
                      name="specialization"
                      type="text"
                      required
                      maxLength={150}
                      placeholder="e.g. Civil Engineering"
                      className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Preferred department
                    </label>
                    <select
                      name="preferred_department_id"
                      defaultValue=""
                      className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="">No preference</option>
                      {departments.map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name_en}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Motivation */}
              <div>
                <h3 className="text-lg font-bold text-[#102849]">
                  04. Motivation and experience
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Help us understand your interests and motivation.
                </p>

                <div className="mt-5 space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Why do you want to join CTGC? *
                    </label>
                    <textarea
                      name="motivation"
                      required
                      minLength={20}
                      maxLength={3000}
                      rows={5}
                      placeholder="Tell us about your motivation, interests and what you hope to contribute..."
                      className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Previous experience
                    </label>
                    <textarea
                      name="experience"
                      maxLength={3000}
                      rows={4}
                      placeholder="Clubs, projects, volunteering, professional experience..."
                      className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      LinkedIn profile
                    </label>
                    <input
                      name="linkedin_url"
                      type="url"
                      maxLength={500}
                      placeholder="https://www.linkedin.com/in/your-profile"
                      className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* CV */}
              <div>
                <h3 className="text-lg font-bold text-[#102849]">
                  05. Curriculum Vitae
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Upload your CV as a PDF document. Maximum size: 10 MB.
                </p>

                <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center transition hover:border-blue-500 hover:bg-blue-50/50">
                  <Upload size={30} className="text-blue-800" />

                  <span className="mt-3 text-sm font-bold text-[#102849]">
                    {selectedFile ? selectedFile.name : "Choose your CV"}
                  </span>

                  <span className="mt-2 text-xs text-slate-500">
                    PDF format · Maximum 10 MB
                  </span>

                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    required
                    className="sr-only"
                    onChange={(event) =>
                      handleFileChange(event.target.files?.[0] || null)
                    }
                  />
                </label>

                {selectedFile && (
                  <div className="mt-3 flex items-center gap-2 text-sm text-green-700">
                    <FileText size={17} />
                    <span>{selectedFile.name}</span>
                  </div>
                )}
              </div>

              <hr className="border-slate-100" />

              {/* Privacy */}
              <div>
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    name="privacy_consent"
                    value="true"
                    required
                    className="mt-1 h-4 w-4 accent-blue-800"
                  />

                  <span className="text-sm leading-6 text-slate-600">
                    I confirm that the information provided is accurate
                    and I consent to CTGC collecting and processing my
                    personal information for recruitment purposes. *
                  </span>
                </label>
              </div>

              {/* Error */}
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center rounded-lg bg-[#102849] px-6 py-4 text-sm font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 animate-spin" size={18} />
                    Submitting application...
                  </>
                ) : (
                  <>
                    Submit application
                    <ArrowRight className="ml-2" size={18} />
                  </>
                )}
              </button>

              <p className="text-center text-xs leading-5 text-slate-400">
                By submitting this form, you confirm that the information
                provided is accurate and that you agree to the privacy
                conditions above.
              </p>
            </form>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0b1c32] px-5 py-8 text-center text-xs text-slate-400">
        <Link href="/" className="font-bold tracking-widest text-white">
          CTGC
        </Link>
        <p className="mt-3">
          © 2026 Club Tunisien du Génie Civil.
          All rights reserved.
        </p>
      </footer>
    </main>
  );
}
