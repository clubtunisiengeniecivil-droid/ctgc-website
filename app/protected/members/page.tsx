import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  renewMemberAction,
  updateMemberStatusAction,
} from "./member-actions";

export const instant = false;

type Member = {
  id: string;
  user_id: string;
  membership_number: string | null;
  status: "pending" | "active" | "suspended" | "expired" | "rejected";
  joined_at: string | null;
  expires_at: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  email: string | null;
};

type SearchResponse = {
  success: boolean;
  total: number;
  limit: number;
  offset: number;
  members: Member[];
  message?: string;
};

type PageProps = {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
    success?: string;
    error?: string;
  }>;
};

const PAGE_SIZE = 15;

const statuses = [
  "active",
  "pending",
  "suspended",
  "expired",
  "rejected",
] as const;

type MemberStatus = (typeof statuses)[number];

const statusLabels: Record<MemberStatus, string> = {
  active: "Active",
  pending: "Pending",
  suspended: "Suspended",
  expired: "Expired",
  rejected: "Rejected",
};

const statusStyles: Record<MemberStatus, string> = {
  active: "bg-green-100 text-green-800",
  pending: "bg-yellow-100 text-yellow-800",
  suspended: "bg-red-100 text-red-800",
  expired: "bg-gray-100 text-gray-700",
  rejected: "bg-gray-100 text-gray-700",
};

function isMemberStatus(value: string): value is MemberStatus {
  return statuses.includes(value as MemberStatus);
}

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("fr-TN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function buildPageUrl(page: number, search: string, status: string) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  params.set("page", String(page));
  return `/protected/members?${params.toString()}`;
}

export default async function MembersPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const search = params.search?.trim().slice(0, 200) ?? "";
  const status =
    params.status && isMemberStatus(params.status) ? params.status : "";

  const parsedPage = Number(params.page ?? "1");
  const requestedPage =
    Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const offset = (requestedPage - 1) * PAGE_SIZE;

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    redirect("/auth/login");
  }

  const { data, error } = await supabase.rpc("admin_search_members", {
    p_search: search || null,
    p_status: status || null,
    p_limit: PAGE_SIZE,
    p_offset: offset,
  });

  const result = data as SearchResponse | null;
  const rpcFailed = !error && result?.success === false;
  const errorMessage =
    error?.message ||
    (rpcFailed
      ? result?.message || "The membership search could not be completed."
      : "");

  const members =
    !errorMessage && Array.isArray(result?.members) ? result.members : [];

  const parsedTotal = Number(result?.total ?? 0);
  const total =
    Number.isFinite(parsedTotal) && parsedTotal > 0
      ? Math.floor(parsedTotal)
      : 0;

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">CTGC Administration</p>
          <h1 className="text-3xl font-bold tracking-tight">
            Membership Management
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage member accounts, membership numbers and membership status.
          </p>
        </div>
        <Link
          href="/protected"
          className="text-sm font-medium text-primary hover:underline"
        >
          Back to Dashboard
        </Link>
      </div>

      {params.success && (
        <div className="rounded-lg border border-green-300 bg-green-50 p-4 text-sm text-green-800" role="status">
          {params.success}
        </div>
      )}
      {params.error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800" role="alert">
          {params.error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total Members</p>
          <p className="mt-2 text-3xl font-bold">{total}</p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Current Filter</p>
          <p className="mt-2 text-xl font-semibold">
            {status ? statusLabels[status] : "All statuses"}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Current Page</p>
          <p className="mt-2 text-3xl font-bold">
            {currentPage} / {totalPages}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Displayed Members</p>
          <p className="mt-2 text-3xl font-bold">{members.length}</p>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 text-lg font-semibold">Search and Filter</h2>
        <form
          action="/protected/members"
          method="GET"
          className="grid gap-4 md:grid-cols-[1fr_220px_auto_auto]"
        >
          <input
            type="search"
            name="search"
            defaultValue={search}
            maxLength={200}
            placeholder="Name, email, phone or membership number..."
            className="h-10 rounded-md border bg-background px-3 text-sm"
          />
          <select
            name="status"
            defaultValue={status}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="">All statuses</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {statusLabels[item]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-10 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Search
          </button>
          <Link
            href="/protected/members"
            className="flex h-10 items-center justify-center rounded-md border px-5 text-sm font-medium hover:bg-muted"
          >
            Clear
          </Link>
        </form>
      </div>

      {errorMessage ? (
        <div className="rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-800">
          <p className="font-semibold">Unable to load memberships</p>
          <p className="mt-2">{errorMessage}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b p-5">
            <div>
              <h2 className="font-semibold">Members Directory</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {total} membership record{total === 1 ? "" : "s"} found
              </p>
            </div>
          </div>

          {members.length === 0 ? (
            <div className="p-12 text-center">
              <h3 className="font-semibold">No members found</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Try changing your search or status filter.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 text-muted-foreground">
                    <tr>
                      <th className="px-5 py-4 font-medium">Member</th>
                      <th className="px-5 py-4 font-medium">Membership Number</th>
                      <th className="px-5 py-4 font-medium">Status</th>
                      <th className="px-5 py-4 font-medium">Joined</th>
                      <th className="px-5 py-4 font-medium">Expires</th>
                      <th className="min-w-[270px] px-5 py-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {members.map((member) => {
                      const memberStatus = isMemberStatus(member.status)
                        ? member.status
                        : null;

                      return (
                        <tr key={member.id} className="align-top hover:bg-muted/30">
                          <td className="px-5 py-4">
                            <p className="font-medium">
                              {member.full_name || "Unnamed member"}
                            </p>
                            <p className="mt-1 text-muted-foreground">
                              {member.email || "No email"}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {member.phone || "No phone"}
                            </p>
                          </td>
                          <td className="px-5 py-4 font-medium">
                            {member.membership_number || "Not assigned"}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                memberStatus
                                  ? statusStyles[memberStatus]
                                  : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {memberStatus
                                ? statusLabels[memberStatus]
                                : member.status || "Unknown"}
                            </span>
                          </td>
                          <td className="px-5 py-4">{formatDate(member.joined_at)}</td>
                          <td className="px-5 py-4">{formatDate(member.expires_at)}</td>
                          <td className="px-5 py-4">
                            <div className="space-y-3">
                              <Link
                                href={`/protected/members/${member.id}`}
                                className="inline-flex rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:opacity-90"
                              >
                               View Profile
                              </Link>
                                
                              {memberStatus === "active" && (
                                <form action={updateMemberStatusAction} className="space-y-2">
                                  <input type="hidden" name="member_id" value={member.id} />
                                  <input type="hidden" name="new_status" value="suspended" />
                                  <input
                                    name="note"
                                    maxLength={500}
                                    placeholder="Reason (optional)"
                                    className="h-9 w-full rounded-md border bg-background px-2 text-xs"
                                  />
                                  <button
                                    type="submit"
                                    className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                    formNoValidate
                                  >
                                    Suspend
                                  </button>
                                </form>
                              )}

                              {memberStatus === "suspended" && (
                                <form action={updateMemberStatusAction} className="space-y-2">
                                  <input type="hidden" name="member_id" value={member.id} />
                                  <input type="hidden" name="new_status" value="active" />
                                  <input
                                    name="note"
                                    maxLength={500}
                                    placeholder="Reactivation note (optional)"
                                    className="h-9 w-full rounded-md border bg-background px-2 text-xs"
                                  />
                                  <button
                                    type="submit"
                                    className="rounded-md bg-green-700 px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                                  >
                                    Reactivate (12 months)
                                  </button>
                                </form>
                              )}

                              {memberStatus === "pending" && (
                                <form action={updateMemberStatusAction} className="space-y-2">
                                  <input type="hidden" name="member_id" value={member.id} />
                                  <input type="hidden" name="new_status" value="rejected" />
                                  <input
                                    name="note"
                                    maxLength={500}
                                    placeholder="Rejection reason (optional)"
                                    className="h-9 w-full rounded-md border bg-background px-2 text-xs"
                                  />
                                  <button
                                    type="submit"
                                    className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                  >
                                    Reject membership
                                  </button>
                                </form>
                              )}

                              {(memberStatus === "active" || memberStatus === "expired") && (
                                <form action={renewMemberAction}>
                                  <input type="hidden" name="member_id" value={member.id} />
                                  <button
                                    type="submit"
                                    className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                                  >
                                    Renew for 12 months
                                  </button>
                                </form>
                              )}

                              {!["active", "pending", "suspended", "expired"].includes(memberStatus ?? "") && (
                                <span className="text-xs text-muted-foreground">No available actions</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-3 border-t p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  Showing {offset + 1}–{Math.min(offset + members.length, total)} of {total}
                </p>
                <div className="flex items-center gap-2">
                  {currentPage > 1 && (
                    <Link
                      href={buildPageUrl(currentPage - 1, search, status)}
                      className="rounded-md border px-4 py-2 text-sm hover:bg-muted"
                    >
                      Previous
                    </Link>
                  )}
                  <span className="px-2 text-sm">
                    Page {currentPage} of {totalPages}
                  </span>
                  {currentPage < totalPages && (
                    <Link
                      href={buildPageUrl(currentPage + 1, search, status)}
                      className="rounded-md border px-4 py-2 text-sm hover:bg-muted"
                    >
                      Next
                    </Link>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
