
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Megaphone,
  Package,
  Images,
  FileText,
  Users,
  Wallet,
  HandCoins,
  ShieldCheck,
  ChevronRight,
  Target,
  Building2,
  FolderKanban,
  CalendarDays,
  Handshake,
  BarChart3,
  Activity,
  Briefcase,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type AccessScope = "admin" | "events" | "finance" | "department" | "projects" | "super_admin";

type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  scope: AccessScope;
  match?: (pathname: string) => boolean;
  hash?: string;
};

type AdminSidebarProps = {
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  isEventAdmin?: boolean;
  canManageFinance?: boolean;
  showDepartmentWorkspace?: boolean;
};

const navigationItems: NavigationItem[] = [
  {
    label: "Opportunities",
    href: "/protected/opportunities",
    icon: Briefcase,
    scope: "admin",
    match: (pathname) => pathname.startsWith("/protected/opportunities"),
  },
  {
    label: "Dashboard",
    href: "/protected",
    icon: LayoutDashboard,
    scope: "admin",
    match: (pathname) => pathname === "/protected",
  },
  {
    label: "Departments",
    href: "/protected/departments",
    icon: Building2,
    scope: "admin",
    match: (pathname) => pathname.startsWith("/protected/departments"),
  },
  {
    label: "My Department",
    href: "/protected/my-department",
    icon: Building2,
    scope: "department",
    match: (pathname) => pathname.startsWith("/protected/my-department"),
  },
  {
    label: "Projects & Tasks",
    href: "/protected/projects",
    icon: FolderKanban,
    scope: "projects",
    match: (pathname) => pathname.startsWith("/protected/projects"),
  },
  {
    label: "Strategic Roadmap",
    href: "/protected/strategy",
    icon: Target,
    scope: "admin",
    match: (pathname) => pathname.startsWith("/protected/strategy"),
  },
  {
    label: "Events Management",
    href: "/protected/events",
    icon: CalendarDays,
    scope: "events",
    match: (pathname) => pathname.startsWith("/protected/events"),
  },
  {
    label: "Campaigns",
    href: "/protected#campaigns",
    icon: Megaphone,
    scope: "admin",
    match: (pathname) => pathname === "/protected",
    hash: "#campaigns",
  },
  {
    label: "Community Drops",
    href: "/protected/community-drops",
    icon: Package,
    scope: "admin",
    match: (pathname) =>
      pathname.startsWith("/protected/community-drops"),
  },
  {
    label: "Media Hub",
    href: "/protected/media",
    icon: Images,
    scope: "admin",
    match: (pathname) => pathname.startsWith("/protected/media"),
  },
  {
    label: "Applications",
    href: "/protected/applications",
    icon: FileText,
    scope: "admin",
    match: (pathname) => pathname.startsWith("/protected/applications"),
  },
  {
    label: "Members",
    href: "/protected/members",
    icon: Users,
    scope: "admin",
    match: (pathname) => pathname.startsWith("/protected/members"),
  },
  {
    label: "Partnerships & Sponsors",
    href: "/protected/partnerships",
    icon: Handshake,
    scope: "admin",
    match: (pathname) =>
      pathname === "/protected/partnerships" ||
      (pathname.startsWith("/protected/partnerships/") &&
        !pathname.startsWith("/protected/partnerships/reports") &&
        !pathname.startsWith("/protected/partnerships/activity")),
  },
  {
    label: "Partnership Reports",
    href: "/protected/partnerships/reports",
    icon: BarChart3,
    scope: "admin",
    match: (pathname) =>
      pathname.startsWith("/protected/partnerships/reports"),
  },
  {
    label: "Partner Activity",
    href: "/protected/partnerships/activity",
    icon: Activity,
    scope: "admin",
    match: (pathname) =>
      pathname.startsWith("/protected/partnerships/activity"),
  },
  {
    label: "Membership Renewals",
    href: "/protected/membership-renewals",
    icon: Users,
    scope: "admin",
    match: (pathname) =>
      pathname.startsWith("/protected/membership-renewals"),
  },
  {
    label: "Finance",
    href: "/protected/finance",
    icon: Wallet,
    scope: "finance",
    match: (pathname) => pathname === "/protected/finance",
  },
  {
    label: "Donations",
    href: "/protected/finance/donations",
    icon: HandCoins,
    scope: "finance",
    match: (pathname) => pathname === "/protected/finance/donations",
  },
  {
    label: "Donation Campaigns",
    href: "/protected/finance/donations/campaigns",
    icon: Target,
    scope: "finance",
    match: (pathname) =>
      pathname.startsWith("/protected/finance/donations/campaigns"),
  },
  {
    label: "User & Roles",
    href: "/protected/users",
    icon: ShieldCheck,
    scope: "super_admin",
    match: (pathname) => pathname.startsWith("/protected/users"),
  },
];

export function AdminSidebar({
  isAdmin = false,
  isSuperAdmin = false,
  isEventAdmin = false,
  canManageFinance = false,
  showDepartmentWorkspace = false,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const [currentHash, setCurrentHash] = useState("");

  useEffect(() => {
    const updateHash = () => {
      setCurrentHash(window.location.hash);
    };

    updateHash();
    window.addEventListener("hashchange", updateHash);

    return () => {
      window.removeEventListener("hashchange", updateHash);
    };
  }, [pathname]);

    const visibleNavigationItems = navigationItems.filter((item) => {
    switch (item.scope) {
      case "super_admin":
        return isSuperAdmin;
      case "department":
        return showDepartmentWorkspace;
      case "projects":
        return isAdmin || showDepartmentWorkspace;
      case "events":
        return isAdmin || isEventAdmin;
      case "finance":
        return isAdmin || canManageFinance;
      case "admin":
      default:
        return isAdmin;
    }
  });

  const homeHref = isAdmin
    ? "/protected"
    : showDepartmentWorkspace
      ? "/protected/my-department"
      : isEventAdmin
        ? "/protected/events"
        : canManageFinance
          ? "/protected/finance"
          : "/member";

  return (
    <aside className="flex h-full w-full flex-col border-r bg-card">
      <div className="border-b px-5 py-6">
        <Link href={homeHref} className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-slate-950 text-lg font-bold text-amber-400">
            C
          </div>

          <div>
            <p className="font-bold tracking-wide">CTGC</p>
            <p className="text-xs text-muted-foreground">Administration</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        <p className="mb-3 px-3 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Main menu
        </p>

        {visibleNavigationItems.map((item) => {
          const Icon = item.icon;
          const pathMatches =
            item.match?.(pathname) ?? pathname.startsWith(item.href);

          const isActive = item.hash
            ? pathMatches && currentHash === item.hash
            : pathMatches &&
              (pathname !== "/protected" || currentHash !== "#campaigns");

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors ${
                isActive
                  ? "bg-primary font-semibold text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon size={18} />
                {item.label}
              </span>

              <ChevronRight
                size={15}
                className={`transition-opacity ${
                  isActive ? "opacity-100" : "opacity-0 group-hover:opacity-60"
                }`}
              />
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-4">
        <p className="text-center text-xs text-muted-foreground">
          CTGC Administration
        </p>
      </div>
    </aside>
  );
}

export default AdminSidebar;
