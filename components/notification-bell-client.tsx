
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck } from "lucide-react";
import {
  markNotificationRead,
  markAllNotificationsRead,
} from "@/app/protected/notifications/actions";

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  href: string | null;
  is_read: boolean;
  created_at: string;
};

export function NotificationBellClient({
  initialNotifications,
}: {
  initialNotifications: NotificationItem[];
}) {
  const [notifications, setNotifications] =
    useState(initialNotifications);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  function markRead(id: string) {
    startTransition(async () => {
      const result = await markNotificationRead(id);

      if (result.success) {
        setNotifications((current) =>
          current.map((notification) =>
            notification.id === id
              ? { ...notification, is_read: true }
              : notification
          )
        );
      }
    });
  }

  function markAllRead() {
    startTransition(async () => {
      const result = await markAllNotificationsRead();

      if (result.success) {
        setNotifications((current) =>
          current.map((notification) => ({
            ...notification,
            is_read: true,
          }))
        );
      }
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="relative rounded-lg p-2 hover:bg-muted"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-3 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border bg-background shadow-xl">
          <div className="flex items-center justify-between border-b p-4">
            <div>
              <h3 className="font-semibold">Notifications</h3>
              <p className="text-xs text-muted-foreground">
                {unreadCount} unread
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                disabled={pending}
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <CheckCheck className="h-4 w-4" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell className="mx-auto mb-2 h-7 w-7 text-muted-foreground" />
                <p className="text-sm font-medium">
                  No notifications yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  You&apos;re all caught up.
                </p>
              </div>
            ) : (
              notifications.slice(0, 5).map((notification) => (
                <div
                  key={notification.id}
                  className={`border-b p-3 last:border-0 ${
                    notification.is_read ? "" : "bg-muted/50"
                  }`}
                >
                  <div className="flex gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">
                        {notification.title}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {notification.message}
                      </p>
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        {new Date(notification.created_at).toLocaleString()}
                      </p>

                      {notification.href && (
                        <Link
                          href={notification.href}
                          onClick={() => setOpen(false)}
                          className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
                        >
                          View details
                        </Link>
                      )}
                    </div>

                    {!notification.is_read && (
                      <button
                        type="button"
                        onClick={() => markRead(notification.id)}
                        disabled={pending}
                        className="h-fit rounded-md p-1 text-muted-foreground hover:bg-background hover:text-primary"
                        title="Mark as read"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <Link
            href="/protected/notifications"
            onClick={() => setOpen(false)}
            className="block border-t p-3 text-center text-sm font-medium text-primary hover:bg-muted"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
