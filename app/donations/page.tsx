
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { DonationCampaignList } from "./campaign-list";
import {
  Heart,
  HandHeart,
  Medal,
  Trophy,
  Users,
} from "lucide-react";

export const instant = false;

type Donor = {
  name: string;
  amount: number | null;
  donation_count: number;
  donor_type?: "individual" | "corporate";
};

type PublicCampaign = {
  id: string;
  title_fr: string;
  title_en: string;
  title_ar: string;
  description_fr: string;
  description_en: string;
  description_ar: string;
  target_amount: number;
  currency: string;
  starts_at: string;
  ends_at: string;
  cover_image_url: string | null;
  collected_amount: number;
  donation_count: number;
  progress_percent: number;
};

type DonationSummary = {
  currency: string;
  total_confirmed: number;
  confirmed_donation_count: number;
  individual_leaderboard: Donor[];
  corporate_leaderboard: Donor[];
  monthly_top_three: Donor[];
};

function money(value: number | null, currency: string) {
  if (value === null) return "Amount undisclosed";

  return `${Number(value).toLocaleString("fr-TN", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} ${currency}`;
}

function Leaderboard({
  title,
  subtitle,
  donors,
}: {
  title: string;
  subtitle: string;
  donors: Donor[];
}) {
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="border-b p-5">
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>

      {donors.length === 0 ? (
        <p className="p-6 text-sm text-muted-foreground">
          No publicly recognized contributions yet.
        </p>
      ) : (
        <ol className="divide-y">
          {donors.map((donor, index) => (
            <li
              key={`${donor.name}-${index}`}
              className="flex items-center justify-between gap-4 p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{donor.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {donor.donation_count} contribution
                    {donor.donation_count === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              <p className="shrink-0 text-right text-sm font-semibold">
                {money(donor.amount, "TND")}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default async function DonationsPage() {
  const supabase = await createClient();

  const [summaryResult, campaignsResult] = await Promise.all([
    supabase.rpc("public_get_donation_summary"),
    supabase.rpc("public_list_donation_campaigns"),
  ]);

  const { data, error } = summaryResult;
  const summary = data as DonationSummary | null;
  const campaigns = (campaignsResult.data ?? []) as PublicCampaign[];

  if (error || !summary) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-16">
        <h1 className="text-3xl font-bold">Support CTGC</h1>
        <p className="mt-3 text-muted-foreground">
          Donation information is temporarily unavailable. Please check again
          later.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <section className="relative overflow-hidden border-b bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm text-slate-200">
            <Heart size={16} />
            Support independent youth development
          </div>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Invest in people.
            <span className="block text-amber-300">
              Build a stronger future.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300 md:text-lg">
            Your contribution helps CTGC develop leadership, professional
            opportunities, community initiatives, engineering skills and
            innovation across Tunisia.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-3 font-semibold text-slate-950 hover:bg-amber-300"
            >
              <HandHeart size={18} />
              Support CTGC
            </Link>
            <a
              href="#transparency"
              className="rounded-lg border border-white/30 px-5 py-3 font-medium hover:bg-white/10"
            >
              View donation transparency
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-14 md:pt-20">
        <DonationCampaignList
          campaigns={campaigns}
          unavailable={Boolean(campaignsResult.error)}
        />
      </section>

      <section
        id="transparency"
        className="mx-auto max-w-6xl space-y-10 px-5 py-14 md:py-20"
      >
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-amber-700">
            <Trophy size={17} />
            Community impact
          </div>
          <h2 className="text-3xl font-bold">Our supporters</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            We recognize the people and organizations contributing to CTGC.
            Public figures below include confirmed donations only and respect
            each donor&apos;s recognition preference.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border bg-card p-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <HandHeart size={18} />
              Confirmed contributions
            </div>
            <p className="mt-3 text-3xl font-bold">
              {money(summary.total_confirmed, summary.currency)}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users size={18} />
              Confirmed donations
            </div>
            <p className="mt-3 text-3xl font-bold">
              {summary.confirmed_donation_count.toLocaleString("en-US")}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-5 flex items-center gap-3">
            <Medal className="text-amber-600" size={23} />
            <div>
              <h2 className="text-xl font-bold">Monthly top supporters</h2>
              <p className="text-sm text-muted-foreground">
                The three highest publicly recognized contributors this month.
              </p>
            </div>
          </div>

          {summary.monthly_top_three.length === 0 ? (
            <div className="rounded-xl border p-6 text-sm text-muted-foreground">
              Monthly recognition will appear when eligible contributions are
              confirmed and approved for public display.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {summary.monthly_top_three.map((donor, index) => (
                <div
                  key={`${donor.name}-${index}`}
                  className="rounded-2xl border bg-card p-6"
                >
                  <div className="mb-4 flex size-10 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-900">
                    {index + 1}
                  </div>
                  <p className="font-semibold">{donor.name}</p>
                  <p className="mt-2 text-xl font-bold">
                    {money(donor.amount, summary.currency)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {donor.donor_type === "corporate"
                      ? "Corporate supporter"
                      : "Individual supporter"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Leaderboard
            title="Individual supporters"
            subtitle="Publicly recognized individual contributors"
            donors={summary.individual_leaderboard}
          />

          <Leaderboard
            title="Corporate supporters"
            subtitle="Companies and organizations supporting CTGC"
            donors={summary.corporate_leaderboard}
          />
        </div>

        <section className="rounded-2xl border bg-muted/30 p-6 md:p-8">
          <h2 className="text-xl font-bold">How your contribution helps</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="font-semibold">Leadership and development</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Training, workshops, mentoring and leadership opportunities.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">Professional opportunities</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Career development, employability and professional networking.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">Community impact</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Social initiatives and activities that benefit local communities.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">Engineering and innovation</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Technical learning, innovation projects and cooperation.
              </p>
            </div>
          </div>
        </section>

        <p className="text-xs leading-5 text-muted-foreground">
          Public rankings display only confirmed donations for which public
          recognition has been configured. Anonymous contributions are not
          listed. Amounts are hidden when the donor has selected name-only
          recognition.
        </p>
      </section>
    </main>
  );
}
