
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";

export const instant = false;

type AuditEntry = {
  id: string;
  transaction_id: string | null;
  action: "created" | "updated" | "deleted";
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  actor_name: string;
  created_at: string;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatData(data: Record<string, unknown> | null) {
  if (!data) return "No previous data";

  return Object.entries(data)
    .filter(([key]) =>
      !["id", "created_at", "updated_at", "recorded_by"].includes(key)
    )
    .map(([key, value]) => {
      const label = key.replaceAll("_", " ");
      return `${label}: ${value === null ? "—" : String(value)}`;
    })
    .join(" · ");
}

export default async function FinanceAuditPage() {
  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  if (authError || !authData?.claims) {
    redirect("/auth/login");
  }

  const { data, error } = await supabase.rpc(
    "admin_list_financial_audit_log",
    {
      p_limit: 50,
      p_offset: 0,
    }
  );

  const result = data as {
    total?: number;
    audit_logs?: AuditEntry[];
  } | null;

  const logs = result?.audit_logs ?? [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/protected/finance"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} />
          Back to Finance
        </Link>

        <div className="mt-4 flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-3 text-primary">
            <History size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Financial Audit History
            </h1>
            <p className="text-sm text-muted-foreground">
              Track financial transaction changes and administrators.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          Unable to load audit history: {error.message}
        </div>
      )}

      <div className="rounded-xl border">
        <div className="border-b p-4">
          <p className="font-semibold">Recorded activity</p>
          <p className="text-sm text-muted-foreground">
            {result?.total ?? 0} audit records
          </p>
        </div>

        {logs.length === 0 ? (
          <div className="p-10 text-center">
            <History className="mx-auto mb-3 text-muted-foreground" size={32} />
            <p className="font-medium">No financial activity yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              New transaction records and changes will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {logs.map((log) => (
              <div key={log.id} className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-muted px-2 py-1 text-xs font-semibold uppercase">
                      {log.action}
                    </span>
                    <span className="text-sm font-medium">
                      {log.actor_name}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(log.created_at)}
                  </span>
                </div>

                {log.transaction_id && (
                  <p className="break-all text-xs text-muted-foreground">
                    Transaction ID: {log.transaction_id}
                  </p>
                )}

                {log.old_data && (
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
                      Previous values
                    </p>
                    <p className="break-words text-sm">
                      {formatData(log.old_data)}
                    </p>
                  </div>
                )}

                {log.new_data && (
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
                      New values
                    </p>
                    <p className="break-words text-sm">
                      {formatData(log.new_data)}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
