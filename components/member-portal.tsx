"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Activity,
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  FolderKanban,
  IdCard,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";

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

type Props = {
  member: Member;
  fullName: string;
  email: string;
  phone: string | null;
  transactions: Transaction[];
  registrations: Registration[];
  events: Event[];
  assignments: ProjectAssignment[];
  projects: Project[];
  notifications: Notification[];
};

const copy = {
  fr: {
    greeting: "Bienvenue dans votre espace",
    subtitle: "Votre vie associative CTGC, réunie au même endroit.",
    memberCard: "Carte de membre",
    memberNumber: "Numéro d’adhérent",
    joined: "Membre depuis",
    expires: "Valable jusqu’au",
    status: "Statut",
    active: "Adhésion active",
    pending: "En attente",
    expired: "Expirée",
    suspended: "Suspendue",
    rejected: "Rejetée",
    profile: "Mon profil",
    contact: "Téléphone",
    email: "Adresse e-mail",
    unknown: "Non renseigné",
    account: "Gérer mon compte",
    eventsLink: "Voir les activités",
    mediaLink: "Media Hub",
    overview: "Vue d’ensemble",
    payments: "Paiements",
    income: "Total des entrées",
    expenses: "Total des sorties",
    transactions: "Transactions",
    paymentHistory: "Historique des paiements",
    noPayments: "Aucune transaction enregistrée pour le moment.",
    date: "Date",
    type: "Description",
    amount: "Montant",
    period: "Période couverte",
    membershipFee: "Cotisation",
    events: "Mes événements",
    upcoming: "À venir",
    noUpcoming: "Vous n’avez aucun événement à venir parmi vos inscriptions.",
    noEvents: "Vous n’êtes inscrit à aucun événement pour le moment.",
    registration: "Inscription",
    projects: "Mes projets",
    noProjects: "Aucun projet ne vous est actuellement attribué.",
    role: "Rôle",
    deadline: "Échéance",
    notifications: "Notifications récentes",
    noNotifications: "Vous êtes à jour. Aucune notification récente.",
    viewAll: "Tout afficher",
    open: "Ouvrir",
    opportunities: "Découvrir les activités",
    noMemberNumber: "En cours d’attribution",
    membership: "Adhésion",
    registered: "Inscrit",
    activity: "Activité",
    nextStep: "Votre prochaine étape",
    completeProfile: "Complétez vos informations personnelles et consultez les activités du club.",
    explore: "Explorer CTGC",
    incomeLabel: "Entrée",
    expenseLabel: "Sortie",
    valid: "Votre adhésion est en cours de validité.",
    notActive: "Votre adhésion n’est pas actuellement active.",
    daysRemaining: "jours restants",
    expiredOn: "Adhésion expirée",
    noExpiry: "Date non définie",
  },
  en: {
    greeting: "Welcome to your member space",
    subtitle: "Your CTGC membership activity, all in one place.",
    memberCard: "Membership card",
    memberNumber: "Membership number",
    joined: "Member since",
    expires: "Valid until",
    status: "Status",
    active: "Active membership",
    pending: "Pending",
    expired: "Expired",
    suspended: "Suspended",
    rejected: "Rejected",
    profile: "My profile",
    contact: "Phone",
    email: "Email address",
    unknown: "Not provided",
    account: "Manage account",
    eventsLink: "Explore events",
    mediaLink: "Media Hub",
    overview: "Overview",
    payments: "Payments",
    income: "Total income",
    expenses: "Total expenses",
    transactions: "Transactions",
    paymentHistory: "Payment history",
    noPayments: "No transactions have been recorded yet.",
    date: "Date",
    type: "Description",
    amount: "Amount",
    period: "Covered period",
    membershipFee: "Membership fee",
    events: "My events",
    upcoming: "Upcoming",
    noUpcoming: "You have no upcoming events among your registrations.",
    noEvents: "You are not registered for any events yet.",
    registration: "Registration",
    projects: "My projects",
    noProjects: "No projects are currently assigned to you.",
    role: "Role",
    deadline: "Deadline",
    notifications: "Recent notifications",
    noNotifications: "You are all caught up. No recent notifications.",
    viewAll: "View all",
    open: "Open",
    opportunities: "Discover activities",
    noMemberNumber: "Being assigned",
    membership: "Membership",
    registered: "Registered",
    activity: "Activity",
    nextStep: "Your next step",
    completeProfile: "Complete your personal information and explore club activities.",
    explore: "Explore CTGC",
    incomeLabel: "Income",
    expenseLabel: "Expense",
    valid: "Your membership is currently valid.",
    notActive: "Your membership is not currently active.",
    daysRemaining: "days remaining",
    expiredOn: "Membership expired",
    noExpiry: "No expiry date set",
  },
  ar: {
    greeting: "مرحباً بك في فضائك كعضو",
    subtitle: "جميع أنشطتك وبيانات عضويتك في CTGC في مكان واحد.",
    memberCard: "بطاقة العضوية",
    memberNumber: "رقم العضوية",
    joined: "تاريخ الانضمام",
    expires: "صالحة إلى",
    status: "الحالة",
    active: "عضوية نشطة",
    pending: "قيد الانتظار",
    expired: "منتهية",
    suspended: "معلقة",
    rejected: "مرفوضة",
    profile: "ملفي الشخصي",
    contact: "الهاتف",
    email: "البريد الإلكتروني",
    unknown: "غير متوفر",
    account: "إدارة الحساب",
    eventsLink: "استكشاف الأنشطة",
    mediaLink: "مركز الوسائط",
    overview: "نظرة عامة",
    payments: "المدفوعات",
    income: "إجمالي المداخيل",
    expenses: "إجمالي المصاريف",
    transactions: "المعاملات",
    paymentHistory: "سجل المدفوعات",
    noPayments: "لا توجد معاملات مسجلة حالياً.",
    date: "التاريخ",
    type: "الوصف",
    amount: "المبلغ",
    period: "الفترة المشمولة",
    membershipFee: "معلوم العضوية",
    events: "فعالياتي",
    upcoming: "القادمة",
    noUpcoming: "لا توجد فعاليات قادمة ضمن تسجيلاتك.",
    noEvents: "لم تسجل في أي فعالية بعد.",
    registration: "التسجيل",
    projects: "مشاريعي",
    noProjects: "لا توجد مشاريع مسندة إليك حالياً.",
    role: "الدور",
    deadline: "الموعد النهائي",
    notifications: "آخر الإشعارات",
    noNotifications: "لا توجد إشعارات جديدة.",
    viewAll: "عرض الكل",
    open: "فتح",
    opportunities: "اكتشف الأنشطة",
    noMemberNumber: "قيد التخصيص",
    membership: "العضوية",
    registered: "مسجل",
    activity: "النشاط",
    nextStep: "خطوتك القادمة",
    completeProfile: "أكمل بياناتك الشخصية واكتشف أنشطة النادي.",
    explore: "اكتشف CTGC",
    incomeLabel: "مداخيل",
    expenseLabel: "مصاريف",
    valid: "عضويتك سارية المفعول.",
    notActive: "عضويتك غير نشطة حالياً.",
    daysRemaining: "أيام متبقية",
    expiredOn: "انتهت صلاحية العضوية",
    noExpiry: "لم يتم تحديد تاريخ الانتهاء",
  },
};

function dateLabel(value: string | null, locale: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(locale, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(date);
}

function amountLabel(value: number, currency: string, locale: string) {
  return `${new Intl.NumberFormat(locale, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(Number(value) || 0)} ${currency}`;
}

function statusText(status: string, t: (typeof copy)["fr"]) {
  const labels: Record<string, string> = {
    active: t.active,
    pending: t.pending,
    expired: t.expired,
    suspended: t.suspended,
    rejected: t.rejected,
  };
  return labels[status.toLowerCase()] ?? status;
}

export function MemberPortal(props: Props) {
  const { language } = useLanguage();
  const locale =
    language === "ar" ? "ar-TN" : language === "en" ? "en-GB" : "fr-TN";
  const t = copy[language];
  const isRtl = language === "ar";

  const eventById = useMemo(
    () => new Map(props.events.map((event) => [event.id, event])),
    [props.events],
  );

  const projectById = useMemo(
    () => new Map(props.projects.map((project) => [project.id, project])),
    [props.projects],
  );

  const paymentSummary = useMemo(() => {
    return props.transactions.reduce(
      (totals, transaction) => {
        const amount = Number(transaction.amount) || 0;
        if (transaction.direction === "income") totals.income += amount;
        if (transaction.direction === "expense") totals.expenses += amount;
        return totals;
      },
      { income: 0, expenses: 0 },
    );
  }, [props.transactions]);

  const upcomingEvents = useMemo(() => {
    const now = new Date().getTime();
    return props.registrations
      .map((registration) => ({
        registration,
        event: eventById.get(registration.event_id),
      }))
      .filter(({ event }) => {
        if (!event) return false;
        const date = new Date(event.start_date).getTime();
        return !Number.isNaN(date) && date >= now;
      })
      .sort(
        (a, b) =>
          new Date(a.event!.start_date).getTime() -
          new Date(b.event!.start_date).getTime(),
      );
  }, [props.registrations, eventById]);

  const unreadCount = props.notifications.filter(
    (notification) => !notification.is_read,
  ).length;

  const active = props.member.status === "active";
  const expiryDate = props.member.expires_at
    ? new Date(props.member.expires_at)
    : null;
  const daysRemaining =
    expiryDate && !Number.isNaN(expiryDate.getTime())
      ? Math.ceil(
          (expiryDate.getTime() - new Date().setHours(0, 0, 0, 0)) /
            (1000 * 60 * 60 * 24),
        )
      : null;

  const statusLabel = statusText(props.member.status, t);

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="space-y-7">
      {/* Welcome header */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-amber-100/60 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-[#987027]">
              <Sparkles className="h-3.5 w-3.5" />
              CTGC · Espace membre
            </div>
            <h2 className="text-2xl font-black tracking-tight text-[#10233F] sm:text-3xl">
              {t.greeting}, {props.fullName.split(" ")[0]}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
              {t.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 rounded-xl bg-[#10233F] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1b3b63]"
            >
              {t.eventsLink}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/account"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {t.account}
            </Link>
          </div>
        </div>
      </section>

      {/* Membership card and profile */}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-[#10233F] via-[#17375D] to-[#0C1B31] p-6 text-white shadow-lg sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border-[32px] border-white/[0.04]" />
          <div className="pointer-events-none absolute -bottom-24 -left-12 h-56 w-56 rounded-full bg-[#C49A42]/10 blur-2xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#D6AD55]">
                Club Tunisien du Génie Civil
              </p>
              <h2 className="mt-3 text-2xl font-black">{t.memberCard}</h2>
              <p className="mt-1 text-sm text-blue-100">{props.fullName}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/10 p-3">
              <IdCard className="h-7 w-7 text-[#D6AD55]" />
            </div>
          </div>

          <div className="relative mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-blue-200">{t.memberNumber}</p>
              <p className="mt-1 break-all text-lg font-bold tracking-wider">
                {props.member.membership_number ?? t.noMemberNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-blue-200">{t.status}</p>
              <span
                className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  active
                    ? "bg-emerald-300 text-emerald-950"
                    : "bg-white/15 text-white"
                }`}
              >
                {active ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
                {statusLabel}
              </span>
            </div>
            <div>
              <p className="text-xs text-blue-200">{t.joined}</p>
              <p className="mt-1 font-semibold">
                {dateLabel(props.member.joined_at, locale)}
              </p>
            </div>
            <div>
              <p className="text-xs text-blue-200">{t.expires}</p>
              <p className="mt-1 font-semibold">
                {dateLabel(props.member.expires_at, locale)}
              </p>
            </div>
          </div>

          <div className="relative mt-7 flex items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs text-blue-100">
            <span>CTGC · Tunisie</span>
            <span className="font-semibold tracking-wider">
              {props.member.membership_number ?? "CTGC MEMBER"}
            </span>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-amber-50 p-2">
                <Activity className="h-5 w-5 text-[#B68D38]" />
              </div>
              <h2 className="font-bold text-[#10233F]">{t.profile}</h2>
            </div>
            <Link
              href="/account"
              className="text-xs font-semibold text-[#9A742C] hover:underline"
            >
              {t.account}
            </Link>
          </div>

          <div className="mt-6 space-y-5">
            <div className="flex min-w-0 items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <p className="text-xs text-slate-500">{t.email}</p>
                <p className="mt-1 break-all text-sm font-medium text-slate-800">
                  {props.email || t.unknown}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">{t.contact}</p>
                <p className="mt-1 text-sm font-medium text-slate-800">
                  {props.phone || t.unknown}
                </p>
              </div>
            </div>
          </div>

          <div
            className={`mt-6 rounded-xl p-4 text-sm leading-6 ${
              active
                ? "bg-emerald-50 text-emerald-800"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            <div className="flex items-start gap-2">
              {active ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <p>{active ? t.valid : t.notActive}</p>
            </div>
            {active && daysRemaining !== null && daysRemaining >= 0 && (
              <p className="mt-2 text-xs font-semibold">
                {daysRemaining} {t.daysRemaining}
              </p>
            )}
            {active && daysRemaining !== null && daysRemaining < 0 && (
              <p className="mt-2 text-xs font-semibold">{t.expiredOn}</p>
            )}
          </div>
        </section>
      </div>

      {/* At-a-glance metrics */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5 text-[#B68D38]" />
          <h2 className="text-lg font-bold text-[#10233F]">{t.overview}</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">{t.membership}</span>
              <IdCard className="h-5 w-5 text-[#B68D38]" />
            </div>
            <p className="mt-3 text-lg font-black text-[#10233F]">
              {statusLabel}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {props.member.membership_number ?? t.noMemberNumber}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">{t.events}</span>
              <CalendarDays className="h-5 w-5 text-[#B68D38]" />
            </div>
            <p className="mt-3 text-3xl font-black text-[#10233F]">
              {props.registrations.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {upcomingEvents.length} {t.upcoming.toLowerCase()}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">{t.projects}</span>
              <FolderKanban className="h-5 w-5 text-[#B68D38]" />
            </div>
            <p className="mt-3 text-3xl font-black text-[#10233F]">
              {props.assignments.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">{t.activity}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">{t.notifications}</span>
              <Bell className="h-5 w-5 text-[#B68D38]" />
            </div>
            <p className="mt-3 text-3xl font-black text-[#10233F]">
              {unreadCount}
            </p>
            <p className="mt-1 text-xs text-slate-400">{t.viewAll}</p>
          </div>
        </div>
      </section>

      {/* Payments */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-[#B68D38]" />
            <h2 className="text-lg font-bold text-[#10233F]">
              {t.paymentHistory}
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            {props.transactions.length} {t.transactions.toLowerCase()}
          </span>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
              <CreditCard className="h-4 w-4" />
              {t.income}
            </div>
            <p className="mt-2 text-xl font-black text-emerald-800">
              {amountLabel(
                paymentSummary.income,
                props.transactions[0]?.currency ?? "TND",
                locale,
              )}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <Wallet className="h-4 w-4" />
              {t.expenses}
            </div>
            <p className="mt-2 text-xl font-black text-slate-800">
              {amountLabel(
                paymentSummary.expenses,
                props.transactions[0]?.currency ?? "TND",
                locale,
              )}
            </p>
          </div>
        </div>

        {props.transactions.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
            {t.noPayments}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-3 text-start">{t.date}</th>
                  <th className="px-3 py-3 text-start">{t.type}</th>
                  <th className="px-3 py-3 text-start">{t.period}</th>
                  <th className="px-3 py-3 text-end">{t.amount}</th>
                </tr>
              </thead>
              <tbody>
                {props.transactions.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-slate-50 last:border-0"
                  >
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {dateLabel(item.transaction_date, locale)}
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-800">
                      {item.category ||
                        item.description ||
                        (item.transaction_type === "membership_fee"
                          ? t.membershipFee
                          : item.transaction_type)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-500">
                      {item.membership_period_start &&
                      item.membership_period_end
                        ? `${dateLabel(item.membership_period_start, locale)} – ${dateLabel(item.membership_period_end, locale)}`
                        : "—"}
                    </td>
                    <td
                      className={`whitespace-nowrap px-3 py-3 text-end font-bold ${
                        item.direction === "income"
                          ? "text-emerald-700"
                          : "text-slate-800"
                      }`}
                    >
                      {item.direction === "income" ? "+" : "−"}
                      {amountLabel(item.amount, item.currency, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Events and projects */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-[#B68D38]" />
              <h2 className="text-lg font-bold text-[#10233F]">{t.events}</h2>
            </div>
            <Link
              href="/events"
              className="text-xs font-semibold text-[#9A742C] hover:underline"
            >
              {t.eventsLink}
            </Link>
          </div>

          {props.registrations.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-5">
              <p className="text-sm text-slate-500">{t.noEvents}</p>
              <Link
                href="/events"
                className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#9A742C]"
              >
                {t.opportunities}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {props.registrations.map((registration) => {
                const event = eventById.get(registration.event_id);
                const title = event
                  ? language === "en"
                    ? event.title_en || event.title_fr
                    : event.title_fr
                  : "CTGC";

                const location = event
                  ? language === "en"
                    ? event.location_en || event.location_fr
                    : event.location_fr
                  : null;

                return (
                  <div
                    key={registration.id}
                    className="rounded-xl border border-slate-100 p-4 transition hover:border-amber-200"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold text-slate-800">{title}</p>
                      <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-[#987027]">
                        {registration.registration_status}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {dateLabel(
                          event?.start_date ?? registration.registered_at,
                          locale,
                        )}
                      </span>
                      {location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {location}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {props.registrations.length > 0 && (
            <div className="mt-5 rounded-xl bg-blue-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F]">
                <Clock3 className="h-4 w-4 text-[#B68D38]" />
                {t.upcoming}
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {upcomingEvents.length > 0
                  ? `${upcomingEvents.length} ${t.upcoming.toLowerCase()}`
                  : t.noUpcoming}
              </p>
              {upcomingEvents[0]?.event && (
                <p className="mt-2 text-sm font-semibold text-[#10233F]">
                  {language === "en"
                    ? upcomingEvents[0].event.title_en ||
                      upcomingEvents[0].event.title_fr
                    : upcomingEvents[0].event.title_fr}
                  <span className="ms-2 text-xs font-normal text-slate-500">
                    {dateLabel(upcomingEvents[0].event.start_date, locale)}
                  </span>
                </p>
              )}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-2">
            <FolderKanban className="h-5 w-5 text-[#B68D38]" />
            <h2 className="text-lg font-bold text-[#10233F]">{t.projects}</h2>
          </div>

          {props.assignments.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
              {t.noProjects}
            </p>
          ) : (
            <div className="space-y-3">
              {props.assignments.map((assignment) => {
                const project = projectById.get(assignment.project_id);
                const title = project
                  ? language === "en"
                    ? project.title_en || project.title_fr
                    : project.title_fr
                  : "CTGC project";

                return (
                  <div
                    key={assignment.id}
                    className="rounded-xl border border-slate-100 p-4"
                  >
                    <p className="font-semibold text-slate-800">{title}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                      <span>
                        {t.role}: {assignment.project_role || t.unknown}
                      </span>
                      {project?.deadline && (
                        <span>
                          {t.deadline}: {dateLabel(project.deadline, locale)}
                        </span>
                      )}
                      {project?.status && (
                        <span className="rounded-full bg-slate-100 px-2 py-1">
                          {project.status}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Notifications */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#B68D38]" />
            <h2 className="text-lg font-bold text-[#10233F]">
              {t.notifications}
            </h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                {unreadCount}
              </span>
            )}
          </div>
          <Link
            href="/protected/notifications"
            className="text-xs font-semibold text-[#9A742C] hover:underline"
          >
            {t.viewAll}
          </Link>
        </div>

        {props.notifications.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
            {t.noNotifications}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {props.notifications.map((item) => (
              <div
                key={item.id}
                className={`flex items-start gap-3 py-4 ${
                  item.is_read ? "" : "rounded-lg bg-amber-50/50 px-3"
                }`}
              >
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    item.is_read ? "bg-slate-300" : "bg-[#C49A42]"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {item.message}
                  </p>
                  <p className="mt-2 text-[11px] text-slate-400">
                    {dateLabel(item.created_at, locale)}
                  </p>
                </div>
                {item.href && (
                  <Link
                    href={item.href}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#9A742C] hover:underline"
                  >
                    {t.open}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Member call to action */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#D8C18F]/50 bg-gradient-to-r from-[#10233F] to-[#1B3B63] p-6 text-white sm:flex-row sm:items-center sm:p-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#D6AD55]">
            CTGC · Community
          </p>
          <h2 className="mt-2 text-xl font-black">{t.nextStep}</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">
            {t.completeProfile}
          </p>
        </div>
        <Link
          href="/events"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#D6AD55] px-5 py-3 text-sm font-bold text-[#10233F] transition hover:bg-[#E5C477]"
        >
          {t.explore}
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}