
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type ApproveApplicationProps = {
  applicationId: string;
  applicantUserId: string | null;
  currentStatus: string;
  currentReviewerNotes: string | null;
};

const eligibleStatuses = ["submitted", "under_review", "interview"];

export default function ApproveApplication({
  applicationId,
  applicantUserId,
  currentStatus,
  currentReviewerNotes,
}: ApproveApplicationProps) {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const canApprove =
    applicantUserId !== null &&
    eligibleStatuses.includes(currentStatus);

  async function handleApprove() {
    const confirmed = window.confirm(
      "Approve this candidate and create an active CTGC membership? This action will update the application and create a membership."
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "approve_application",
        {
          p_application_id: applicationId,
          p_reviewer_notes: currentReviewerNotes?.trim() || null,
        }
      );

      if (rpcError) throw rpcError;

      if (!data || !data.success) {
        throw new Error(
          data?.message ?? "Unable to approve this application."
        );
      }

      setMessage(
        `Candidate approved. Membership number: ${
          data.membership_number ?? "Created successfully"
        }`
      );

      router.refresh();
    } catch (err: unknown) {
      console.error("Approval error:", err);

      if (err instanceof Error) {
        console.error("Error message:", err.message);
        console.error("Error stack:", err.stack);
      }

      if (typeof err === "object" && err !== null) {
        console.error(
          "Full error:",
          JSON.stringify(err, Object.getOwnPropertyNames(err), 2)
        );
      }

      const errorMessage =
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while approving the application.";

      setError(errorMessage);
    }
  }

  return (
    <section className="rounded-xl border bg-card p-6 shadow-sm">
      <h2 className="text-lg font-semibold">
        Candidate Approval & Membership
      </h2>

      <p className="mt-1 text-sm text-muted-foreground">
        Approving this candidate will automatically create an active CTGC
        membership.
      </p>

      {!applicantUserId ? (
        <p className="mt-4 rounded-lg bg-muted p-4 text-sm text-muted-foreground">
          This application is not linked to a CTGC account. Link a verified
          account before approving the candidate.
        </p>
      ) : !canApprove ? (
        <p className="mt-4 rounded-lg bg-muted p-4 text-sm text-muted-foreground">
          This application cannot be approved from its current status:
          {" "}{currentStatus}.
        </p>
      ) : (
        <button
          type="button"
          onClick={handleApprove}
          disabled={loading}
          className="mt-5 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Approving..." : "Approve & Create Membership"}
        </button>
      )}

      {message && (
        <p className="mt-4 text-sm text-green-600">
          {message}
        </p>
      )}

      {error && (
        <p className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}

