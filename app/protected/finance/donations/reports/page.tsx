
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  BarChart3,
  Download,
  HandCoins,
  Target,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

export const instant = false;

type CampaignReport = {
  campaign_id: string;
  campaign_title: string;
  campaign_status: string;
  target_amount: number | string;
  collected_amount: number | string;
  remaining_amount: number | string;
  progress_percent: number | string;
  donation_count: number;
  pending_amount: number | string;
  pending_count: number;
  rejected_amount: number | string;
  refunded_amount: number | string;
  individual_amount: number | string;
  corporate_amount: number | string;
  unassigned_amount: number | string;
};

type CampaignOption = { id: string; title_en: string };

type Reconciliation = {
  metric: string;
  transaction_count: number;
  amount: number | string;
};

function money(value: number | string) {
  return `${Number(value).toLocaleString("fr-TN", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} TND`;
}

export default async function FundraisingReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    campaign?: string;
    start?: string;
    end?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  if (authError || !authData?.claims) redirect("/login");

  const start = params.start || null;
  const end = params.end || null;
  const campaignId = params.campaign || null;

  const [
    { data: campaignData, error: campaignError },
    { data: reconciliationData, error: reconciliationError },
    { data: campaignsData },
  ] = await Promise.all([
    supabase.rpc("admin_fundraising_campaign_report", {
      p_campaign_id: campaignId,
      p_start_date: start,
      p_end_date: end,
    }),
    supabase.rpc("admin_fundraising_reconciliation"),
    supabase.rpc("admin_list_donation_campaigns"),
  ]);

  const reports = (campaignData ?? []) as CampaignReport[];
  const reconciliation = (reconciliationData ?? []) as Reconciliation[];
  const campaigns = Array.isArray(campaignsData)
    ? (campaignsData as CampaignOption[])
    : [];

  const collected = reports.reduce(
    (sum, item) => sum + Number(item.collected_amount),
    0
  );

  const targets = reports.reduce(
    (sum, item) => sum + Number(item.target_amount),
    0
  );

  const pending = reports.reduce(
    (sum, item) => sum + Number(item.pending_amount),
    0
  );

  const donationsCount = reports.reduce(
    (sum, item) => sum + Number(item.donation_count),
    0
  );

  const unassigned = reconciliation.find(
    (item) => item.metric === "Confirmed donations without campaign"
  );

  const ledgerTotal = reconciliation.find(
    (item) => item.metric === "Confirmed donations in TND"
  );

  const assignedTotal = reconciliation.find(
    (item) =>
      item.metric === "Confirmed donations assigned to campaigns"
  );

  const reconciliationDifference =
    Number(ledgerTotal?.amount ?? 0) -
    Number(assignedTotal?.amount ?? 0) -
    Number(unassigned?.amount ?? 0);

  const query = new URLSearchParams();
  if (campaignId) query.set("campaign", campaignId);
  if (start) query.set("start", start);
  if (end) query.set("end", end);

  const exportUrl =
    "/protected/finance/donations/reports/export" +
    (query.size ? `?${query.toString()}` : "");

  return (
    <main className="space-y-7 p-4 md:p-8">
      <div>
        <Link
          href="/protected/finance/donations"
          className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} />
          Donations management
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Fundraising Operations
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Campaign performance, contribution reporting and Finance reconciliation.
            </p>
          </div>

          <a
            href={exportUrl}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Download size={17} />
            Export contributions CSV
          </a>
        </div>
      </div>

      {campaignError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Campaign report error: {campaignError.message}
        </div>
      )}

      {reconciliationError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Reconciliation error: {reconciliationError.message}
        </div>
      )}

      <form className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-4">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Campaign</span>
          <select
            name="campaign"
            defaultValue={campaignId ?? ""}
            className="w-full rounded-lg border bg-background px-3 py-2"
          >
            <option value="">All campaigns</option>
            {campaigns.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.title_en}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">From</span>
          <input
            type="date"
            name="start"
            defaultValue={start ?? ""}
            className="w-full rounded-lg border bg-background px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">To</span>
          <input
            type="date"
            name="end"
            defaultValue={end ?? ""}
            className="w-full rounded-lg border bg-background px-3 py-2"
          />
        </label>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Apply filters
          </button>
          <Link
            href="/protected/finance/donations/reports"
            className="rounded-lg border px-4 py-2 text-sm"
          >
            Reset
          </Link>
        </div>
      </form>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border bg-card p-5">
          <HandCoins className="mb-3 text-muted-foreground" size={21} />
          <p className="text-sm text-muted-foreground">
            Confirmed campaign donations
          </p>
          <p className="mt-1 text-xl font-bold">{money(collected)}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <Target className="mb-3 text-muted-foreground" size={21} />
          <p className="text-sm text-muted-foreground">
            Combined campaign targets
          </p>
          <p className="mt-1 text-xl font-bold">{money(targets)}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <BarChart3 className="mb-3 text-muted-foreground" size={21} />
          <p className="text-sm text-muted-foreground">
            Confirmed contributions
          </p>
          <p className="mt-1 text-xl font-bold">{donationsCount}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <AlertTriangle className="mb-3 text-amber-600" size={21} />
          <p className="text-sm text-muted-foreground">
            Pending contributions
          </p>
          <p className="mt-1 text-xl font-bold">{money(pending)}</p>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Campaign performance</h2>
          <p className="text-sm text-muted-foreground">
            Confirmed TND contributions are used to calculate progress.
          </p>
        </div>

        {reports.length === 0 ? (
          <div className="rounded-xl border p-8 text-center text-sm text-muted-foreground">
            No campaigns match the selected filters.
          </div>
        ) : (
          reports.map((campaign) => (
            <article
              key={campaign.campaign_id}
              className="space-y-4 rounded-xl border bg-card p-5"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h3 className="font-semibold">
                    {campaign.campaign_title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {campaign.campaign_status} · {campaign.donation_count} confirmed contributions
                  </p>
                </div>
                <p className="text-lg font-bold">
                  {money(campaign.collected_amount)}
                </p>
              </div>

              <div>
                <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                  <span>Fundraising progress</span>
                  <span>{Number(campaign.progress_percent).toFixed(2)}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, Number(campaign.progress_percent))
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-muted-foreground">Target</p>
                  <p className="font-semibold">
                    {money(campaign.target_amount)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Remaining</p>
                  <p className="font-semibold">
                    {money(campaign.remaining_amount)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Individual</p>
                  <p className="font-semibold">
                    {money(campaign.individual_amount)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Corporate</p>
                  <p className="font-semibold">
                    {money(campaign.corporate_amount)}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 border-t pt-3 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-muted-foreground">Pending</p>
                  <p className="font-medium">
                    {money(campaign.pending_amount)} ({campaign.pending_count})
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Rejected</p>
                  <p className="font-medium">
                    {money(campaign.rejected_amount)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Refunded</p>
                  <p className="font-medium">
                    {money(campaign.refunded_amount)}
                  </p>
                </div>
              </div>
            </article>
          ))
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Finance reconciliation</h2>
          <p className="text-sm text-muted-foreground">
            Compare confirmed donation ledger totals with campaign allocations.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="p-3">Metric</th>
                <th className="p-3">Transactions</th>
                <th className="p-3">Amount</th>
              </tr>
            </thead>
            <tbody>
              {reconciliation.map((item) => (
                <tr key={item.metric} className="border-t">
                  <td className="p-3 font-medium">{item.metric}</td>
                  <td className="p-3">{item.transaction_count}</td>
                  <td className="p-3">{money(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center gap-2 rounded-lg border p-3 text-sm">
          {Math.abs(reconciliationDifference) < 0.001 ? (
            <CheckCircle2 className="text-green-600" size={19} />
          ) : (
            <AlertTriangle className="text-amber-600" size={19} />
          )}
          <span>
            Ledger reconciliation difference:{" "}
            <strong>{money(reconciliationDifference)}</strong>
          </span>
        </div>
      </section>
    </main>
  );
}

