
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  updateDonationAction,
  setDonationCampaignAction,
} from "./actions";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  HandCoins,
  ShieldCheck,
  Megaphone,
  BarChart3,
} from "lucide-react";

export const instant = false;

type Donation = {
  id: string;
  amount: number | string;
  currency: string;
  category: string;
  description: string | null;
  donor_name: string | null;
  is_anonymous: boolean;
  verification_status: string;
  donor_type: string;
  recognition_type: string;
  public_name: string | null;
  campaign_label: string | null;
  campaign_id?: string | null;
  transaction_date: string;
  payment_method: string | null;
  reference_number: string | null;
};

type Campaign = {
  id: string;
  title_fr: string;
  title_en: string;
  title_ar: string;
  target_amount: number | string;
  status: string;
  starts_at: string;
  ends_at: string;
  collected_amount: number | string;
  donation_count: number;
  progress_percent: number;
};

function money(value: number | string, currency: string) {
  return `${Number(value).toLocaleString("fr-TN", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} ${currency}`;
}

const statusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  rejected: "Rejected",
  refunded: "Refunded",
};

const campaignStatusLabels: Record<string, string> = {
  draft: "Draft",
  open: "Open",
  paused: "Paused",
  completed: "Completed",
  closed: "Closed",
};

export default async function DonationsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  if (authError || !authData?.claims) {
    redirect("/login");
  }

  const [
    { data: donationData, error: donationError },
    { data: campaignData },
  ] = await Promise.all([
    supabase.rpc("admin_list_donations", {
      p_limit: 100,
      p_offset: 0,
    }),
    supabase.rpc("admin_list_donation_campaigns"),
  ]);

  if (donationError) {
    return (
      <main className="p-6">
        <h1 className="text-xl font-bold">Donations</h1>
        <p className="mt-3 text-sm text-red-600">
          {donationError.message}
        </p>
      </main>
    );
  }

  const donations = (
    (donationData?.donations ?? []) as Donation[]
  ).sort(
    (a, b) =>
      new Date(b.transaction_date).getTime() -
      new Date(a.transaction_date).getTime()
  );

  const campaigns = (
    Array.isArray(campaignData) ? campaignData : []
  ) as Campaign[];

  const pendingCount = donations.filter(
    (donation) => donation.verification_status === "pending"
  ).length;

  const confirmedDonations = donations.filter(
    (donation) => donation.verification_status === "confirmed"
  );

  const confirmedTotal = confirmedDonations.reduce(
    (sum, donation) => sum + Number(donation.amount),
    0
  );

  return (
    <main className="space-y-7 p-4 md:p-8">
      <div>
        <Link
          href="/protected/finance"
          className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} />
          Finance
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Donations Management
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Verify contributions, manage recognition and assign
              donations to fundraising campaigns.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/protected/finance/donations/reports"
              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-muted"
            >
              <BarChart3 size={17} />
              Fundraising reports
            </Link>

            <Link
              href="/protected/finance/donations/campaigns"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              <Megaphone size={17} />
              Manage campaigns
            </Link>
          </div>
        </div>
      </div>

      {params.success === "updated" && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          Donation updated successfully.
        </div>
      )}

      {params.success === "campaign_linked" && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          Donation campaign assignment updated.
        </div>
      )}

      {params.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {params.error === "missing_id"
            ? "Donation ID is missing."
            : params.error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-5">
          <Clock3 className="mb-3 text-amber-600" size={21} />
          <p className="text-sm text-muted-foreground">
            Pending verification
          </p>
          <p className="mt-1 text-2xl font-bold">{pendingCount}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <CheckCircle2 className="mb-3 text-green-600" size={21} />
          <p className="text-sm text-muted-foreground">
            Confirmed donations
          </p>
          <p className="mt-1 text-2xl font-bold">
            {confirmedDonations.length}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <HandCoins className="mb-3 text-muted-foreground" size={21} />
          <p className="text-sm text-muted-foreground">
            Confirmed total
          </p>
          <p className="mt-1 text-2xl font-bold">
            {money(confirmedTotal, "TND")}
          </p>
        </div>
      </section>

      <div className="flex items-start gap-3 rounded-xl border p-4 text-sm">
        <ShieldCheck
          className="mt-0.5 shrink-0 text-green-600"
          size={20}
        />
        <p className="text-muted-foreground">
          Only confirmed donations with an explicit public recognition
          setting can appear in public donor rankings. Anonymous donors
          are never listed. Campaign progress also includes confirmed
          donations only.
        </p>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">
              Donation records
            </h2>
            <p className="text-sm text-muted-foreground">
              {donations.length} records loaded
            </p>
          </div>
        </div>

        {donations.length === 0 ? (
          <div className="rounded-xl border p-10 text-center">
            <HandCoins
              className="mx-auto mb-3 text-muted-foreground"
              size={30}
            />
            <h2 className="font-semibold">No donations yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Donations entered through Finance will appear here.
            </p>
          </div>
        ) : (
          donations.map((donation) => {
            const matchingCampaign = campaigns.find(
              (campaign) =>
                campaign.id === donation.campaign_id ||
                (
                  !donation.campaign_id &&
                  campaign.title_fr === donation.campaign_label
                )
            );

            return (
              <article
                key={donation.id}
                className="rounded-xl border bg-card p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">
                        {donation.is_anonymous
                          ? "Anonymous donor"
                          : donation.donor_name ||
                            "Donor name not recorded"}
                      </h2>

                      <span className="rounded-full border px-2 py-1 text-xs">
                        {statusLabels[donation.verification_status] ??
                          donation.verification_status}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {donation.category} · {donation.transaction_date}
                    </p>

                    <p className="mt-2 text-lg font-bold">
                      {money(donation.amount, donation.currency)}
                    </p>

                    {donation.description && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {donation.description}
                      </p>
                    )}

                    {donation.payment_method && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Payment: {donation.payment_method}
                      </p>
                    )}

                    {donation.reference_number && (
                      <p className="text-xs text-muted-foreground">
                        Reference: {donation.reference_number}
                      </p>
                    )}
                  </div>
                </div>

                <form
                  action={setDonationCampaignAction}
                  className="mt-5 grid gap-3 rounded-lg border border-dashed p-4 md:grid-cols-[1fr_auto]"
                >
                  <input
                    type="hidden"
                    name="transaction_id"
                    value={donation.id}
                  />

                  <label className="space-y-1 text-sm">
                    <span className="font-medium">
                      Fundraising campaign
                    </span>
                    <select
                      name="campaign_id"
                      defaultValue={matchingCampaign?.id ?? ""}
                      className="w-full rounded-lg border bg-background px-3 py-2"
                    >
                      <option value="">No campaign assigned</option>

                      {campaigns
                        .filter(
                          (campaign) =>
                            !["closed", "completed"].includes(
                              campaign.status
                            )
                        )
                        .map((campaign) => (
                          <option
                            key={campaign.id}
                            value={campaign.id}
                          >
                            {campaign.title_en} —{" "}
                            {campaignStatusLabels[campaign.status] ??
                              campaign.status}
                          </option>
                        ))}

                      {matchingCampaign &&
                        ["closed", "completed"].includes(
                          matchingCampaign.status
                        ) && (
                          <option value={matchingCampaign.id}>
                            {matchingCampaign.title_en} —{" "}
                            {campaignStatusLabels[matchingCampaign.status]}
                          </option>
                        )}
                    </select>
                  </label>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted md:w-auto"
                    >
                      Save campaign
                    </button>
                  </div>
                </form>

                <form
                  action={updateDonationAction}
                  className="mt-5 grid gap-3 border-t pt-5 md:grid-cols-2 xl:grid-cols-3"
                >
                  <input
                    type="hidden"
                    name="transaction_id"
                    value={donation.id}
                  />

                  <label className="space-y-1 text-sm">
                    <span className="font-medium">
                      Verification status
                    </span>
                    <select
                      name="verification_status"
                      defaultValue={donation.verification_status}
                      className="w-full rounded-lg border bg-background px-3 py-2"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="rejected">Rejected</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-sm">
                    <span className="font-medium">
                      Donor classification
                    </span>
                    <select
                      name="donor_type"
                      defaultValue={donation.donor_type || "individual"}
                      className="w-full rounded-lg border bg-background px-3 py-2"
                    >
                      <option value="individual">Individual</option>
                      <option value="corporate">
                        Company / Organization
                      </option>
                    </select>
                  </label>

                  <label className="space-y-1 text-sm">
                    <span className="font-medium">
                      Public recognition
                    </span>
                    <select
                      name="recognition_type"
                      defaultValue={
                        donation.recognition_type || "anonymous"
                      }
                      className="w-full rounded-lg border bg-background px-3 py-2"
                    >
                      <option value="anonymous">Anonymous</option>
                      <option value="name_only">Name only</option>
                      <option value="name_amount">Name and amount</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-sm">
                    <span className="font-medium">
                      Public display name
                    </span>
                    <input
                      name="public_name"
                      defaultValue={donation.public_name || ""}
                      placeholder="Name approved for public display"
                      className="w-full rounded-lg border bg-background px-3 py-2"
                    />
                  </label>

                  <label className="space-y-1 text-sm">
                    <span className="font-medium">
                      Campaign label
                    </span>
                    <input
                      name="campaign_label"
                      defaultValue={donation.campaign_label || ""}
                      placeholder="Optional reference label"
                      className="w-full rounded-lg border bg-background px-3 py-2"
                    />
                  </label>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                    >
                      Save donation settings
                    </button>
                  </div>
                </form>
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}
