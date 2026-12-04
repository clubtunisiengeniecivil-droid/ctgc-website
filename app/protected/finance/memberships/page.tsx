
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Wallet,
  CheckCircle2,
  AlertCircle,
  Users,
  CalendarDays,
  Receipt,
  History,
  RefreshCw,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { recordMembershipPaymentAction } from "./actions";

export const instant = false;

type MemberPayment = {
  member_id: string;
  membership_number: string;
  full_name: string;
  status: string;
  joined_at: string | null;
  expires_at: string | null;
  paid: boolean;
  paid_amount: number;
};

type Overview = {
  success: boolean;
  annual_fee: number;
  currency: string;
  members: MemberPayment[];
};

function money(value: number) {
  return (
    new Intl.NumberFormat("fr-TN", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(value) + " DT"
  );
}

function date(value: string | null) {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("fr-TN", {
    timeZone: "Africa/Tunis",
  });
}

function getTunisiaToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Tunis",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function addOneYearMinusOneDay(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);

  const targetYear = year + 1;
  const lastDay = new Date(Date.UTC(targetYear, month, 0)).getUTCDate();
  const targetDay = Math.min(day, lastDay);

  const endDate = new Date(
    Date.UTC(targetYear, month - 1, targetDay)
  );

  endDate.setUTCDate(endDate.getUTCDate() - 1);

  return [
    endDate.getUTCFullYear(),
    String(endDate.getUTCMonth() + 1).padStart(2, "0"),
    String(endDate.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

export default async function MembershipPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getClaims();

  if (!authData?.claims) {
    redirect("/login");
  }

  const { data, error } = await (supabase as unknown as {
    rpc: (name: string, args?: Record<string, unknown>) => Promise<{
      data: unknown;
      error: { message: string } | null;
    }>;
  }).rpc("admin_get_membership_payment_overview");

  const overview = data as Overview | null;
  const members = overview?.members ?? [];

  const paidCount = members.filter((member) => member.paid).length;
  const unpaidCount = members.length - paidCount;

  const totalCollected = members.reduce(
    (total, member) =>
      total + (member.paid ? Number(member.paid_amount) || 0 : 0),
    0
  );

  const today = getTunisiaToday();
  const defaultPeriodEnd = addOneYearMinusOneDay(today);

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/protected/finance"
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Finance
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium uppercase tracking-wider text-amber-600">
              CTGC FINANCE
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              Membership Payments
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Monitor membership fees, completed renewals and payment status.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:items-end">
            <div className="rounded-xl border bg-card px-5 py-3">
              <p className="text-xs text-muted-foreground">
                Annual membership fee
              </p>
              <p className="text-2xl font-bold">
                {money(overview?.annual_fee ?? 30)}
              </p>
            </div>

            <Link
              href="/protected/membership-renewals"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
            >
              <RefreshCw className="h-4 w-4" />
              Manage renewal requests
            </Link>
          </div>
        </div>
      </div>

      {params.success === "payment-recorded" && (
        <div className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-700">
          <CheckCircle2 className="h-5 w-5" />
          Membership payment recorded successfully.
        </div>
      )}

      {params.error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700">
          <AlertCircle className="h-5 w-5" />
          {params.error}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700">
          Could not load membership payment data: {error.message}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Total members</p>
            <Users className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-3 text-3xl font-bold">{members.length}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Paid this period</p>
            <CheckCircle2 className="h-5 w-5 text-green-600" />
          </div>
          <p className="mt-3 text-3xl font-bold">{paidCount}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Unpaid this period</p>
            <AlertCircle className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-3 text-3xl font-bold">{unpaidCount}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Recorded paid amount
            </p>
            <Wallet className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-3 text-2xl font-bold">{money(totalCollected)}</p>
        </div>
      </div>

      <section className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-amber-500/10 p-2">
              <RefreshCw className="h-5 w-5 text-amber-600" />
            </div>

            <div>
              <h2 className="font-semibold">
                Membership renewal workflow
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Review member renewal requests, approve eligible requests and
                record verified payments. Completed renewals create confirmed
                membership-fee income transactions and update membership dates.
              </p>
            </div>
          </div>

          <Link
            href="/protected/membership-renewals"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border bg-background px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-muted"
          >
            Open renewals
            <RefreshCw className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-lg bg-amber-500/10 p-2">
            <Wallet className="h-5 w-5 text-amber-600" />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Record a membership payment
            </h2>
            <p className="text-sm text-muted-foreground">
              Record a payment against a member and a specific membership period.
            </p>
          </div>
        </div>

        {members.length === 0 ? (
          <p className="rounded-lg border p-4 text-sm text-muted-foreground">
            No members are available yet.
          </p>
        ) : (
          <form action={recordMembershipPaymentAction} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <label htmlFor="member_id" className="text-sm font-medium">
                  Member *
                </label>

                <select
                  id="member_id"
                  name="member_id"
                  required
                  defaultValue=""
                  className="h-11 w-full rounded-lg border bg-background px-3 text-sm"
                >
                  <option value="" disabled>
                    Select a member
                  </option>

                  {members.map((member) => (
                    <option key={member.member_id} value={member.member_id}>
                      {member.full_name} — {member.membership_number}
                      {member.paid ? " (Paid)" : " (Unpaid)"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="amount" className="text-sm font-medium">
                  Amount (TND) *
                </label>

                <input
                  id="amount"
                  name="amount"
                  type="number"
                  min="30"
                  max="30"
                  step="0.001"
                  defaultValue="30"
                  required
                  className="h-11 w-full rounded-lg border bg-background px-3 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="payment_method" className="text-sm font-medium">
                  Payment method *
                </label>

                <select
                  id="payment_method"
                  name="payment_method"
                  required
                  defaultValue="cash"
                  className="h-11 w-full rounded-lg border bg-background px-3 text-sm"
                >
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="check">Check</option>
                  <option value="card">Card</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="period_start" className="text-sm font-medium">
                  Membership period start *
                </label>

                <input
                  id="period_start"
                  name="period_start"
                  type="date"
                  defaultValue={today}
                  required
                  className="h-11 w-full rounded-lg border bg-background px-3 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="period_end" className="text-sm font-medium">
                  Membership period end *
                </label>

                <input
                  id="period_end"
                  name="period_end"
                  type="date"
                  defaultValue={defaultPeriodEnd}
                  required
                  className="h-11 w-full rounded-lg border bg-background px-3 text-sm"
                />

                <p className="text-xs text-muted-foreground">
                  The membership period covers 12 months, including the start
                  and end dates.
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="transaction_date" className="text-sm font-medium">
                  Payment date *
                </label>

                <input
                  id="transaction_date"
                  name="transaction_date"
                  type="date"
                  defaultValue={today}
                  required
                  className="h-11 w-full rounded-lg border bg-background px-3 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="reference_number" className="text-sm font-medium">
                  Reference number
                </label>

                <input
                  id="reference_number"
                  name="reference_number"
                  placeholder="Optional receipt or transfer reference"
                  className="h-11 w-full rounded-lg border bg-background px-3 text-sm"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <label htmlFor="description" className="text-sm font-medium">
                  Description
                </label>

                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  placeholder="Optional payment details"
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-amber-600 px-5 text-sm font-semibold text-white hover:bg-amber-700"
            >
              <Receipt className="h-4 w-4" />
              Record payment
            </button>
          </form>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="border-b p-5">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Member payment status</h2>
          </div>

          <p className="mt-1 text-sm text-muted-foreground">
            Payment status for the current date, based on recorded membership periods.
          </p>
        </div>

        {members.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">
            No membership records found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Membership number</th>
                  <th className="px-5 py-3">Member status</th>
                  <th className="px-5 py-3">Expiry date</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3 text-right">Paid amount</th>
                  <th className="px-5 py-3 text-right">History</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {members.map((member) => (
                  <tr key={member.member_id}>
                    <td className="px-5 py-4 font-medium">
                      {member.full_name}
                    </td>

                    <td className="px-5 py-4">
                      {member.membership_number}
                    </td>

                    <td className="px-5 py-4 capitalize">
                      {member.status}
                    </td>

                    <td className="px-5 py-4">
                      {date(member.expires_at)}
                    </td>

                    <td className="px-5 py-4">
                      {member.paid ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Paid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700">
                          <AlertCircle className="h-3.5 w-3.5" />
                          Unpaid
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums">
                      {money(Number(member.paid_amount) || 0)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/protected/finance/memberships/history?member_id=${encodeURIComponent(member.member_id)}`}
                        className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors hover:bg-muted"
                      >
                        <History className="h-4 w-4" />
                        History
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
