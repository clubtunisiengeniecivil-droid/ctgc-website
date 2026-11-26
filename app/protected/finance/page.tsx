
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { createFinancialTransactionAction } from "./actions";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Receipt,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Plus,
} from "lucide-react";

export const instant = false;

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

type FinancialDashboard = {
  success: boolean;
  currency: string;
  total_income: number;
  total_expenses: number;
  balance: number;
  monthly_income: number;
  monthly_expenses: number;
  monthly_balance: number;
  transaction_count: number;
};

type TransactionList = {
  success: boolean;
  total: number;
  transactions: Transaction[];
};

type PageProps = {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

function money(value: number, currency = "TND") {
  return new Intl.NumberFormat("fr-TN", {
    style: "currency",
    currency,
    minimumFractionDigits: 3,
  }).format(value);
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("fr-TN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function transactionLabel(type: string) {
  const labels: Record<string, string> = {
    membership_fee: "Membership fee",
    donation: "Donation",
    expense: "Expense",
    other_income: "Other income",
  };

  return labels[type] ?? type.replaceAll("_", " ");
}

function FinancialCard({
  title,
  amount,
  description,
  icon: Icon,
}: {
  title: string;
  amount: number;
  description: string;
  icon: React.ElementType;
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
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

export default async function FinancePage({ searchParams }: PageProps) {
  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  if (authError || !authData?.claims) {
    redirect("/auth/login");
  }

  const params = await searchParams;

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

        <div className="rounded-lg border px-4 py-2 text-sm">
          Currency: <strong>TND</strong>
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

      {dashboardError || !dashboard?.success ? (
        <div className="rounded-xl border border-destructive/30 p-5">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-destructive" />
            <h2 className="font-semibold">
              Financial dashboard unavailable
            </h2>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {dashboardError?.message ??
              "Unable to retrieve financial statistics."}
          </p>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <FinancialCard
              title="Total income"
              amount={dashboard.total_income}
              description="All recorded income"
              icon={TrendingUp}
            />
            <FinancialCard
              title="Total expenses"
              amount={dashboard.total_expenses}
              description="All recorded expenses"
              icon={TrendingDown}
            />
            <FinancialCard
              title="Current balance"
              amount={dashboard.balance}
              description="Income minus expenses"
              icon={Wallet}
            />
            <FinancialCard
              title="Transactions"
              amount={dashboard.transaction_count}
              description="Total financial records"
              icon={Receipt}
            />
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            <FinancialCard
              title="Monthly income"
              amount={dashboard.monthly_income}
              description="Income recorded this month"
              icon={TrendingUp}
            />
            <FinancialCard
              title="Monthly expenses"
              amount={dashboard.monthly_expenses}
              description="Expenses recorded this month"
              icon={TrendingDown}
            />
            <FinancialCard
              title="Monthly balance"
              amount={dashboard.monthly_balance}
              description="Monthly income minus expenses"
              icon={Wallet}
            />
          </section>
        </>
      )}

      <section className="grid items-start gap-6 xl:grid-cols-[1fr_1.2fr]">
        <div className="rounded-xl border bg-card p-5">
          <div className="mb-5 flex items-center gap-2">
            <Plus size={19} className="text-primary" />
            <h2 className="text-lg font-semibold">Record transaction</h2>
          </div>

          <form action={createFinancialTransactionAction} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Transaction type
              </label>
              <select
                name="transaction_type"
                required
                defaultValue="membership_fee"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              >
                <option value="membership_fee">Membership fee</option>
                <option value="donation">Donation</option>
                <option value="other_income">Other income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Amount (TND)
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
              <label className="mb-1.5 block text-sm font-medium">
                Category
              </label>
              <select
                name="category"
                required
                defaultValue="Membership fees"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              >
                <optgroup label="Income">
                  <option>Membership fees</option>
                  <option>Individual donations</option>
                  <option>Corporate donations</option>
                  <option>Sponsorships</option>
                  <option>Other income</option>
                </optgroup>
                <optgroup label="Expenses">
                  <option>Events</option>
                  <option>Training</option>
                  <option>Equipment</option>
                  <option>Transport</option>
                  <option>Communication</option>
                  <option>Administration</option>
                  <option>Other expenses</option>
                </optgroup>
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                Select a category matching the transaction type.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Description
              </label>
              <input
                name="description"
                maxLength={1000}
                placeholder="Transaction details"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Payment method
              </label>
              <select
                name="payment_method"
                defaultValue=""
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              >
                <option value="">Not specified</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank transfer</option>
                <option value="check">Check</option>
                <option value="online">Online payment</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Reference number
              </label>
              <input
                name="reference_number"
                maxLength={100}
                placeholder="Optional receipt or payment reference"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Donor / payer name
              </label>
              <input
                name="donor_name"
                maxLength={200}
                placeholder="Optional"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Member ID
              </label>
              <input
                name="member_id"
                placeholder="Optional member UUID"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Leave blank if this transaction is not linked to a member.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Transaction date
              </label>
              <input
                name="transaction_date"
                type="date"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="is_anonymous" />
              Record donor as anonymous
            </label>

            <button
              type="submit"
              className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              Record transaction
            </button>
          </form>
        </div>

        <div className="rounded-xl border bg-card">
          <div className="flex items-center justify-between gap-3 border-b p-5">
            <div>
              <h2 className="text-lg font-semibold">Transaction history</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Latest recorded financial activity
              </p>
            </div>
            <Receipt size={20} className="text-muted-foreground" />
          </div>

          {transactionsError ? (
            <p className="p-5 text-sm text-destructive">
              Unable to load transactions: {transactionsError.message}
            </p>
          ) : transactions.length === 0 ? (
            <div className="p-8 text-center">
              <Receipt
                size={30}
                className="mx-auto text-muted-foreground"
              />
              <h3 className="mt-3 font-semibold">No transactions yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Your financial records will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {transaction.category}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {transactionLabel(transaction.transaction_type)}
                      {transaction.donor_name &&
                        !transaction.is_anonymous &&
                        ` · ${transaction.donor_name}`}
                    </p>
                    {transaction.description && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {transaction.description}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {dateLabel(transaction.transaction_date)}
                      {transaction.payment_method &&
                        ` · ${transaction.payment_method.replaceAll("_", " ")}`}
                    </p>
                  </div>

                  <p
                    className={`shrink-0 font-semibold tabular-nums ${
                      transaction.direction === "income"
                        ? "text-green-600"
                        : "text-destructive"
                    }`}
                  >
                    {transaction.direction === "income" ? "+" : "−"}
                    {money(transaction.amount, transaction.currency)}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="border-t p-4 text-xs text-muted-foreground">
            Showing up to 50 latest transactions.
            {transactionData?.total !== undefined &&
              ` ${transactionData.total} total records.`}
          </div>
        </div>
      </section>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Wallet size={14} />
        CTGC Financial Management · Secure database operations
      </div>
    </div>
  );
}
