
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Plus, Loader2 } from "lucide-react";

export default function CampaignForm() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setError(false);

    const form = event.currentTarget;
    const data = new FormData(form);

    const supabase = createClient();

    const { data: result, error: rpcError } = await supabase.rpc(
      "create_recruitment_campaign",
      {
        p_name_fr: String(data.get("name_fr")).trim(),
        p_name_en: String(data.get("name_en")).trim(),
        p_description_fr: String(data.get("description_fr") || "").trim() || null,
        p_description_en: String(data.get("description_en") || "").trim() || null,
        p_start_date: String(data.get("start_date") || "") || null,
        p_end_date: String(data.get("end_date") || "") || null,
      }
    );

    setLoading(false);

    if (rpcError) {
      setError(true);
      setMessage(rpcError.message);
      return;
    }

    if (!result?.success) {
      setError(true);
      setMessage(result?.message || "Campaign creation failed.");
      return;
    }

    form.reset();
    setMessage("Campaign created successfully as a draft.");
    router.refresh();
  }

  return (
    <div className="rounded-xl border bg-card">
      <div className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-semibold">Campaign management</h3>
          <p className="text-sm text-muted-foreground">
            Create and manage recruitment campaigns.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsOpen(!isOpen);
            setMessage("");
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Plus size={16} />
          {isOpen ? "Close form" : "Create campaign"}
        </button>
      </div>

      {isOpen && (
        <form onSubmit={handleSubmit} className="space-y-5 border-t p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="name_fr" className="text-sm font-medium">
                Campaign name (French) *
              </label>
              <input
                id="name_fr"
                name="name_fr"
                required
                maxLength={200}
                placeholder="Campagne de recrutement 2026"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="name_en" className="text-sm font-medium">
                Campaign name (English) *
              </label>
              <input
                id="name_en"
                name="name_en"
                required
                maxLength={200}
                placeholder="Recruitment Campaign 2026"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="description_fr" className="text-sm font-medium">
                Description (French)
              </label>
              <textarea
                id="description_fr"
                name="description_fr"
                rows={4}
                placeholder="Description de la campagne..."
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="description_en" className="text-sm font-medium">
                Description (English)
              </label>
              <textarea
                id="description_en"
                name="description_en"
                rows={4}
                placeholder="Campaign description..."
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="start_date" className="text-sm font-medium">
                Start date
              </label>
              <input
                id="start_date"
                name="start_date"
                type="date"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="end_date" className="text-sm font-medium">
                End date
              </label>
              <input
                id="end_date"
                name="end_date"
                type="date"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            New campaigns are saved as drafts. They will not be visible to
            applicants until you publish them.
          </p>

          {message && (
            <div
              role="status"
              className={`rounded-lg border p-3 text-sm ${
                error
                  ? "border-destructive/30 text-destructive"
                  : "border-green-600/30 text-green-700"
              }`}
            >
              {message}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? "Creating..." : "Create draft campaign"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
