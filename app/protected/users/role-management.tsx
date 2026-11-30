
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  ShieldCheck,
  History,
  UserRound,
  RefreshCw,
  Plus,
  X,
} from "lucide-react";

import {
  assignRoleAction,
  revokeRoleAction,
  searchUsersAction,
} from "./actions";

import type {
  RoleDirectory,
  RoleHistoryEntry,
} from "./types";

type Props = {
  initialDirectory: RoleDirectory;
  initialHistory: RoleHistoryEntry[];
};

function formatRole(role: string) {
  return role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function RoleManagement({
  initialDirectory,
  initialHistory,
}: Props) {
  const router = useRouter();

  const [directory, setDirectory] = useState(initialDirectory);
  const [history] = useState(initialHistory);
  const [search, setSearch] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const [isPending, startTransition] = useTransition();

  function showMessage(text: string, isError = false) {
    setMessage(text);
    setMessageError(isError);
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await searchUsersAction(search);

      if (!result.success || !result.directory) {
        showMessage(result.message, true);
        return;
      }

      setDirectory(result.directory);
      showMessage(`${result.directory.total_users} user(s) found.`);
    });
  }

  function handleAssign(userId: string) {
    const roleName = selectedRoles[userId];

    if (!roleName) {
      showMessage("Select a role first.", true);
      return;
    }

    startTransition(async () => {
      const result = await assignRoleAction(userId, roleName);
      showMessage(result.message, !result.success);

      if (result.success) {
        const refreshed = await searchUsersAction(search);
        if (refreshed.success && refreshed.directory) {
          setDirectory(refreshed.directory);
        }
        router.refresh();
      }
    });
  }

  function handleRevoke(userId: string, roleName: string) {
    const confirmed = window.confirm(
      `Are you sure you want to revoke the "${formatRole(roleName)}" role from this user?`
    );

    if (!confirmed) return;

    startTransition(async () => {
      const result = await revokeRoleAction(userId, roleName);
      showMessage(result.message, !result.success);

      if (result.success) {
        const refreshed = await searchUsersAction(search);
        if (refreshed.success && refreshed.directory) {
          setDirectory(refreshed.directory);
        }
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <ShieldCheck size={16} />
          Administration / Security
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          User & Role Management
        </h1>
        <p className="mt-2 text-muted-foreground">
          Manage CTGC accounts, permissions and role assignment history.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center gap-3 text-muted-foreground">
            <UserRound size={19} />
            <span className="text-sm">Registered profiles</span>
          </div>
          <p className="mt-3 text-3xl font-bold">{directory.total_users}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center gap-3 text-muted-foreground">
            <ShieldCheck size={19} />
            <span className="text-sm">Available roles</span>
          </div>
          <p className="mt-3 text-3xl font-bold">
            {directory.available_roles.length}
          </p>
        </div>
      </div>

      {message && (
        <div
          role="status"
          className={`rounded-lg border p-3 text-sm ${
            messageError
              ? "border-destructive/40 bg-destructive/5 text-destructive"
              : "border-green-600/30 bg-green-600/5 text-green-700 dark:text-green-400"
          }`}
        >
          {message}
        </div>
      )}

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div>
          <h2 className="text-lg font-semibold">User directory</h2>
          <p className="text-sm text-muted-foreground">
            Search by full name or account UUID.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users..."
              className="h-10 w-full rounded-lg border bg-background pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            <Search size={16} />
            Search
          </button>

          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setSearch("");
              startTransition(async () => {
                const result = await searchUsersAction("");
                if (result.success && result.directory) {
                  setDirectory(result.directory);
                  showMessage("User directory refreshed.");
                } else {
                  showMessage(result.message, true);
                }
              });
            }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm hover:bg-accent disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Reset
          </button>
        </form>

        <div className="space-y-4">
          {directory.users.length === 0 ? (
            <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              No users found.
            </p>
          ) : (
            directory.users.map((user) => (
              <div
                key={user.user_id}
                className="rounded-lg border p-4"
              >
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
                  <div className="min-w-0">
                    <h3 className="font-semibold">
                      {user.full_name || "Unnamed user"}
                    </h3>
                    <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                      {user.user_id}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {user.roles.length === 0 ? (
                      <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                        No assigned roles
                      </span>
                    ) : (
                      user.roles.map((role) => (
                        <span
                          key={String(role.role_id)}
                          className="inline-flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1 text-xs"
                        >
                          {formatRole(role.role_name)}
                          <button
                            type="button"
                            title={`Revoke ${role.role_name}`}
                            disabled={isPending}
                            onClick={() =>
                              handleRevoke(user.user_id, role.role_name)
                            }
                            className="text-muted-foreground hover:text-destructive disabled:opacity-50"
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t pt-3 sm:flex-row">
                  <select
                    value={selectedRoles[user.user_id] || ""}
                    onChange={(event) =>
                      setSelectedRoles((current) => ({
                        ...current,
                        [user.user_id]: event.target.value,
                      }))
                    }
                    className="h-10 flex-1 rounded-lg border bg-background px-3 text-sm"
                  >
                    <option value="">Select a role to assign</option>
                    {directory.available_roles.map((role) => (
                      <option
                        key={String(role.role_id)}
                        value={role.role_name}
                        disabled={user.roles.some(
                          (assigned) =>
                            assigned.role_name === role.role_name
                        )}
                      >
                        {formatRole(role.role_name)}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={isPending || !selectedRoles[user.user_id]}
                    onClick={() => handleAssign(user.user_id)}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
                  >
                    <Plus size={16} />
                    Assign role
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Showing {directory.users.length} of {directory.total_users} matching
          profile(s).
        </p>
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div className="flex items-center gap-2">
          <History size={19} />
          <div>
            <h2 className="text-lg font-semibold">Role-change history</h2>
            <p className="text-sm text-muted-foreground">
              Latest role assignments and revocations.
            </p>
          </div>
        </div>

        {history.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No role changes have been recorded.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="px-3 py-3 font-medium">User</th>
                  <th className="px-3 py-3 font-medium">Role</th>
                  <th className="px-3 py-3 font-medium">Action</th>
                  <th className="px-3 py-3 font-medium">Changed by</th>
                  <th className="px-3 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {history.map((entry) => (
                  <tr key={entry.id} className="border-b last:border-0">
                    <td className="px-3 py-3">
                      <div className="font-medium">
                        {entry.target_name || "Unknown user"}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {entry.target_user_id.slice(0, 8)}…
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {formatRole(entry.role_name)}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs ${
                          entry.action === "assigned"
                            ? "bg-green-600/10 text-green-700 dark:text-green-400"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {formatRole(entry.action)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {entry.changed_by_name || "System / unknown"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">
                      {formatDate(entry.changed_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Displaying up to the latest 100 recorded changes.
        </p>
      </section>
    </div>
  );
}
