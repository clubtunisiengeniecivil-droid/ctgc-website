
import { connection } from "next/server";
import { AuthButton } from "@/components/auth-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import {
  LayoutDashboard,
  CalendarDays,
  UserRoundPlus,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

export default async function ProtectedLayout({
    children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/protected" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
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

          <nav className="flex gap-2 md:flex-col">
            <Link
              href="/protected"
              className="flex items-center gap-3 rounded-lg bg-accent px-3 py-2.5 text-sm font-medium"
            >
              <LayoutDashboard size={18} />
              Dashboard
            </Link>

            <Link
              href="/protected#campaigns"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <CalendarDays size={18} />
              Campaigns
            </Link>

            <Link
              href="/protected/applications"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <UserRoundPlus size={18} />
              Applications
            </Link>

            <Link
              href="/protected/members"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <Users size={18} />
              Members
            </Link>

            <Link
              href="/protected/finance"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <Wallet size={18} />
              Finance
            </Link>
          </nav>

          <div className="mt-8 hidden rounded-lg bg-muted p-4 md:block">
            <p className="text-sm font-semibold">CTGC Admin</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Manage your organization's recruitment, membership and finances.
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
