

import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Bell, CheckCircle2 } from "lucide-react";
import { markNotificationRead } from "./actions";

export const instant = false;

export default async function NotificationsPage() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false });

  const items = notifications ?? [];
  const unread = items.filter((item) => !item.is_read).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your CTGC activity and updates.
          </p>
        </div>

        <div className="rounded-lg bg-muted px-3 py-2 text-sm">
          {unread} unread
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border p-12 text-center">
          <Bell className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="font-semibold">No notifications yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            New updates will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border">
          {items.map((notification) => (
            <div
              key={notification.id}
              className={`flex items-start gap-4 border-b p-4 last:border-0 ${
                notification.is_read ? "" : "bg-muted/40"
              }`}
            >
              <div className="mt-1 rounded-full bg-muted p-2">
                {notification.is_read ? (
                  <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <Bell className="h-5 w-5 text-primary" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="font-semibold">
                  {notification.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {notification.message}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {new Date(notification.created_at).toLocaleString()}
                </p>

                {notification.href && (
                  <Link
                    href={notification.href}
                    className="mt-2 inline-block text-sm font-medium text-primary hover:underline"
                  >
                    View details
                  </Link>
                )}
              </div>

              {!notification.is_read && (
                <form
                  action={async () => {
                    "use server";
                    await markNotificationRead(notification.id);
                  }}
                >
                  <button
                    type="submit"
                    className="whitespace-nowrap text-xs text-primary hover:underline"
                  >
                    Mark as read
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
