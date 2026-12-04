
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

type RenewalRequest = {
  id: string;
  member_id: string;
  status: string;
  requested_at: string | null;
  reviewed_at: string | null;
  admin_note: string | null;
  member_name: string;
  member_email: string;
  membership_number: string;
};

type PaymentForm = {
  amount: string;
  payment_method: string;
  reference_number: string;
};

const initialPayment: PaymentForm = {
  amount: "30",
  payment_method: "bank_transfer",
  reference_number: "",
};

function getText(
  object: Record<string, unknown>,
  keys: string[],
  fallback = ""
): string {
  for (const key of keys) {
    const value = object[key];
    if (value !== null && value !== undefined && String(value).trim()) {
      return String(value);
    }
  }

  return fallback;
}

function normalizeRequests(data: unknown): RenewalRequest[] {
  let rows: unknown[] = [];

  if (Array.isArray(data)) {
    rows = data;
  } else if (data && typeof data === "object") {
    const object = data as Record<string, unknown>;

    if (Array.isArray(object.requests)) {
      rows = object.requests;
    } else if (Array.isArray(object.data)) {
      rows = object.data;
    } else if (
      object.requests &&
      typeof object.requests === "object"
    ) {
      rows = [object.requests];
    }
  }

  return rows
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object"
    )
    .map((item) => ({
      id: getText(item, ["id", "request_id"]),
      member_id: getText(item, ["member_id"]),
      status: getText(item, ["status"], "pending"),
      requested_at: getText(item, ["requested_at"]) || null,
      reviewed_at: getText(item, ["reviewed_at"]) || null,
      admin_note: getText(item, ["admin_note"]) || null,
      member_name: getText(
        item,
        ["member_name", "full_name", "name"],
        "Unnamed member"
      ),
      member_email: getText(
        item,
        ["email", "member_email"],
        "—"
      ),
      membership_number: getText(
        item,
        ["membership_number"],
        "Not available"
      ),
    }))
    .filter((request) => request.id);
}

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function statusClasses(status: string) {
  switch (status.toLowerCase()) {
    case "approved":
      return "bg-blue-100 text-blue-800";
    case "rejected":
      return "bg-red-100 text-red-800";
    case "completed":
      return "bg-emerald-100 text-emerald-800";
    default:
      return "bg-amber-100 text-amber-800";
  }
}

export default function MembershipRenewalsClient() {
  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
      ),
    []
  );

  const [requests, setRequests] = useState<RenewalRequest[]>([]);
  const [selected, setSelected] = useState<RenewalRequest | null>(null);
  const [payment, setPayment] =
    useState<PaymentForm>(initialPayment);
  const [adminNote, setAdminNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRequests = useCallback(async () => {
    setError("");

    const { data, error: rpcError } = await supabase.rpc(
      "admin_list_membership_renewal_requests"
    );

    if (rpcError) {
      setError(rpcError.message);
      setRequests([]);
      setSelected(null);
      return;
    }

    const normalized = normalizeRequests(data);

    setRequests(normalized);

    setSelected((current) => {
      if (!current) return null;

      return (
        normalized.find((item) => item.id === current.id) ?? null
      );
    });
  }, [supabase]);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      const { data, error: rpcError } = await supabase.rpc(
        "admin_list_membership_renewal_requests"
      );

      if (cancelled) return;

      if (rpcError) {
        setError(rpcError.message);
        setRequests([]);
      } else {
        setRequests(normalizeRequests(data));
      }

      setLoading(false);
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const counts = {
    total: requests.length,
    pending: requests.filter((r) => r.status === "pending").length,
    approved: requests.filter((r) => r.status === "approved").length,
    completed: requests.filter((r) => r.status === "completed").length,
    rejected: requests.filter((r) => r.status === "rejected").length,
  };

  async function reviewRequest(
    decision: "approved" | "rejected"
  ) {
    if (!selected) return;

    setProcessing(true);
    setError("");
    setSuccess("");

    const { error: rpcError } = await supabase.rpc(
      "admin_review_membership_renewal_request",
      {
        p_request_id: selected.id,
        p_decision: decision,
        p_admin_note: adminNote.trim() || null,
      }
    );

    if (rpcError) {
      setError(rpcError.message);
      setProcessing(false);
      return;
    }

    setSuccess(
      decision === "approved"
        ? "Renewal request approved."
        : "Renewal request rejected."
    );

    setAdminNote("");

    await loadRequests();

    setProcessing(false);
  }

  async function completeRenewal() {
    if (!selected) return;

    const amount = Number(payment.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid payment amount.");
      return;
    }

    if (!payment.payment_method.trim()) {
      setError("Select a payment method.");
      return;
    }

    if (!payment.reference_number.trim()) {
      setError("Enter the payment reference.");
      return;
    }

    const confirmed = window.confirm(
      `Confirm payment of ${amount.toFixed(3)} TND and complete this membership renewal?`
    );

    if (!confirmed) return;

    setProcessing(true);
    setError("");
    setSuccess("");

    const { data, error: rpcError } = await supabase.rpc(
      "admin_complete_membership_renewal",
      {
        p_request_id: selected.id,
        p_amount: amount,
        p_payment_method: payment.payment_method,
        p_reference_number: payment.reference_number.trim(),
      }
    );

    if (rpcError) {
      setError(rpcError.message);
      setProcessing(false);
      return;
    }

    const result = data as Record<string, unknown> | null;

    setSuccess(
      `Renewal completed successfully. New expiry date: ${
        result?.expires_at
          ? formatDate(String(result.expires_at))
          : "updated"
      }.`
    );

    setPayment(initialPayment);
    setAdminNote("");

    await loadRequests();

    setProcessing(false);
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 md:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">
              CTGC Administration
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              Membership Renewals
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Review applications, manage decisions and record renewal payments.
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              setLoading(true);
              await loadRequests();
              setLoading(false);
            }}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh requests"}
          </button>
        </header>

        <section className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {[
            { label: "Total", value: counts.total },
            { label: "Pending", value: counts.pending },
            { label: "Approved", value: counts.approved },
            { label: "Completed", value: counts.completed },
            { label: "Rejected", value: counts.rejected },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className="mt-2 text-3xl font-bold">
                {item.value}
              </p>
            </div>
          ))}
        </section>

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

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5">
              <h2 className="font-bold">Renewal requests</h2>
              <p className="mt-1 text-sm text-slate-500">
                Select a request to review its details.
              </p>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Loading renewal requests...
              </div>
            ) : requests.length === 0 ? (
              <div className="p-8 text-center">
                <p className="font-semibold">
                  No renewal requests found
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  New member requests will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {requests.map((request) => (
                  <button
                    type="button"
                    key={request.id}
                    onClick={() => {
                      setSelected(request);
                      setError("");
                      setSuccess("");
                      setAdminNote(request.admin_note ?? "");
                    }}
                    className={`w-full p-5 text-left transition hover:bg-slate-50 ${
                      selected?.id === request.id
                        ? "bg-amber-50 ring-1 ring-inset ring-amber-300"
                        : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {request.member_name}
                        </p>

                        <p className="mt-1 truncate text-sm text-slate-500">
                          {request.member_email}
                        </p>

                        <p className="mt-2 text-xs text-slate-400">
                          {request.membership_number}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusClasses(
                          request.status
                        )}`}
                      >
                        {request.status}
                      </span>
                    </div>

                    <p className="mt-3 text-xs text-slate-400">
                      Requested: {formatDate(request.requested_at)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            {!selected ? (
              <div className="flex min-h-72 flex-col items-center justify-center text-center">
                <div className="text-4xl text-slate-300">↗</div>

                <h2 className="mt-4 font-semibold">
                  Request details
                </h2>

                <p className="mt-2 max-w-xs text-sm text-slate-500">
                  Select a renewal request from the list to manage it.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">
                      Selected request
                    </p>

                    <h2 className="mt-2 text-xl font-bold">
                      {selected.member_name}
                    </h2>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses(
                      selected.status
                    )}`}
                  >
                    {selected.status}
                  </span>
                </div>

                <div className="space-y-3 rounded-lg bg-slate-50 p-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Email</span>
                    <span className="break-all text-right font-medium">
                      {selected.member_email}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">
                      Membership number
                    </span>
                    <span className="font-medium">
                      {selected.membership_number}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Requested</span>
                    <span className="text-right font-medium">
                      {formatDate(selected.requested_at)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Request ID</span>
                    <span className="max-w-44 break-all text-right font-mono text-xs">
                      {selected.id}
                    </span>
                  </div>
                </div>

                {selected.status === "pending" && (
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="admin-note"
                        className="mb-2 block text-sm font-semibold"
                      >
                        Administrative note
                      </label>

                      <textarea
                        id="admin-note"
                        value={adminNote}
                        onChange={(event) =>
                          setAdminNote(event.target.value)
                        }
                        rows={3}
                        placeholder="Optional decision note..."
                        className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => void reviewRequest("approved")}
                        className="rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        Approve request
                      </button>

                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => void reviewRequest("rejected")}
                        className="rounded-lg bg-red-700 px-4 py-3 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                      >
                        Reject request
                      </button>
                    </div>
                  </div>
                )}

                {selected.status === "approved" && (
                  <div className="space-y-4 border-t border-slate-200 pt-5">
                    <div>
                      <h3 className="font-bold">
                        Record renewal payment
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        The payment and membership renewal are processed together.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="payment-amount"
                        className="mb-2 block text-sm font-semibold"
                      >
                        Amount (TND)
                      </label>

                      <input
                        id="payment-amount"
                        type="number"
                        min="0.001"
                        step="0.001"
                        value={payment.amount}
                        onChange={(event) =>
                          setPayment((current) => ({
                            ...current,
                            amount: event.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="payment-method"
                        className="mb-2 block text-sm font-semibold"
                      >
                        Payment method
                      </label>

                      <select
                        id="payment-method"
                        value={payment.payment_method}
                        onChange={(event) =>
                          setPayment((current) => ({
                            ...current,
                            payment_method: event.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none focus:border-amber-500"
                      >
                        <option value="bank_transfer">
                          Bank transfer
                        </option>
                        <option value="cash">Cash</option>
                        <option value="cheque">Cheque</option>
                        <option value="online_payment">
                          Online payment
                        </option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="payment-reference"
                        className="mb-2 block text-sm font-semibold"
                      >
                        Payment reference
                      </label>

                      <input
                        id="payment-reference"
                        type="text"
                        value={payment.reference_number}
                        onChange={(event) =>
                          setPayment((current) => ({
                            ...current,
                            reference_number: event.target.value,
                          }))
                        }
                        placeholder="Receipt or transaction reference"
                        className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-amber-500"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => void completeRenewal()}
                      className="w-full rounded-lg bg-amber-600 px-4 py-3 font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      {processing
                        ? "Processing..."
                        : "Confirm payment and renew membership"}
                    </button>

                    <p className="text-xs leading-relaxed text-slate-400">
                      Only use this action after payment has actually been
                      received and verified.
                    </p>
                  </div>
                )}

                {selected.status === "completed" && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                    This renewal has been completed.
                  </div>
                )}

                {selected.status === "rejected" && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                    This renewal request was rejected.
                  </div>
                )}

                {selected.admin_note && (
                  <div className="border-t border-slate-200 pt-4">
                    <p className="text-sm font-semibold">
                      Previous admin note
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                      {selected.admin_note}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
