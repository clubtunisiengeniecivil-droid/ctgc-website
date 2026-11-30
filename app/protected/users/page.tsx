
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

import RoleManagement from "./role-management";
import type {
  RoleDirectory,
  RoleHistoryEntry,
} from "./types";

export const instant = false;

export default async function UsersPage() {
  
    await connection();
    const supabase = await createClient();

  // Verify the authenticated session.
  const { data, error: authError } = await supabase.auth.getClaims();

  if (authError || !data?.claims) {
    redirect("/auth/login");
  }

  // Load users, available roles and role-change history.
  const [directoryResult, historyResult] = await Promise.all([
    supabase.rpc("admin_list_user_roles", {
      p_search: null,
    }),
    supabase.rpc("admin_list_user_role_history", {
      p_limit: 100,
    }),
  ]);

  // Both RPCs independently enforce super_admin authorization.
  if (directoryResult.error || historyResult.error) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-destructive/30 bg-card p-8">
        <h1 className="text-xl font-bold">Access denied</h1>

        <p className="mt-2 text-sm text-muted-foreground">
          This section is restricted to CTGC super administrators.
          Your account does not have the required permissions, or the
          role-management data could not be loaded.
        </p>
      </div>
    );
  }

  if (!directoryResult.data || !Array.isArray(historyResult.data)) {
    return (
      <div className="rounded-xl border bg-card p-8">
        <h1 className="text-xl font-bold">Unable to load role management</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The server returned an unexpected response. Please refresh the page.
        </p>
      </div>
    );
  }

  return (
    <RoleManagement
      initialDirectory={directoryResult.data as RoleDirectory}
      initialHistory={historyResult.data as RoleHistoryEntry[]}
    />
  );
}
