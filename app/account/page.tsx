import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AccountSettingsForm } from "@/components/account-settings-form";


export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) redirect("/auth/login?next=/account");

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-950">
          <ArrowLeft size={16} /> Back to CTGC
        </Link>

        <section className="rounded-2xl bg-[#102849] p-6 text-white sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
              <UserRound size={24} />
            </div>
            <div>
              <p className="text-sm text-blue-200">CTGC MEMBER AREA</p>
              <h1 className="text-2xl font-bold">Account settings</h1>
            </div>
          </div>
          <p className="mt-4 max-w-xl text-sm leading-6 text-blue-100">
            Manage your sign-in email and password. Changes to your email address require confirmation.
          </p>
        </section>

        <AccountSettingsForm
          email={user.email ?? ""}
          emailConfirmed={Boolean(user.email_confirmed_at)}
        />

        <Link href="/member" className="flex items-center justify-between rounded-xl border border-[#D6AD55]/50 bg-white p-4 text-sm font-semibold text-[#10233F] shadow-sm hover:border-[#B68D38] hover:bg-amber-50/30">
          <span>Open my CTGC member portal</span>
          <span aria-hidden="true">→</span>
        </Link>

        <div className="flex flex-wrap gap-4 text-sm">
          <Link href="/protected" className="font-medium text-[#102849] hover:underline">Administration portal</Link>
          <Link href="/" className="text-slate-600 hover:underline">Public website</Link>
        </div>
      </div>
    </main>
  );
}

export const instant = false;
