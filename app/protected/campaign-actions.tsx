
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Pencil,
  Trash2,
  Loader2,
  Globe,
  Lock,
  X,
  Save,
} from "lucide-react";

type Campaign = {
  id: string;
  name_fr: string;
  name_en: string;
  description_fr?: string | null;
  description_en?: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
};

export default function CampaignActions({
  campaign,
}: {
  campaign: Campaign;
}) {
  const router = useRouter();

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function runAction(
    action: "publish" | "close" | "delete",
  ) {
    const confirmations = {
      publish: "Publish this campaign? Applicants will be able to see it when its dates allow.",
      close: "Close this campaign? Applicants will no longer be able to apply.",
      delete: "Permanently delete this campaign? This action cannot be undone.",
    };

    if (!window.confirm(confirmations[action])) return;

    setLoading(true);
    setMessage("");
    setError(false);

    const supabase = createClient();

    let result;
    let rpcError;

    if (action === "delete") {
      ({ data: result, error: rpcError } = await supabase.rpc(
        "delete_recruitment_campaign",
        { p_campaign_id: campaign.id },
      ));
    } else {
      ({ data: result, error: rpcError } = await supabase.rpc(
        "set_recruitment_campaign_status",
        {
          p_campaign_id: campaign.id,
          p_new_status: action === "publish" ? "open" : "closed",
        },
      ));
    }

    setLoading(false);

    if (rpcError || !result?.success) {
      setError(true);
      setMessage(rpcError?.message || result?.message || "Action failed.");
      return;
    }

    setMessage(result.message || "Action completed successfully.");
    router.refresh();
  }

  async function saveCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setError(false);

    const formData = new FormData(event.currentTarget);

    const supabase = createClient();

    const { data, error: rpcError } = await supabase.rpc(
      "update_recruitment_campaign",
      {
        p_campaign_id: campaign.id,
        p_name_fr: String(formData.get("name_fr")).trim(),
        p_name_en: String(formData.get("name_en")).trim(),
        p_description_fr: String(formData.get("description_fr") ?? ""),
        p_description_en: String(formData.get("description_en") ?? ""),
        p_start_date: String(formData.get("start_date") || "") || null,
        p_end_date: String(formData.get("end_date") || "") || null,
      },
    );

    setLoading(false);

    if (rpcError || !data?.success) {
      setError(true);
      setMessage(rpcError?.message || data?.message || "Update failed.");
      return;
    }

    setEditing(false);
    setMessage("Campaign updated successfully.");
    router.refresh();
  }

  return (
    <div className="mt-4 border-t pt-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={() => setEditing(!editing)}
          className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-50"
        >
          <Pencil size={14} />
          {editing ? "Cancel edit" : "Edit"}
        </button>

        {campaign.status === "draft" && (
          <button
            type="button"
            disabled={loading}
            onClick={() => runAction("publish")}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:opacity-50"
          >
            <Globe size={14} />
            Publish
          </button>
        )}

        {campaign.status === "closed" && (
          <button
            type="button"
            disabled={loading}
            onClick={() => runAction("publish")}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:opacity-50"
          >
            <Globe size={14} />
            Reopen
          </button>
        )}

        {campaign.status === "open" && (
          <button
            type="button"
            disabled={loading}
            onClick={() => runAction("close")}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-50"
          >
            <Lock size={14} />
            Close campaign
          </button>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => runAction("delete")}
          className="inline-flex items-center gap-2 rounded-lg border border-destructive/30 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/5 disabled:opacity-50"
        >
          <Trash2 size={14} />
          Delete
        </button>

        {loading && (
          <Loader2 size={17} className="animate-spin self-center" />
        )}
      </div>

      {editing && (
        <form
          onSubmit={saveCampaign}
          className="mt-4 space-y-4 rounded-lg bg-muted/30 p-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">Edit campaign</h4>
            <button
              type="button"
              onClick={() => setEditing(false)}
              aria-label="Close edit form"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium">French name *</label>
              <input
                name="name_fr"
                required
                maxLength={200}
                defaultValue={campaign.name_fr}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">English name *</label>
              <input
                name="name_en"
                required
                maxLength={200}
                defaultValue={campaign.name_en}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium">French description</label>
              <textarea
                name="description_fr"
                rows={3}
                defaultValue={campaign.description_fr ?? ""}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">English description</label>
              <textarea
                name="description_en"
                rows={3}
                defaultValue={campaign.description_en ?? ""}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium">Start date</label>
              <input
                type="date"
                name="start_date"
                defaultValue={campaign.start_date ?? ""}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">End date</label>
              <input
                type="date"
                name="end_date"
                defaultValue={campaign.end_date ?? ""}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Leave an existing date unchanged if you do not want to modify it.
            The current database function does not support clearing dates.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            <Save size={15} />
            Save changes
          </button>
        </form>
      )}

      {message && (
        <p
          role="status"
          className={`mt-3 rounded-lg border p-3 text-xs ${
            error
              ? "border-destructive/30 text-destructive"
              : "border-green-600/30 text-green-700"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
