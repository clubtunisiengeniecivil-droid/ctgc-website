
"use client";

import { useState } from "react";
import { Receipt, Wallet } from "lucide-react";

type Member = {
  member_id: string;
  membership_number: string;
  full_name: string;
  paid: boolean;
  expires_at: string | null;
};

type Props = {
  members: Member[];
  today: string;
  action: (formData: FormData) => void | Promise<void>;
};

function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function addOneYear(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  date.setUTCDate(1);
  date.setUTCFullYear(date.getUTCFullYear() + 1);

  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), month + 1, 0)
  ).getUTCDate();

  date.setUTCDate(Math.min(day, lastDay));

  return date.toISOString().slice(0, 10);
}

export default function MembershipPaymentForm({
  members,
  today,
  action,
}: Props) {
  const [memberId, setMemberId] = useState("");
  const [periodStart, setPeriodStart] = useState(today);
  const [periodEnd, setPeriodEnd] = useState(addOneYear(today));

  function handleMemberChange(id: string) {
    setMemberId(id);

    const member = members.find((item) => item.member_id === id);

    if (!member?.expires_at || member.expires_at < today) {
      setPeriodStart(today);
      setPeriodEnd(addOneYear(today));
      return;
    }

    const nextStart = addDays(member.expires_at, 1);

    setPeriodStart(nextStart);
    setPeriodEnd(addOneYear(nextStart));
  }

  function handleStartChange(value: string) {
    setPeriodStart(value);
    setPeriodEnd(value ? addOneYear(value) : "");
  }

  return (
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
            Record a full annual fee against a member.
          </p>
        </div>
      </div>

      {members.length === 0 ? (
        <p className="rounded-lg border p-4 text-sm text-muted-foreground">
          No members are available yet.
        </p>
      ) : (
        <form action={action} className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <label htmlFor="member_id" className="text-sm font-medium">
                Member *
              </label>
              <select
                id="member_id"
                name="member_id"
                required
                value={memberId}
                onChange={(event) => handleMemberChange(event.target.value)}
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
                Annual fee (TND) *
              </label>
              <input
                id="amount"
                name="amount"
                type="number"
                value="30"
                readOnly
                required
                className="h-11 w-full rounded-lg border bg-muted px-3 text-sm"
              />
              <p className="text-xs text-muted-foreground">
                Fixed annual membership fee.
              </p>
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
                value={periodStart}
                onChange={(event) => handleStartChange(event.target.value)}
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
                value={periodEnd}
                readOnly
                required
                className="h-11 w-full rounded-lg border bg-muted px-3 text-sm"
              />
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
            disabled={!memberId}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-amber-600 px-5 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Receipt className="h-4 w-4" />
            Record 30 DT payment
          </button>
        </form>
      )}
    </section>
  );
}
