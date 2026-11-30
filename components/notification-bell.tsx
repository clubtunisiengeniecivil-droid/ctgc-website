
import { createClient } from "@/lib/supabase/server";
import { NotificationBellClient } from "./notification-bell-client";

export async function NotificationBell() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("notifications")
    .select("id, type, title, message, href, is_read, created_at")
    .order("created_at", { ascending: false })
    .limit(10);

  return <NotificationBellClient initialNotifications={data ?? []} />;
}
