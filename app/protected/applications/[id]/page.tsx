
import AccountLink from "../account-link";
import ApplicationReview from "../application-review";
import ApproveApplication from "../approve-application";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export const instant = false;
type Application = {
  id: string;
  applicant_user_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  institution: string | null;
  study_level: string | null;
  specialization: string | null;
  motivation: string | null;
  experience: string | null;
  linkedin_url: string | null;
  cv_path: string | null;
  status: string;
  reviewer_notes: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  privacy_consent: boolean;
};

type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  locale: string | null;
};

type Campaign = {
  id: string;
  name_fr: string;
  name_en: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
};

type Department = {
  id: string;
  name_fr: string;
  name_en: string;
  slug: string;
};

type HistoryItem = {
  id: string;
  old_status: string | null;
  new_status: string;
  note: string | null;
  created_at: string;
};

type DetailsResponse = {
  success: boolean;
  application: Application;
  applicant_profile: Profile | null;
  campaign: Campaign | null;
  department: Department | null;
  history: HistoryItem[];
  message?: string;
};

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );
}

function statusStyle(status: string) {
  switch (status) {
    case "accepted":
      return "bg-green-100 text-green-800";
    case "rejected":
      return "bg-red-100 text-red-800";
    case "interview":
      return "bg-purple-100 text-purple-800";
    case "under_review":
      return "bg-blue-100 text-blue-800";
    case "waitlisted":
      return "bg-yellow-100 text-yellow-800";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-medium">
        {value || "Not provided"}
      </p>
    </div>
  );
}

export default async function ApplicationDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();

  if (!claims?.claims) {
    redirect("/auth/login");
  }

  const { data, error } = await supabase.rpc(
    "get_recruitment_application_details",
    {
      p_application_id: id,
    }
  );

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          href="/protected/applications"
          className="text-sm text-primary hover:underline"
        >
          ← Back to applications
        </Link>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          Unable to retrieve application details: {error.message}
        </div>
      </div>
    );
  }

  const result = data as unknown as DetailsResponse;

  if (!result?.success || !result.application) {
    notFound();
  }

  const application = result.application;
  const profile = result.applicant_profile;
  const campaign = result.campaign;
  const department = result.department;
  const history = result.history ?? [];

  let cvUrl: string | null = null;
  let cvError: string | null = null;

  if (application.cv_path) {
    const { data: signedUrlData, error: signedUrlError } =
      await supabase.storage
        .from("application-cvs")
        .createSignedUrl(application.cv_path, 60 * 5);

    if (signedUrlError) {
      cvError = signedUrlError.message;
    } else {
      cvUrl = signedUrlData.signedUrl;
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link
          href="/protected/applications"
          className="text-sm font-medium text-primary hover:underline"
        >
          ← Back to applications
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-sm text-muted-foreground">
              Recruitment application
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              {application.full_name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Application ID: {application.id}
            </p>
          </div>

          <span
            className={`inline-flex w-fit rounded-full px-3 py-1.5 text-sm font-medium ${statusStyle(
              application.status
            )}`}
          >
            {statusLabel(application.status)}
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Submitted</p>
          <p className="mt-2 font-semibold">
            {formatDate(application.submitted_at)}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Campaign</p>
          <p className="mt-2 font-semibold">
            {campaign?.name_en || campaign?.name_fr || "—"}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Department</p>
          <p className="mt-2 font-semibold">
            {department?.name_en || department?.name_fr || "—"}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Last reviewed</p>
          <p className="mt-2 font-semibold">
            {formatDate(application.reviewed_at)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-5 text-lg font-semibold">
              Personal information
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <Detail label="Full name" value={application.full_name} />
              <Detail label="Email" value={application.email} />
              <Detail label="Phone" value={application.phone} />
              <Detail label="LinkedIn" value={application.linkedin_url} />

              <Detail
                label="Registered account"
                value={
                  application.applicant_user_id
                    ? "Linked to a CTGC account"
                    : "No linked account"
                }
              />

              <Detail
                label="Account profile name"
                value={profile?.full_name ?? null}
              />
            </div>
          </section>

          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-5 text-lg font-semibold">
              Academic background
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <Detail
                label="Institution"
                value={application.institution}
              />
              <Detail
                label="Study level"
                value={application.study_level}
              />
              <Detail
                label="Specialization"
                value={application.specialization}
              />
            </div>
          </section>

          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">
              Motivation
            </h2>

            <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
              {application.motivation || "No motivation provided."}
            </p>
          </section>

          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">
              Previous experience
            </h2>

            <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
              {application.experience || "No experience provided."}
            </p>
          </section>
        </div>

        <div className="space-y-6">
          <AccountLink
            applicationId={application.id}
            isLinked={Boolean(application.applicant_user_id)}
          />

          <ApproveApplication
            applicationId={application.id}
            applicantUserId={application.applicant_user_id}
            currentStatus={application.status}
            currentReviewerNotes={application.reviewer_notes}
          />

          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">
              Candidate CV
            </h2>

            {!application.cv_path ? (
              <p className="text-sm text-muted-foreground">
                No CV was uploaded.
              </p>
            ) : cvUrl ? (
              <a
                href={cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Open CV
              </a>
            ) : (
              <p className="text-sm text-red-600">
                Unable to generate a secure CV link: {cvError}
              </p>
            )}

            <p className="mt-3 text-xs text-muted-foreground">
              CV access links expire after five minutes.
            </p>
          </section>

          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">
              Recruitment information
            </h2>

            <div className="space-y-4">
              <Detail
                label="Campaign"
                value={campaign?.name_en || campaign?.name_fr || null}
              />
              <Detail
                label="Campaign status"
                value={campaign?.status ?? null}
              />
              <Detail
                label="Department"
                value={department?.name_en || department?.name_fr || null}
              />
              <Detail
                label="Privacy consent"
                value={application.privacy_consent ? "Granted" : "Not granted"}
              />
            </div>
          </section>

          <ApplicationReview
            applicationId={application.id}
            currentStatus={application.status}
            currentReviewerNotes={application.reviewer_notes}
          />
        </div>
      </div>

      <section className="rounded-xl border bg-card p-6">
        <h2 className="mb-5 text-lg font-semibold">
          Application history
        </h2>

        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No status history available.
          </p>
        ) : (
          <div className="space-y-5">
            {history.map((item) => (
              <div
                key={item.id}
                className="border-l-2 border-primary/30 pl-4"
              >
                <p className="font-medium">
                  {item.old_status
                    ? `${statusLabel(item.old_status)} → `
                    : ""}
                  {statusLabel(item.new_status)}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDate(item.created_at)}
                </p>

                {item.note && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {item.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
