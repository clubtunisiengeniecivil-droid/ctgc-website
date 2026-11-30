
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import EventsAdminClient from "./events-admin-client";

export const instant = false;

export default async function ProtectedEventsPage() {
  await connection();

  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    redirect("/auth/login");
  }

  const { data: isEventAdmin, error: adminError } =
    await supabase.rpc("is_event_admin");

  if (adminError || isEventAdmin !== true) {
    redirect("/member");
  }

  return <EventsAdminClient />;
}
