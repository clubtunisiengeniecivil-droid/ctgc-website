
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Wallet,
  TrendingUp,
  TrendingDown,
  Scale,
  Receipt,
  AlertCircle,
  CheckCircle2,
  History,
} from "lucide-react";
import { createFinancialTransactionAction } from "./actions";

export const instant = false;

type SearchParams = {
  success?: string;
  error?: string;
};

type FinancialDashboard = {
  total_income: number;
  total_expenses: number;
  balance: number;
  month_income: number;
  month_expenses: number;
  month_balance: number;
  transaction_count: number;
  currency: string;
};

type Transaction = {
  id: string;
  transaction_type: string;
  direction: string;
  amount: number;
  currency: string;
  category: string;
  description: string | null;
  payment_method: string | null;
  reference_number: string | null;
  donor_name: string | null;
  is_anonymous: boolean;
  transaction_date: string;
  created_at: string;
};

type TransactionList = {
  total: number;
  transactions: Transaction[];
};

const money = (value: number) =>
  new Intl.NumberFormat("en-TN", {
    style: "currency",
    currency: "TND",
    minimumFractionDigits: 3,
  }).format(value || 0);

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
  }).format(new Date(`${value}T00:00:00`));
}

function StatCard({
  title,
  amount,
  icon: Icon,
  description,
}: {
  title: string;
  amount: number;
  icon: React.ElementType;
  description?: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        <Icon size={20} className="text-muted-foreground" />
      </div>
      <p className="mt-3 text-2xl font-bold tabular-nums">
        {money(amount)}
      </p>
      {description && (
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

export default async function FinancePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  if (authError || !authData?.claims) {
    redirect("/auth/login");
  }

  const [
    { data: dashboardResult, error: dashboardError },
    { data: transactionsResult, error: transactionsError },
  ] = await Promise.all([
    supabase.rpc("admin_get_financial_dashboard"),
    supabase.rpc("admin_list_financial_transactions", {
      p_limit: 50,
      p_offset: 0,
    }),
  ]);

  const dashboard = dashboardResult as FinancialDashboard | null;
  const transactionData = transactionsResult as TransactionList | null;
  const transactions = transactionData?.transactions ?? [];

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/protected"
            className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
          >
            <ArrowLeft size={15} />
            Admin dashboard
          </Link>

          <div className="flex items-center gap-2">
            <Wallet size={21} className="text-primary" />
            <span className="text-sm font-medium text-muted-foreground">
              CTGC Administration
            </span>
          </div>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Financial Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage income, donations, membership fees and expenses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/protected/finance/audit"
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
          >
            <History size={16} />
            Audit History
          </Link>

          <div className="rounded-lg border px-4 py-2 text-sm">
            Currency: <strong>TND</strong>
          </div>
        </div>
      </section>

      {params.success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/5 p-4 text-sm text-green-700 dark:text-green-400">
          <CheckCircle2 size={18} />
          {params.success}
        </div>
      )}

      {params.error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          <AlertCircle size={18} />
          {params.error}
        </div>
      )}

      {dashboardError && (
        <div className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          Unable to load financial dashboard: {dashboardError.message}
        </div>
      )}

      {transactionsError && (
        <div className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          Unable to load transactions: {transactionsError.message}
        </div>
      )}

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Financial Overview</h2>
          <p className="text-sm text-muted-foreground">
            Overall financial position of CTGC.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Income"
            amount={Number(dashboard?.total_income ?? 0)}
            icon={TrendingUp}
            description="All recorded income"
          />
          <StatCard
            title="Total Expenses"
            amount={Number(dashboard?.total_expenses ?? 0)}
            icon={TrendingDown}
            description="All recorded expenses"
          />
          <StatCard
            title="Current Balance"
            amount={Number(dashboard?.balance ?? 0)}
            icon={Scale}
            description="Income minus expenses"
          />
          <div className="rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Transactions
              </p>
              <Receipt size={20} className="text-muted-foreground" />
            </div>
            <p className="mt-3 text-2xl font-bold">
              {dashboard?.transaction_count ?? 0}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Recorded financial operations
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">This Month</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Monthly Income"
            amount={Number(dashboard?.month_income ?? 0)}
            icon={TrendingUp}
          />
          <StatCard
            title="Monthly Expenses"
            amount={Number(dashboard?.month_expenses ?? 0)}
            icon={TrendingDown}
          />
          <StatCard
            title="Monthly Balance"
            amount={Number(dashboard?.month_balance ?? 0)}
            icon={Scale}
          />
        </div>
      </section>

      <section className="rounded-xl border">
        <div className="border-b p-5">
          <h2 className="text-lg font-semibold">Record a Transaction</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Record membership fees, donations, income or expenses.
          </p>
        </div>

        <form action={createFinancialTransactionAction} className="space-y-5 p-5">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Transaction type *
              </label>
              <select
                name="transaction_type"
                required
                defaultValue="membership_fee"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              >
                <option value="membership_fee">Membership fee</option>
                <option value="donation">Donation</option>
                <option value="expense">Expense</option>
                <option value="other_income">Other income</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Amount (TND) *
              </label>
              <input
                name="amount"
                type="number"
                min="0.001"
                step="0.001"
                required
                placeholder="30.000"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Category *
              </label>
              <select
                name="category"
                required
                defaultValue="Membership fees"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              >
                <optgroup label="Income categories">
                  <option value="Membership fees">Membership fees</option>
                  <option value="Individual donations">Individual donations</option>
                  <option value="Corporate donations">Corporate donations</option>
                  <option value="Sponsorships">Sponsorships</option>
                  <option value="Other income">Other income</option>
                </optgroup>
                <optgroup label="Expense categories">
                  <option value="Events">Events</option>
                  <option value="Training">Training</option>
                  <option value="Equipment">Equipment</option>
                  <option value="Transport">Transport</option>
                  <option value="Communication">Communication</option>
                  <option value="Administration">Administration</option>
                  <option value="Other expenses">Other expenses</option>
                </optgroup>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Transaction date *
              </label>
              <input
                name="transaction_date"
                type="date"
                required
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Payment method
              </label>
              <select
                name="payment_method"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
                defaultValue=""
              >
                <option value="">Not specified</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank transfer</option>
                <option value="bank_deposit">Bank deposit</option>
                <option value="cheque">Cheque</option>
                <option value="online">Online payment</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Reference number
              </label>
              <input
                name="reference_number"
                type="text"
                placeholder="Receipt or bank reference"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Donor name
              </label>
              <input
                name="donor_name"
                type="text"
                placeholder="Donor or organization"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Member UUID
              </label>
              <input
                name="member_id"
                type="text"
                placeholder="Optional member ID"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label className="mb-2 block text-sm font-medium">
                Description
              </label>
              <input
                name="description"
                type="text"
                placeholder="Transaction details"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              name="is_anonymous"
              type="checkbox"
              className="h-4 w-4 rounded border"
            />
            Record this donation anonymously
          </label>

          <div className="flex justify-end border-t pt-5">
            <button
              type="submit"
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Record Transaction
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border">
        <div className="flex flex-col justify-between gap-2 border-b p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold">Transaction History</h2>
            <p className="text-sm text-muted-foreground">
              Latest {transactions.length} recorded transactions
            </p>
          </div>
          <Link
            href="/protected/finance/audit"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <History size={16} />
            View Audit History
          </Link>
        </div>

        {transactions.length === 0 ? (
          <div className="p-10 text-center">
            <Receipt size={32} className="mx-auto mb-3 text-muted-foreground" />
            <p className="font-medium">No transactions recorded yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Recorded transactions will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatDate(transaction.transaction_date)}
                    </td>
                    <td className="px-4 py-3 capitalize">
                      {transaction.transaction_type.replaceAll("_", " ")}
                    </td>
                    <td className="px-4 py-3">{transaction.category}</td>
                    <td className="max-w-xs px-4 py-3 text-muted-foreground">
                      {transaction.description || "—"}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${
                        transaction.direction === "income"
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {transaction.direction === "expense" ? "−" : "+"}
                      {money(Number(transaction.amount))}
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
