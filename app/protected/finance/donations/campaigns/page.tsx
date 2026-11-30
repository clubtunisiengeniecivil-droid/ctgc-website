
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveDonationCampaignAction } from "../actions";
import {
  ArrowLeft,
  Megaphone,
  Plus,
  Target,
} from "lucide-react";

export const instant = false;

type Campaign = {
  id: string;
  title_fr: string;
  title_en: string;
  title_ar: string;
  description_fr: string;
  description_en: string;
  description_ar: string;
  target_amount: number | string;
  currency: string;
  starts_at: string;
  ends_at: string;
  status: string;
  cover_image_url: string | null;
  collected_amount: number | string;
  donation_count: number;
  progress_percent: number;
};

function money(value: number | string) {
  return `${Number(value).toLocaleString("fr-TN", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} TND`;
}

const statusOptions = [
  { value: "draft", label: "Draft" },
  { value: "open", label: "Open" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "closed", label: "Closed" },
];

const statusStyles: Record<string, string> = {
  draft: "border-slate-300 bg-slate-100 text-slate-700",
  open: "border-green-200 bg-green-50 text-green-800",
  paused: "border-amber-200 bg-amber-50 text-amber-800",
  completed: "border-blue-200 bg-blue-50 text-blue-800",
  closed: "border-slate-300 bg-slate-100 text-slate-700",
};

export default async function DonationCampaignsAdminPage({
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

  const { data, error } = await supabase.rpc(
    "admin_list_donation_campaigns"
  );

  if (error) {
    return (
      <main className="p-6">
        <h1 className="text-2xl font-bold">Donation Campaigns</h1>
        <p className="mt-3 text-sm text-red-600">{error.message}</p>
      </main>
    );
  }

  const campaigns = (Array.isArray(data) ? data : []) as Campaign[];

  return (
    <main className="space-y-8 p-4 md:p-8">
      <div>
        <Link
          href="/protected/finance/donations"
          className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} />
          Donations
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Donation Campaigns
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Create fundraising initiatives, define targets and
              monitor confirmed contributions.
            </p>
          </div>

          <a
            href="#create-campaign"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Plus size={17} />
            New campaign
          </a>
        </div>
      </div>

      {params.success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {params.success === "created"
            ? "Campaign created successfully."
            : "Campaign updated successfully."}
        </div>
      )}

      {params.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {params.error === "missing_titles"
            ? "Please provide campaign titles in French, English and Arabic."
            : params.error === "invalid_target"
              ? "The fundraising target must be greater than zero."
              : params.error === "invalid_dates"
                ? "Please check the campaign start and end dates."
                : params.error === "invalid_status"
                  ? "The selected campaign status is invalid."
                  : params.error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-5">
          <Megaphone className="mb-3 text-muted-foreground" size={21} />
          <p className="text-sm text-muted-foreground">Total campaigns</p>
          <p className="mt-1 text-2xl font-bold">{campaigns.length}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <Target className="mb-3 text-green-600" size={21} />
          <p className="text-sm text-muted-foreground">Open campaigns</p>
          <p className="mt-1 text-2xl font-bold">
            {campaigns.filter((c) => c.status === "open").length}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <Megaphone className="mb-3 text-blue-600" size={21} />
          <p className="text-sm text-muted-foreground">
            Confirmed campaign contributions
          </p>
          <p className="mt-1 text-2xl font-bold">
            {money(
              campaigns.reduce(
                (sum, campaign) =>
                  sum + Number(campaign.collected_amount || 0),
                0
              )
            )}
          </p>
        </div>
      </section>

      <section className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold">Existing campaigns</h2>
          <p className="text-sm text-muted-foreground">
            Progress is calculated from confirmed TND donations assigned
            to each campaign.
          </p>
        </div>

        {campaigns.length === 0 ? (
          <div className="rounded-xl border p-8 text-center">
            <Megaphone
              className="mx-auto mb-3 text-muted-foreground"
              size={30}
            />
            <h3 className="font-semibold">No campaigns created</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first fundraising campaign below.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">
            {campaigns.map((campaign) => {
              const progress = Math.max(
                0,
                Math.min(100, Number(campaign.progress_percent || 0))
              );

              return (
                <article
                  key={campaign.id}
                  className="space-y-5 rounded-xl border bg-card p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold">
                        {campaign.title_en}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {campaign.title_fr}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        statusStyles[campaign.status] ?? ""
                      }`}
                    >
                      {campaign.status}
                    </span>
                  </div>

                  <div>
                    <div className="mb-2 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Confirmed contributions
                        </p>
                        <p className="text-xl font-bold">
                          {money(campaign.collected_amount)}
                        </p>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {money(campaign.target_amount)} target
                      </p>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                      <span>{progress.toFixed(1)}% reached</span>
                      <span>
                        {campaign.donation_count} confirmed donations
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-xs text-muted-foreground">
                        Start date
                      </p>
                      <p className="mt-1 font-medium">
                        {campaign.starts_at}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-xs text-muted-foreground">
                        Deadline
                      </p>
                      <p className="mt-1 font-medium">
                        {campaign.ends_at}
                      </p>
                    </div>
                  </div>

                  <details className="border-t pt-4">
                    <summary className="cursor-pointer text-sm font-semibold">
                      Edit campaign
                    </summary>

                    <form
                      action={saveDonationCampaignAction}
                      className="mt-4 grid gap-3"
                    >
                      <input
                        type="hidden"
                        name="campaign_id"
                        value={campaign.id}
                      />

                      <div className="grid gap-3 md:grid-cols-2">
                        <label className="space-y-1 text-sm">
                          <span className="font-medium">
                            Title — French
                          </span>
                          <input
                            name="title_fr"
                            required
                            defaultValue={campaign.title_fr}
                            className="w-full rounded-lg border bg-background px-3 py-2"
                          />
                        </label>

                        <label className="space-y-1 text-sm">
                          <span className="font-medium">
                            Title — English
                          </span>
                          <input
                            name="title_en"
                            required
                            defaultValue={campaign.title_en}
                            className="w-full rounded-lg border bg-background px-3 py-2"
                          />
                        </label>
                      </div>

                      <label className="space-y-1 text-sm">
                        <span className="font-medium">
                          Title — Arabic
                        </span>
                        <input
                          name="title_ar"
                          required
                          dir="rtl"
                          defaultValue={campaign.title_ar}
                          className="w-full rounded-lg border bg-background px-3 py-2"
                        />
                      </label>

                      <label className="space-y-1 text-sm">
                        <span className="font-medium">
                          Description — French
                        </span>
                        <textarea
                          name="description_fr"
                          rows={3}
                          defaultValue={campaign.description_fr}
                          className="w-full rounded-lg border bg-background px-3 py-2"
                        />
                      </label>

                      <label className="space-y-1 text-sm">
                        <span className="font-medium">
                          Description — English
                        </span>
                        <textarea
                          name="description_en"
                          rows={3}
                          defaultValue={campaign.description_en}
                          className="w-full rounded-lg border bg-background px-3 py-2"
                        />
                      </label>

                      <label className="space-y-1 text-sm">
                        <span className="font-medium">
                          Description — Arabic
                        </span>
                        <textarea
                          name="description_ar"
                          rows={3}
                          dir="rtl"
                          defaultValue={campaign.description_ar}
                          className="w-full rounded-lg border bg-background px-3 py-2"
                        />
                      </label>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="space-y-1 text-sm">
                          <span className="font-medium">
                            Target amount (TND)
                          </span>
                          <input
                            name="target_amount"
                            type="number"
                            min="0.001"
                            step="0.001"
                            required
                            defaultValue={campaign.target_amount}
                            className="w-full rounded-lg border bg-background px-3 py-2"
                          />
                        </label>

                        <label className="space-y-1 text-sm">
                          <span className="font-medium">Status</span>
                          <select
                            name="status"
                            defaultValue={campaign.status}
                            className="w-full rounded-lg border bg-background px-3 py-2"
                          >
                            {statusOptions.map((option) => (
                              <option
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="space-y-1 text-sm">
                          <span className="font-medium">Start date</span>
                          <input
                            name="starts_at"
                            type="date"
                            required
                            defaultValue={campaign.starts_at}
                            className="w-full rounded-lg border bg-background px-3 py-2"
                          />
                        </label>

                        <label className="space-y-1 text-sm">
                          <span className="font-medium">End date</span>
                          <input
                            name="ends_at"
                            type="date"
                            required
                            defaultValue={campaign.ends_at}
                            className="w-full rounded-lg border bg-background px-3 py-2"
                          />
                        </label>
                      </div>

                      <label className="space-y-1 text-sm">
                        <span className="font-medium">
                          Cover image URL (optional)
                        </span>
                        <input
                          name="cover_image_url"
                          type="url"
                          defaultValue={campaign.cover_image_url ?? ""}
                          placeholder="https://..."
                          className="w-full rounded-lg border bg-background px-3 py-2"
                        />
                      </label>

                      <button
                        type="submit"
                        className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
                      >
                        Save campaign changes
                      </button>
                    </form>
                  </details>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section
        id="create-campaign"
        className="scroll-mt-8 rounded-2xl border bg-card p-5 md:p-7"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-900">
            <Plus size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold">Create a campaign</h2>
            <p className="text-sm text-muted-foreground">
              Define the fundraising objective and publish it when ready.
            </p>
          </div>
        </div>

        <form
          action={saveDonationCampaignAction}
          className="grid gap-4"
        >
          <input type="hidden" name="campaign_id" value="" />

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="font-medium">Title — French</span>
              <input
                name="title_fr"
                required
                placeholder="Titre de la campagne"
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Title — English</span>
              <input
                name="title_en"
                required
                placeholder="Campaign title"
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </label>
          </div>

          <label className="space-y-1 text-sm">
            <span className="font-medium">Title — Arabic</span>
            <input
              name="title_ar"
              required
              dir="rtl"
              placeholder="عنوان الحملة"
              className="w-full rounded-lg border bg-background px-3 py-2"
            />
          </label>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="space-y-1 text-sm">
              <span className="font-medium">
                Description — French
              </span>
              <textarea
                name="description_fr"
                rows={4}
                placeholder="Présentez l'objectif de la campagne..."
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">
                Description — English
              </span>
              <textarea
                name="description_en"
                rows={4}
                placeholder="Describe the campaign objective..."
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">
                Description — Arabic
              </span>
              <textarea
                name="description_ar"
                rows={4}
                dir="rtl"
                placeholder="اشرح هدف الحملة..."
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-sm">
              <span className="font-medium">
                Target amount (TND)
              </span>
              <input
                name="target_amount"
                type="number"
                min="0.001"
                step="0.001"
                required
                placeholder="5000"
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Start date</span>
              <input
                name="starts_at"
                type="date"
                required
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">End date</span>
              <input
                name="ends_at"
                type="date"
                required
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Initial status</span>
              <select
                name="status"
                defaultValue="draft"
                className="w-full rounded-lg border bg-background px-3 py-2"
              >
                {statusOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="space-y-1 text-sm">
            <span className="font-medium">
              Cover image URL (optional)
            </span>
            <input
              name="cover_image_url"
              type="url"
              placeholder="https://..."
              className="w-full rounded-lg border bg-background px-3 py-2"
            />
          </label>

          <div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              <Plus size={17} />
              Create campaign
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
