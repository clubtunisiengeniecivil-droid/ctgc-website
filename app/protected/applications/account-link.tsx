
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AccountLinkProps = {
  applicationId: string;
  isLinked: boolean;
};

export default function AccountLink({
  applicationId,
  isLinked,
}: AccountLinkProps) {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleLink() {
    const confirmed = window.confirm(
      "Link this application to the existing verified CTGC account matching the applicant&apos;s email?"
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "link_application_to_verified_account",
        {
          p_application_id: applicationId,
        }
      );

      if (rpcError) throw rpcError;

      if (!data?.success) {
        throw new Error(
          data?.message ?? "Unable to link the account."
        );
      }

      setMessage("CTGC account linked successfully.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border bg-card p-6">
      <h2 className="mb-3 text-lg font-semibold">
        CTGC Account
      </h2>

      {isLinked ? (
        <div className="rounded-lg bg-green-50 p-4 text-sm text-green-800">
          This application is linked to a CTGC account.
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            Link this application to an existing verified CTGC
            account matching the applicant&apos;s email address.
          </p>

          <button
            type="button"
            onClick={handleLink}
            disabled={loading}
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Linking account..." : "Link CTGC Account"}
          </button>
        </>
      )}

      {message && (
        <p className="mt-3 text-sm text-green-600">
          {message}
        </p>
      )}

      {error && (
        <p className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
