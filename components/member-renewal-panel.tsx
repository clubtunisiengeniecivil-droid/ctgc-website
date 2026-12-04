
"use client";

import { useEffect, useMemo, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

type RenewalRequest = {
  id: string;
  status: string;
  requested_at: string | null;
  reviewed_at: string | null;
  completed_at: string | null;
  admin_note: string | null;
  payment_transaction_id: string | null;
};

function getText(
  object: Record<string, unknown>,
  keys: string[]
): string | null {
  for (const key of keys) {
    const value = object[key];

    if (value !== null && value !== undefined && String(value).trim()) {
      return String(value);
    }
  }

  return null;
}

function normalizeRequest(data: unknown): RenewalRequest | null {
  let item: unknown = data;

  if (Array.isArray(data)) {
    item = data[0] ?? null;
  }

  if (!item || typeof item !== "object") {
    return null;
  }

  const object = item as Record<string, unknown>;

  if (object.request && typeof object.request === "object") {
    item = object.request;
  }

  const request = item as Record<string, unknown>;
  const id = getText(request, ["id", "request_id"]);

  if (!id) return null;

  return {
    id,
    status: getText(request, ["status"]) ?? "pending",
    requested_at: getText(request, ["requested_at"]),
    reviewed_at: getText(request, ["reviewed_at"]),
    completed_at: getText(request, ["completed_at"]),
    admin_note: getText(request, ["admin_note"]),
    payment_transaction_id: getText(request, [
      "payment_transaction_id",
    ]),
  };
}

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function statusPresentation(status: string) {
  switch (status.toLowerCase()) {
    case "approved":
      return {
        label: "Approved",
        className: "border-blue-200 bg-blue-50 text-blue-800",
        description:
          "Your request has been approved. Please follow the payment instructions from CTGC.",
      };

    case "rejected":
      return {
        label: "Rejected",
        className: "border-red-200 bg-red-50 text-red-800",
        description:
          "Your renewal request was rejected. Contact the CTGC administration team if you need clarification.",
      };

    case "completed":
      return {
        label: "Completed",
        className: "border-emerald-200 bg-emerald-50 text-emerald-800",
        description:
          "Your renewal has been completed and your membership has been renewed.",
      };

    default:
      return {
        label: "Pending review",
        className: "border-amber-200 bg-amber-50 text-amber-800",
        description:
          "Your request has been submitted and is waiting for administrative review.",
      };
  }
}

export default function MemberRenewalPanel() {
  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
      ),
    []
  );

  const [request, setRequest] = useState<RenewalRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      const { data, error: rpcError } = await supabase.rpc(
        "get_my_membership_renewal_request"
      );

      if (cancelled) return;

      if (rpcError) {
        setError(rpcError.message);
      } else {
        setRequest(normalizeRequest(data));
      }

      setLoading(false);
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [supabase]);

  async function refreshRequest() {
    setRefreshing(true);
    setError("");

    const { data, error: rpcError } = await supabase.rpc(
      "get_my_membership_renewal_request"
    );

    if (rpcError) {
      setError(rpcError.message);
    } else {
      setRequest(normalizeRequest(data));
    }

    setRefreshing(false);
  }

  async function submitRequest() {
    const confirmed = window.confirm(
      "Submit a membership renewal request to CTGC?"
    );

    if (!confirmed) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    const { error: rpcError } = await supabase.rpc(
      "submit_membership_renewal_request"
    );

    if (rpcError) {
      setError(rpcError.message);
      setSubmitting(false);
      return;
    }

    const { data, error: refreshError } = await supabase.rpc(
      "get_my_membership_renewal_request"
    );

    if (refreshError) {
      setError(
        "Your request was submitted, but its latest status could not be loaded. Please refresh."
      );
    } else {
      setRequest(normalizeRequest(data));
      setSuccess("Your membership renewal request was submitted successfully.");
    }

    setSubmitting(false);
  }

  const presentation = request
    ? statusPresentation(request.status)
    : null;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-slate-50 px-6 py-5">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-700">
          CTGC Membership
        </p>
        <h2 className="mt-2 text-xl font-bold text-slate-900">
          Membership renewal
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Submit and track your annual membership renewal.
        </p>
      </div>

      <div className="space-y-5 p-6">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            {success}
          </div>
        )}

        {loading ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Loading your renewal information...
          </div>
        ) : request && presentation ? (
          <>
            <div
              className={`rounded-xl border p-5 ${presentation.className}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold">Request status</p>
                <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-bold">
                  {presentation.label}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed">
                {presentation.description}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Submitted on</p>
                <p className="mt-2 font-semibold text-slate-900">
                  {formatDate(request.requested_at)}
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Last reviewed</p>
                <p className="mt-2 font-semibold text-slate-900">
                  {formatDate(request.reviewed_at)}
                </p>
              </div>

              {request.completed_at && (
                <div className="rounded-lg bg-slate-50 p-4 sm:col-span-2">
                  <p className="text-xs text-slate-500">Completed on</p>
                  <p className="mt-2 font-semibold text-slate-900">
                    {formatDate(request.completed_at)}
                  </p>
                </div>
              )}
            </div>

            {request.admin_note && (
              <div className="rounded-lg border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-900">
                  Message from CTGC administration
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                  {request.admin_note}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <p className="text-xs text-slate-400">
                Request ID: {request.id}
              </p>

              <button
                type="button"
                onClick={() => void refreshRequest()}
                disabled={refreshing}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {refreshing ? "Refreshing..." : "Refresh status"}
              </button>
            </div>

            {request.status === "rejected" && (
              <p className="text-xs leading-relaxed text-slate-500">
                If you believe this decision needs reconsideration, contact
                CTGC administration before submitting another request.
              </p>
            )}
          </>
        ) : (
          <>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="font-semibold text-slate-900">
                Ready to renew your membership?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Submit a renewal request to the CTGC administration team.
                Your request will be reviewed before payment and renewal are
                completed.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void submitRequest()}
              disabled={submitting}
              className="w-full rounded-lg bg-amber-600 px-5 py-3 font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Submitting request..."
                : "Request membership renewal"}
            </button>

            <p className="text-xs leading-relaxed text-slate-400">
              Submitting a request does not renew your membership or confirm
              payment. The administration team will review it first.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
