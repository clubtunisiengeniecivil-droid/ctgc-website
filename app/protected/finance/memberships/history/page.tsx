
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  Receipt,
  UserRound,
  CalendarDays,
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
  return new Intl.NumberFormat("fr-TN", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(amount) + ` ${currency}`;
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
    redirect("/login");
  }

  if (!memberId) {
    return (
      <div className="rounded-xl border p-8 text-center">
        <Receipt className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
        <h1 className="text-xl font-bold">Payment History</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          No member was selected. Open this page from a member's payment record.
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

  const { data, error } = await (supabase as any).rpc(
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
          body { background: white !important; }
          .no-print { display: none !important; }
          .receipt-card {
            border: 1px solid #999 !important;
            break-inside: avoid;
            page-break-inside: avoid;
            margin-bottom: 24px !important;
            box-shadow: none !important;
          }
          main { padding: 0 !important; }
        }
      `}</style>

      <div className="no-print">
        <Link
          href="/protected/finance/memberships"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Membership Payments
        </Link>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium uppercase tracking-wider text-amber-600">
            CTGC FINANCE
          </p>
          <h1 className="mt-1 text-3xl font-bold">
            Payment History
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Membership payments and printable receipts.
          </p>
        </div>

        <button
          type="button"
          onClick={undefined}
          className="no-print hidden"
        />
        <div className="no-print">
          <p className="text-xs text-muted-foreground">
            To print receipts, use Ctrl + P.
          </p>
        </div>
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
            <p className="mt-1 font-semibold">{formatDate(member.expires_at)}</p>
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
          {payments.map((payment, index) => (
            <article
              key={payment.id}
              className="receipt-card rounded-xl border bg-white p-6 text-gray-900 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row">
                <div>
                  <p className="text-xs font-bold tracking-[0.2em] text-amber-700">
                    CTGC
                  </p>
                  <h3 className="mt-1 text-xl font-bold">
                    PAYMENT RECEIPT
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Club Tunisien du Génie Civil
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-gray-500">Receipt reference</p>
                  <p className="font-mono text-sm font-semibold">
                    {payment.reference_number || payment.id.toUpperCase()}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Receipt {payments.length - index} of {payments.length}
                  </p>
                </div>
              </div>

              <div className="grid gap-5 py-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Received from</p>
                  <p className="mt-1 font-semibold">{member.full_name}</p>
                  <p className="text-sm text-gray-600">
                    {member.membership_number}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Payment date</p>
                  <p className="mt-1 font-semibold">
                    {formatDate(payment.transaction_date)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Payment description</p>
                  <p className="mt-1 font-medium">
                    Annual CTGC membership fee
                  </p>
                  <p className="text-sm text-gray-600">
                    {payment.description || "Membership fee"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Payment method</p>
                  <p className="mt-1 font-medium capitalize">
                    {(payment.payment_method || "—").replaceAll("_", " ")}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Membership period</p>
                  <p className="mt-1 font-medium">
                    {formatDate(payment.period_start)} –{" "}
                    {formatDate(payment.period_end)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Transaction ID</p>
                  <p className="mt-1 break-all font-mono text-xs">
                    {payment.id}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-gray-200 pt-5">
                <div>
                  <p className="text-xs text-gray-500">Amount received</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900">
                    {formatAmount(Number(payment.amount), payment.currency)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
                    Payment recorded
                  </p>
                  <CalendarDays className="ml-auto mt-2 h-5 w-5 text-gray-400" />
                </div>
              </div>

              <div className="mt-5 border-t border-dashed border-gray-300 pt-4 text-center text-xs text-gray-500">
                CTGC — Club Tunisien du Génie Civil
                <br />
                Computer-generated payment record
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
