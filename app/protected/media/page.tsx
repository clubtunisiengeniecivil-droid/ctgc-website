import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MediaWorkspace } from "@/components/media/media-workspace";

export const instant = false;

export default async function ProtectedMediaPage() {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    redirect("/auth/login");
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");

  if (adminError || isAdmin !== true) {
    redirect("/member");
  }

  return <MediaWorkspace mode="admin" />;
}
