
import PrintButton from "./print-button";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Receipt,
  UserRound,
  Wallet,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";

export const instant = false;

type Payment = {
  id: string;
  amount: number;
  currency: string;
  payment_method: string | null;
  reference_number: string | null;
  transaction_date: string;
  period_start: string;
  period_end: string;
  description: string | null;
  recorded_at: string;
};

type History = {
  success: boolean;
  member: {
    id: string;
    membership_number: string;
    full_name: string;
    status: string;
    expires_at: string | null;
  };
  payments: Payment[];
};

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value + "T00:00:00").toLocaleDateString("fr-TN");
}

function formatAmount(amount: number, currency: string) {
  return (
    new Intl.NumberFormat("fr-TN", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(amount) + ` ${currency}`
  );
}

function getReceiptReference(payment: Payment) {
  if (payment.reference_number) return payment.reference_number;

  const compactId = payment.id.replaceAll("-", "").toUpperCase();
  return `CTGC-${compactId.slice(0, 12)}`;
}

export default async function MembershipPaymentHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ member_id?: string }>;
}) {
  const params = await searchParams;
  const memberId = params.member_id;

  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getClaims();

  if (!authData?.claims) {
    redirect("/auth/login");
  }

  if (!memberId) {
    return (
      <div className="rounded-xl border p-8 text-center">
        <Receipt className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
        <h1 className="text-xl font-bold">Payment History</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          No member was selected. Open this page from a member&apos;s payment record.
        </p>
        <Link
          href="/protected/finance/memberships"
          className="mt-5 inline-flex rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Membership Payments
        </Link>
      </div>
    );
  }

  const { data, error } = await (supabase as unknown as {
    rpc: (name: string, args?: Record<string, unknown>) => Promise<{
      data: unknown;
      error: { message: string } | null;
    }>;
  }).rpc(
    "admin_get_member_payment_history",
    { p_member_id: memberId }
  );

  const history = data as History | null;

  if (error || !history?.success) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6">
        <h1 className="font-semibold text-red-700">
          Could not load payment history
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error?.message ?? "The member record could not be found."}
        </p>
        <Link
          href="/protected/finance/memberships"
          className="mt-4 inline-block text-sm underline"
        >
          Back to Membership Payments
        </Link>
      </div>
    );
  }

  const member = history.member;
  const payments = history.payments ?? [];

  return (
    <div className="space-y-7">
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }

          body {
            background: white !important;
          }

          .no-print {
            display: none !important;
          }

          .receipt-card {
            border: 1px solid #cbd5e1 !important;
            break-inside: avoid;
            page-break-inside: avoid;
            margin-bottom: 18px !important;
            box-shadow: none !important;
          }

          main {
            padding: 0 !important;
          }
        }
      `}</style>

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/protected/finance/memberships"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Membership Payments
        </Link>

        <PrintButton />
      </div>

      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-amber-600">
          CTGC FINANCE
        </p>
        <h1 className="mt-1 text-3xl font-bold">Payment History</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Membership payments and printable receipts.
        </p>
      </div>

      <section className="rounded-xl border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-amber-500/10 p-3">
            <UserRound className="h-6 w-6 text-amber-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold">{member.full_name}</h2>
            <p className="text-sm text-muted-foreground">
              {member.membership_number}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Member status</p>
            <p className="mt-1 font-semibold capitalize">{member.status}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Membership expiry</p>
            <p className="mt-1 font-semibold">
              {formatDate(member.expires_at)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Recorded payments</p>
            <p className="mt-1 font-semibold">{payments.length}</p>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <Wallet className="h-5 w-5 text-amber-600" />
        <h2 className="text-xl font-bold">Payment records</h2>
      </div>

      {payments.length === 0 ? (
        <div className="rounded-xl border p-8 text-center">
          <Receipt className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="font-medium">No membership payments recorded.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {payments.map((payment) => {
            const receiptReference = getReceiptReference(payment);

            return (
              <article
                key={payment.id}
                className="receipt-card overflow-hidden rounded-xl border border-slate-200 bg-white text-gray-900 shadow-sm"
              >
                <div className="h-2 bg-gradient-to-r from-slate-950 via-slate-800 to-amber-500" />

                <div className="p-6 sm:p-8">
                  <div className="flex flex-col justify-between gap-5 border-b border-gray-200 pb-5 sm:flex-row">
                    <div>
                      <div className="inline-flex items-center gap-2">
                        <span className="rounded-md bg-slate-950 px-3 py-1.5 text-sm font-black tracking-widest text-white">
                          CTGC
                        </span>
                        <span className="text-xs font-semibold uppercase tracking-widest text-amber-700">
                          Official finance record
                        </span>
                      </div>
                      <h3 className="mt-4 text-2xl font-bold">
                        PAYMENT RECEIPT
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Club Tunisien du Génie Civil
                      </p>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Receipt reference
                      </p>
                      <p className="mt-1 break-all font-mono text-sm font-bold text-slate-900">
                        {receiptReference}
                      </p>
                      <p className="mt-2 text-xs text-gray-500">
                        Issued: {formatDate(payment.transaction_date)}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-6 py-6 sm:grid-cols-2">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-gray-500">
                        Received from
                      </p>
                      <p className="mt-1 font-bold">{member.full_name}</p>
                      <p className="text-sm text-gray-600">
                        {member.membership_number}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs uppercase tracking-wider text-gray-500">
                        Payment method
                      </p>
                      <p className="mt-1 font-semibold capitalize">
                        {(payment.payment_method || "—").replaceAll("_", " ")}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs uppercase tracking-wider text-gray-500">
                        Description
                      </p>
                      <p className="mt-1 font-semibold">
                        Annual CTGC membership fee
                      </p>
                      <p className="text-sm text-gray-600">
                        {payment.description || "Membership fee"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs uppercase tracking-wider text-gray-500">
                        Membership period
                      </p>
                      <p className="mt-1 font-semibold">
                        {formatDate(payment.period_start)} –{" "}
                        {formatDate(payment.period_end)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                        Amount received
                      </p>
                      <p className="mt-1 text-3xl font-black text-slate-950">
                        {formatAmount(
                          Number(payment.amount),
                          payment.currency
                        )}
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-green-800">
                        Payment recorded
                      </span>
                      <p className="mt-2 text-xs text-gray-500">
                        Transaction verified in CTGC records
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-2 border-t border-gray-200 pt-4 text-xs text-gray-500 sm:grid-cols-2">
                    <p>
                      Transaction ID:{" "}
                      <span className="break-all font-mono">
                        {payment.id}
                      </span>
                    </p>
                    <p className="sm:text-right">
                      Recorded: {formatDate(payment.recorded_at)}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-dashed border-gray-300 pt-5 text-center text-xs leading-5 text-gray-500">
                    <p className="font-semibold text-slate-800">
                      CTGC — Club Tunisien du Génie Civil
                    </p>
                    <p>Computer-generated payment record.</p>
                    <p>
                      This receipt is not a digitally signed certificate.
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
