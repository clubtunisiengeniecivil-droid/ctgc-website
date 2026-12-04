
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { MemberPortal } from "@/components/member-portal";
import { MemberProfileEditor } from "@/components/member-profile-editor";

import MemberRenewalPanel from "@/components/member-renewal-panel";
export const instant = false;

type Member = {
  id: string;
  membership_number: string | null;
  status: string;
  joined_at: string | null;
  expires_at: string | null;
};

type Transaction = {
  id: string;
  transaction_type: string;
  direction: string;
  amount: number;
  currency: string;
  category: string | null;
  description: string | null;
  payment_method: string | null;
  reference_number: string | null;
  transaction_date: string;
  membership_period_start: string | null;
  membership_period_end: string | null;
};

type Registration = {
  id: string;
  event_id: string;
  registration_status: string;
  registered_at: string;
};

type Event = {
  id: string;
  title_fr: string;
  title_en: string | null;
  location_fr: string | null;
  location_en: string | null;
  start_date: string;
  end_date: string | null;
  status: string;
};

type ProjectAssignment = {
  id: string;
  project_id: string;
  project_role: string | null;
  assigned_at: string;
};

type Project = {
  id: string;
  title_fr: string;
  title_en: string | null;
  status: string;
  priority: string | null;
  start_date: string | null;
  deadline: string | null;
};

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  href: string | null;
  is_read: boolean;
  created_at: string;
};

export default async function MemberPage() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/auth/login?next=/member");
  }

  const [
    memberResponse,
    profileResponse,
    notificationResponse,
  ] = await Promise.all([
    supabase
      .from("members")
      .select("id, membership_number, status, joined_at, expires_at")
      .eq("user_id", user.id)
      .maybeSingle(),

    supabase
      .from("profiles")
      .select("full_name, phone, avatar_url")
      .eq("id", user.id)
      .maybeSingle(),

    supabase
      .from("notifications")
      .select("id, type, title, message, href, is_read, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const member = memberResponse.data as Member | null;
  const profile = profileResponse.data;
  const notifications = (notificationResponse.data ?? []) as Notification[];

  let transactions: Transaction[] = [];
  let registrations: Registration[] = [];
  let events: Event[] = [];
  let assignments: ProjectAssignment[] = [];
  let projects: Project[] = [];

  if (member) {
    const [
      transactionResponse,
      registrationResponse,
      assignmentResponse,
    ] = await Promise.all([
      supabase
        .from("financial_transactions")
        .select(
          "id, transaction_type, direction, amount, currency, category, description, payment_method, reference_number, transaction_date, membership_period_start, membership_period_end"
        )
        .eq("member_id", member.id)
        .order("transaction_date", { ascending: false })
        .limit(10),

      supabase
        .from("event_registrations")
        .select("id, event_id, registration_status, registered_at")
        .eq("user_id", user.id)
        .order("registered_at", { ascending: false })
        .limit(10),

      supabase
        .from("project_members")
        .select("id, project_id, project_role, assigned_at")
        .eq("member_id", member.id)
        .order("assigned_at", { ascending: false })
        .limit(10),
    ]);

    transactions = (transactionResponse.data ?? []) as Transaction[];
    registrations = (registrationResponse.data ?? []) as Registration[];
    assignments = (assignmentResponse.data ?? []) as ProjectAssignment[];

    const eventIds = [
      ...new Set(registrations.map((item) => item.event_id)),
    ];

    const projectIds = [
      ...new Set(assignments.map((item) => item.project_id)),
    ];

    const [eventResponse, projectResponse] = await Promise.all([
      eventIds.length
        ? supabase
            .from("events")
            .select(
              "id, title_fr, title_en, location_fr, location_en, start_date, end_date, status"
            )
            .in("id", eventIds)
        : Promise.resolve({ data: [] as Event[] }),

      projectIds.length
        ? supabase
            .from("projects")
            .select(
              "id, title_fr, title_en, status, priority, start_date, deadline"
            )
            .in("id", projectIds)
        : Promise.resolve({ data: [] as Project[] }),
    ]);

    events = (eventResponse.data ?? []) as Event[];
    projects = (projectResponse.data ?? []) as Project[];
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B68D38]">
              CTGC · Espace membre
            </p>

            <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10233F]">
              Mon espace
            </h1>

            <p className="mt-1 text-sm text-slate-600">
              Bienvenue
              {profile?.full_name ? `, ${profile.full_name}` : ""}. Retrouvez
              ici vos informations et votre activité CTGC.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/member/media"
              className="rounded-lg border border-[#B68D38] bg-white px-4 py-2 text-sm font-semibold text-[#10233F] hover:bg-amber-50"
            >
              Media Hub
            </Link>

            <Link
              href="/account"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Paramètres du compte
            </Link>

            <Link
              href="/"
              className="rounded-lg bg-[#10233F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1b3b63]"
            >
              Site CTGC
            </Link>
          </div>
        </div>

        {!member ? (
          <section className="rounded-2xl border border-amber-200 bg-white p-8 shadow-sm">
            <h2 className="text-xl font-bold text-[#10233F]">
              Aucune adhésion associée à ce compte
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Votre compte est bien connecté, mais aucun dossier membre n’est
              actuellement lié à celui-ci. Si votre candidature a été acceptée
              récemment, contactez le secrétariat CTGC pour vérifier le
              rattachement du compte.
            </p>

            <Link
              href="/membership"
              className="mt-5 inline-flex rounded-lg bg-[#10233F] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Découvrir l’adhésion
            </Link>
          </section>
        ) : (
          <>
            <MemberPortal
              member={member}
              fullName={
                profile?.full_name ??
                user.user_metadata?.full_name ??
                user.email ??
                "Membre CTGC"
              }
              email={user.email ?? ""}
              phone={profile?.phone ?? null}
              transactions={transactions}
              registrations={registrations}
              events={events}
              assignments={assignments}
              projects={projects}
              notifications={notifications}
            />

            <MemberRenewalPanel />

            <MemberProfileEditor
              fullName={
                profile?.full_name ??
                user.user_metadata?.full_name ??
                user.email ??
                "Membre CTGC"
              }
              phone={profile?.phone ?? null}
            />
          </>
        )}
      </div>
    </main>
  );
}
