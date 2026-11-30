
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type ApplicationReviewProps = {
  applicationId: string;
  currentStatus: string;
  currentReviewerNotes: string | null;
};

const statusLabels: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  interview: "Interview",
  accepted: "Accepted",
  rejected: "Rejected",
  waitlisted: "Waitlisted",
  withdrawn: "Withdrawn",
};

const allowedTransitions: Record<string, string[]> = {
  submitted: ["under_review", "rejected", "waitlisted"],
  under_review: ["interview", "rejected", "waitlisted"],
  interview: ["rejected", "waitlisted"],
};

export default function ApplicationReview({
  applicationId,
  currentStatus,
  currentReviewerNotes,
}: ApplicationReviewProps) {
  const router = useRouter();
  const supabase = createClient();

  const availableStatuses = allowedTransitions[currentStatus] ?? [];

  const [newStatus, setNewStatus] = useState(
    availableStatuses[0] ?? ""
  );
  const [reviewerNotes, setReviewerNotes] = useState(
    currentReviewerNotes ?? ""
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit() {
    if (!newStatus) return;

    if (
      newStatus === "rejected" &&
      !window.confirm("Are you sure you want to reject this application?")
    ) {
      return;
    }

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "update_application_status",
        {
          p_application_id: applicationId,
          p_new_status: newStatus,
          p_reviewer_notes: reviewerNotes.trim() || null,
        }
      );

      if (rpcError) throw rpcError;

      if (!data || !data.success) {
        throw new Error(
          data?.message ?? "Unable to update application."
        );
      }

      setMessage("Application review updated successfully.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border bg-card p-6 shadow-sm">
      <div className="mb-5">
        <h2 className="text-lg font-semibold">
          Application Review
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Update the candidate&apos;s review status and add internal notes.
        </p>
      </div>

      <div className="mb-5">
        <p className="text-sm text-muted-foreground">
          Current status
        </p>
        <p className="mt-1 font-medium">
          {statusLabels[currentStatus] ?? currentStatus}
        </p>
      </div>

      {availableStatuses.length > 0 ? (
        <>
          <div className="mb-4">
            <label
              htmlFor="application-status"
              className="mb-2 block text-sm font-medium"
            >
              New status
            </label>

            <select
              id="application-status"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              disabled={loading}
            >
              {availableStatuses.map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-5">
            <label
              htmlFor="reviewer-notes"
              className="mb-2 block text-sm font-medium"
            >
              Internal reviewer notes
            </label>

            <textarea
              id="reviewer-notes"
              value={reviewerNotes}
              onChange={(e) => setReviewerNotes(e.target.value)}
              placeholder="Write your evaluation, observations or interview feedback..."
              rows={5}
              maxLength={5000}
              disabled={loading}
              className="w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm"
            />

            <p className="mt-1 text-xs text-muted-foreground">
              These notes are for internal CTGC administration.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading || !newStatus}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save Review"}
          </button>
        </>
      ) : (
        <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
          No further review status transitions are available for this application.
        </p>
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
