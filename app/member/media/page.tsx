import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MediaWorkspace } from "@/components/media/media-workspace";

export const instant = false;

export default async function MemberMediaPage() {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    redirect("/auth/login");
  }

  const userId = claimsData.claims.sub;
  if (typeof userId !== "string") {
    redirect("/auth/login");
  }

  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (memberError || !member) {
    redirect("/membership");
  }

  return <MediaWorkspace mode="member" />;
}
