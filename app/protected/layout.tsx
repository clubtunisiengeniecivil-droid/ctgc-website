import { connection } from "next/server";
import { AuthButton } from "@/components/auth-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { AdminSidebar } from "@/components/admin-sidebar";
import { NotificationBell } from "@/components/notification-bell";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Suspense } from "react";

type DepartmentWorkspaceMenuData = {
  departments?: unknown[];
};

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  let showDepartmentWorkspace = false;

  if (claimsData?.claims) {
    const { data } = await supabase.rpc("get_my_department_workspace");
    const workspace = data as DepartmentWorkspaceMenuData | null;
    showDepartmentWorkspace = Boolean(
      workspace &&
        Array.isArray(workspace.departments) &&
        workspace.departments.length > 0,
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/protected" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground">
              C
            </div>

            <div>
              <div className="font-bold tracking-tight">CTGC</div>
              <div className="text-xs text-muted-foreground">
                Administration Portal
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            <Suspense fallback={null}>
              <NotificationBell />
            </Suspense>

            <ThemeSwitcher />

            <Suspense>
              <AuthButton />
            </Suspense>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        <aside className="w-full border-b p-4 md:min-h-[calc(100vh-65px)] md:w-64 md:border-b-0 md:border-r">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Administration
          </p>

          <AdminSidebar showDepartmentWorkspace={showDepartmentWorkspace} />

          <div className="mt-8 hidden rounded-lg bg-muted p-4 md:block">
            <p className="text-sm font-semibold">CTGC Admin</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Manage your organization&apos;s recruitment, membership and finances.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      <footer className="border-t px-4 py-5 text-center text-xs text-muted-foreground">
        Club Tunisien du Génie Civil · Administration Portal
      </footer>
    </div>
  );
}
