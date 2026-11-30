
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Check,
  Clock3,
  Download,
  Loader2,
  Package,
  RefreshCw,
  Search,
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  Truck,
} from "lucide-react";

type Campaign = {
  id: string;
  product_id: string;
  title_fr: string;
  title_en: string;
  description_fr: string | null;
  description_en: string | null;
  image_url: string | null;
  status: string;
  price_tnd: number;
  interest_target: number;
  paid_order_target: number;
  member_priority_hours: number;
  preorder_deadline: string | null;
  priority_until: string | null;
  interest_count: number;
  paid_quantity: number;
  pending_quantity: number;
  created_at: string;
};

type Suggestion = {
  id: string;
  title: string;
  description: string | null;
  suggested_by: string;
  email: string;
  status: string;
  admin_note: string | null;
  created_at: string;
};

type FulfillmentStatus =
  | "not_started"
  | "preparing"
  | "ready_for_collection"
  | "delivered"
  | "cancelled";

type Order = {
  id: string;
  campaign_id: string;
  product_title: string;
  product_title_fr?: string;
  full_name: string;
  email: string;
  quantity: number;
  unit_price_tnd: number;
  status: string;
  payment_method: string | null;
  payment_reference: string | null;
  payment_note: string | null;
  created_at: string;
  fulfillment_status: FulfillmentStatus;
  fulfillment_note: string | null;
  fulfilled_at: string | null;
  fulfilled_by: string | null;
};

type Dashboard = {
  success: boolean;
  campaigns: Campaign[];
  suggestions: Suggestion[];
  orders: Order[];
};

type Tab = "campaigns" | "orders" | "fulfillment" | "ideas";
type RpcActionResult = {
  data: { success?: boolean; message?: string } | null;
  error: { message: string } | null;
};

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const workflow: Record<string, string> = {
  draft: "Draft",
  collecting_interest: "Collecting interest",
  interest_target_reached: "Member priority",
  preorder_open: "Preorders open",
  payment_target_reached: "Paid target reached",
  order_confirmed: "Order confirmed",
  in_production: "In production",
  ready_for_delivery: "Ready for delivery",
  completed: "Completed",
  expired: "Expired",
};

const fulfillmentLabels: Record<FulfillmentStatus, string> = {
  not_started: "Not started",
  preparing: "Preparing",
  ready_for_collection: "Ready for collection",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const fulfillmentClasses: Record<FulfillmentStatus, string> = {
  not_started: "bg-slate-100 text-slate-700",
  preparing: "bg-blue-50 text-blue-800",
  ready_for_collection: "bg-amber-50 text-amber-900",
  delivered: "bg-emerald-50 text-emerald-800",
  cancelled: "bg-red-50 text-red-800",
};

const statusClass: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  collecting_interest: "bg-blue-50 text-blue-800",
  interest_target_reached: "bg-amber-50 text-amber-900",
  preorder_open: "bg-emerald-50 text-emerald-800",
  payment_target_reached: "bg-violet-50 text-violet-800",
  order_confirmed: "bg-violet-50 text-violet-800",
  in_production: "bg-indigo-50 text-indigo-800",
  ready_for_delivery: "bg-cyan-50 text-cyan-800",
  completed: "bg-slate-100 text-slate-700",
  expired: "bg-red-50 text-red-800",
};

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function dateInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function csvCell(value: unknown) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function downloadCsv(filename: string, rows: unknown[][]) {
  const csv = `\uFEFF${rows
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n")}`;

  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" })
  );

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, pageCount);
  const start = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, total);

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-muted-foreground">
        Showing <strong>{start}–{end}</strong> of <strong>{total}</strong>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Rows
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            className="rounded-lg border bg-background px-2 py-1.5 text-sm text-foreground"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </label>
        <span className="px-2 text-xs text-muted-foreground">
          Page {currentPage} of {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="rounded-lg border p-2 disabled:opacity-40"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(pageCount, currentPage + 1))}
          disabled={currentPage >= pageCount}
          aria-label="Next page"
          className="rounded-lg border p-2 disabled:opacity-40"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export default function CommunityDropsClient() {
  const supabase = useMemo(() => createClient(), []);

  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Tab>("campaigns");

  const [paymentReferences, setPaymentReferences] = useState<Record<string, string>>({});
  const [fulfillmentDrafts, setFulfillmentDrafts] = useState<
    Record<string, { status: FulfillmentStatus; note: string }>
  >({});

  const [campaignSearch, setCampaignSearch] = useState("");
  const [campaignStatus, setCampaignStatusFilter] = useState("all");

  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState("all");
  const [orderCampaign, setOrderCampaign] = useState("all");

  const [fulfillmentSearch, setFulfillmentSearch] = useState("");
  const [fulfillmentStatus, setFulfillmentStatus] = useState("all");
  const [fulfillmentCampaign, setFulfillmentCampaign] = useState("all");

  const [ideaSearch, setIdeaSearch] = useState("");
  const [ideaStatus, setIdeaStatus] = useState("all");

  const [campaignPage, setCampaignPage] = useState(1);
  const [orderPage, setOrderPage] = useState(1);
  const [fulfillmentPage, setFulfillmentPage] = useState(1);
  const [ideaPage, setIdeaPage] = useState(1);

  const [campaignPageSize, setCampaignPageSize] = useState(10);
  const [orderPageSize, setOrderPageSize] = useState(10);
  const [fulfillmentPageSize, setFulfillmentPageSize] = useState(10);
  const [ideaPageSize, setIdeaPageSize] = useState(10);

  const load = useCallback(async (options?: { preserveMessage?: boolean }) => {
    setLoading(true);

    try {
      const [dashboardResult, fulfillmentResult] = await Promise.all([
        supabase.rpc("admin_get_drop_dashboard"),
        supabase.rpc("admin_get_drop_fulfillment_orders"),
      ]);

      if (dashboardResult.error || !dashboardResult.data?.success) {
        throw new Error(
          dashboardResult.error?.message ??
          dashboardResult.data?.message ??
          "Administrator access required."
        );
      }

      if (fulfillmentResult.error || !fulfillmentResult.data?.success) {
        throw new Error(
          fulfillmentResult.error?.message ??
          fulfillmentResult.data?.message ??
          "Unable to load fulfilment records. Check the fulfilment database migration."
        );
      }

      const dashboard = dashboardResult.data as Dashboard;
      const fulfillmentOrders = (fulfillmentResult.data.orders ?? []) as Order[];
      const fulfillmentById = new Map(
        fulfillmentOrders.map((order) => [order.id, order])
      );

      const mergedOrders = (dashboard.orders ?? []).map((order) => {
        const fulfillment = fulfillmentById.get(order.id);
        return {
          ...order,
          fulfillment_status: fulfillment?.fulfillment_status ?? "not_started",
          fulfillment_note: fulfillment?.fulfillment_note ?? null,
          fulfilled_at: fulfillment?.fulfilled_at ?? null,
          fulfilled_by: fulfillment?.fulfilled_by ?? null,
        } as Order;
      });

      setData({ ...dashboard, orders: mergedOrders });
      setError(false);
      if (!options?.preserveMessage) setMessage("");
    } catch (cause) {
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "Unable to load dashboard.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    // `load` sets loading state before its first `await`. Running it from a
    // microtask keeps that update out of the effect's synchronous render
    // pass.
    void Promise.resolve().then(() => load());
  }, [load]);

  async function run(
    key: string,
    action: () => PromiseLike<RpcActionResult>,
    successMessage = "Changes saved."
  ) {
    setBusy(key);
    setMessage("");
    setError(false);

    try {
      const result = await action();

      if (result.error || result.data?.success === false) {
        throw new Error(
          result.error?.message ?? result.data?.message ?? "Action failed."
        );
      }

      setMessage(successMessage);
      await load({ preserveMessage: true });
      return true;
    } catch (cause) {
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "Unexpected error.");
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function createCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const deadline = String(values.get("deadline") || "");

    const ok = await run(
      "create",
      () => supabase.rpc("admin_create_drop_campaign", {
        p_title_fr: String(values.get("title_fr") ?? ""),
        p_title_en: String(values.get("title_en") ?? ""),
        p_description_fr: String(values.get("description_fr") ?? ""),
        p_description_en: String(values.get("description_en") ?? ""),
        p_image_url: String(values.get("image_url") ?? ""),
        p_price_tnd: Number(values.get("price_tnd")),
        p_interest_target: Number(values.get("interest_target")),
        p_paid_order_target: Number(values.get("paid_order_target")),
        p_member_priority_hours: Number(values.get("priority_hours")),
        p_preorder_deadline: deadline
          ? new Date(`${deadline}T23:59:59`).toISOString()
          : null,
        p_publish: values.get("publish") === "on",
      }),
      "Campaign created."
    );

    if (ok) form.reset();
  }

  async function updateCampaign(
    event: FormEvent<HTMLFormElement>,
    campaign: Campaign
  ) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const deadline = String(values.get("deadline") || "");

    await run(
      `edit-${campaign.id}`,
      () => supabase.rpc("admin_update_drop_campaign", {
        p_campaign_id: campaign.id,
        p_title_fr: String(values.get("title_fr") ?? ""),
        p_title_en: String(values.get("title_en") ?? ""),
        p_description_fr: String(values.get("description_fr") ?? ""),
        p_description_en: String(values.get("description_en") ?? ""),
        p_image_url: String(values.get("image_url") ?? ""),
        p_price_tnd: Number(values.get("price_tnd")),
        p_interest_target: Number(values.get("interest_target")),
        p_paid_order_target: Number(values.get("paid_order_target")),
        p_member_priority_hours: Number(values.get("priority_hours")),
        p_preorder_deadline: deadline
          ? new Date(`${deadline}T23:59:59`).toISOString()
          : null,
      }),
      "Campaign updated."
    );
  }

  async function setCampaignStatus(id: string, status: string) {
    await run(
      `status-${id}`,
      () => supabase.rpc("admin_set_drop_campaign_status", {
        p_campaign_id: id,
        p_status: status,
      }),
      `Campaign status changed to ${workflow[status] ?? status}.`
    );
  }

  async function verifyPayment(order: Order, paid: boolean) {
    await run(
      `order-${order.id}`,
      () => supabase.rpc("admin_verify_drop_payment", {
        p_preorder_id: order.id,
        p_paid: paid,
        p_payment_reference: paymentReferences[order.id] ?? null,
        p_payment_note: null,
      }),
      paid ? "Payment verified." : "Preorder cancelled."
    );
  }

  async function updateFulfillment(order: Order) {
    const draft = fulfillmentDrafts[order.id] ?? {
      status: order.fulfillment_status ?? "not_started",
      note: order.fulfillment_note ?? "",
    };

    await run(
      `fulfillment-${order.id}`,
      () => supabase.rpc("admin_update_drop_fulfillment", {
        p_preorder_id: order.id,
        p_status: draft.status,
        p_note: draft.note.trim() || null,
      }),
      `Fulfilment updated for ${order.full_name}.`
    );
  }

  async function reviewSuggestion(id: string, status: string) {
    await run(
      `idea-${id}`,
      () => supabase.rpc("admin_review_drop_suggestion", {
        p_suggestion_id: id,
        p_status: status,
        p_admin_note: null,
      }),
      "Suggestion updated."
    );
  }

  const campaigns = useMemo(() => data?.campaigns ?? [], [data]);
  const orders = useMemo(() => data?.orders ?? [], [data]);
  const suggestions = useMemo(() => data?.suggestions ?? [], [data]);

  const pendingOrders = orders.filter((order) => order.status === "pending_payment");
  const pendingIdeas = suggestions.filter((idea) => idea.status === "pending");
  // Memoized (unlike the derived arrays above) because its identity is used
  // as a dependency of the `filteredFulfillment` memo below; without this,
  // React Compiler can't guarantee that dependency is stable across renders.
  const paidOrders = useMemo(
    () => orders.filter((order) => order.status === "paid"),
    [orders]
  );

  const totalInterest = campaigns.reduce(
    (sum, campaign) => sum + Number(campaign.interest_count || 0),
    0
  );

  const paidUnits = campaigns.reduce(
    (sum, campaign) => sum + Number(campaign.paid_quantity || 0),
    0
  );

  const verifiedRevenue = paidOrders.reduce(
    (sum, order) => sum + Number(order.quantity) * Number(order.unit_price_tnd),
    0
  );

  const pendingRevenue = pendingOrders.reduce(
    (sum, order) => sum + Number(order.quantity) * Number(order.unit_price_tnd),
    0
  );

  const deliveredOrders = paidOrders.filter(
    (order) => order.fulfillment_status === "delivered"
  );

  const readyOrders = paidOrders.filter(
    (order) => order.fulfillment_status === "ready_for_collection"
  );

  const preparingOrders = paidOrders.filter(
    (order) => order.fulfillment_status === "preparing"
  );

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((campaign) => {
      const query = campaignSearch.trim().toLowerCase();
      const matchesQuery =
        !query ||
        `${campaign.title_fr} ${campaign.title_en}`.toLowerCase().includes(query);

      return (
        matchesQuery &&
        (campaignStatus === "all" || campaign.status === campaignStatus)
      );
    });
  }, [campaigns, campaignSearch, campaignStatus]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const query = orderSearch.trim().toLowerCase();
      const matchesQuery =
        !query ||
        `${order.product_title} ${order.full_name} ${order.email} ${order.payment_reference ?? ""}`
          .toLowerCase()
          .includes(query);

      return (
        matchesQuery &&
        (orderStatus === "all" || order.status === orderStatus) &&
        (orderCampaign === "all" || order.campaign_id === orderCampaign)
      );
    });
  }, [orders, orderSearch, orderStatus, orderCampaign]);

  const filteredFulfillment = useMemo(() => {
    return paidOrders.filter((order) => {
      const query = fulfillmentSearch.trim().toLowerCase();
      const matchesQuery =
        !query ||
        `${order.product_title} ${order.full_name} ${order.email} ${order.payment_reference ?? ""}`
          .toLowerCase()
          .includes(query);

      return (
        matchesQuery &&
        (fulfillmentStatus === "all" ||
          order.fulfillment_status === fulfillmentStatus) &&
        (fulfillmentCampaign === "all" ||
          order.campaign_id === fulfillmentCampaign)
      );
    });
  }, [paidOrders, fulfillmentSearch, fulfillmentStatus, fulfillmentCampaign]);

  const filteredIdeas = useMemo(() => {
    return suggestions.filter((idea) => {
      const query = ideaSearch.trim().toLowerCase();
      const matchesQuery =
        !query ||
        `${idea.title} ${idea.suggested_by} ${idea.email}`.toLowerCase().includes(query);

      return (
        matchesQuery &&
        (ideaStatus === "all" || idea.status === ideaStatus)
      );
    });
  }, [suggestions, ideaSearch, ideaStatus]);

  // Pagination is now reset to page 1 directly in each filter/page-size
  // change handler above, instead of via an effect that watched those
  // values and called setState synchronously.

  const visibleCampaigns = useMemo(() => {
    const start = (campaignPage - 1) * campaignPageSize;
    return filteredCampaigns.slice(start, start + campaignPageSize);
  }, [filteredCampaigns, campaignPage, campaignPageSize]);

  const visibleOrders = useMemo(() => {
    const start = (orderPage - 1) * orderPageSize;
    return filteredOrders.slice(start, start + orderPageSize);
  }, [filteredOrders, orderPage, orderPageSize]);

  const visibleFulfillment = useMemo(() => {
    const start = (fulfillmentPage - 1) * fulfillmentPageSize;
    return filteredFulfillment.slice(start, start + fulfillmentPageSize);
  }, [filteredFulfillment, fulfillmentPage, fulfillmentPageSize]);

  const visibleIdeas = useMemo(() => {
    const start = (ideaPage - 1) * ideaPageSize;
    return filteredIdeas.slice(start, start + ideaPageSize);
  }, [filteredIdeas, ideaPage, ideaPageSize]);

  function exportOrders() {
    const rows = [
      [
        "Product",
        "Campaign ID",
        "Customer",
        "Email",
        "Quantity",
        "Unit price TND",
        "Total TND",
        "Payment status",
        "Fulfilment status",
        "Fulfilment note",
        "Delivered at",
        "Payment method",
        "Payment reference",
        "Payment note",
        "Created at",
      ],
      ...filteredOrders.map((order) => [
        order.product_title,
        order.campaign_id,
        order.full_name,
        order.email,
        order.quantity,
        Number(order.unit_price_tnd).toFixed(3),
        (Number(order.quantity) * Number(order.unit_price_tnd)).toFixed(3),
        order.status,
        order.fulfillment_status,
        order.fulfillment_note ?? "",
        order.fulfilled_at ?? "",
        order.payment_method ?? "",
        order.payment_reference ?? "",
        order.payment_note ?? "",
        order.created_at,
      ]),
    ];

    downloadCsv("ctgc-community-drops-orders.csv", rows);
  }

  function exportFulfillment() {
    const rows = [
      [
        "Customer",
        "Email",
        "Product",
        "Campaign ID",
        "Quantity",
        "Unit price TND",
        "Total TND",
        "Fulfilment status",
        "Internal note",
        "Delivered at",
        "Order created at",
        "Payment reference",
      ],
      ...filteredFulfillment.map((order) => [
        order.full_name,
        order.email,
        order.product_title,
        order.campaign_id,
        order.quantity,
        Number(order.unit_price_tnd).toFixed(3),
        (Number(order.quantity) * Number(order.unit_price_tnd)).toFixed(3),
        order.fulfillment_status,
        order.fulfillment_note ?? "",
        order.fulfilled_at ?? "",
        order.created_at,
        order.payment_reference ?? "",
      ]),
    ];

    downloadCsv("ctgc-community-drops-delivery-report.csv", rows);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#b58a32]">
            <Sparkles size={17} /> CTGC COMMUNITY DROPS
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Community Drops</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Campaigns, interest, preorders, verified payments and individual order fulfilment.
          </p>
        </div>

        <button
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {message && (
        <div
          role="status"
          className={`rounded-lg border p-3 text-sm ${
            error
              ? "border-destructive/30 bg-destructive/5 text-destructive"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {message}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border p-10 text-center text-muted-foreground">
          <Loader2 className="mx-auto animate-spin" />
        </div>
      ) : !data ? (
        <div className="rounded-xl border border-destructive/30 p-6 text-sm">
          {message || "Unable to load Community Drops."}
        </div>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            {[
              { label: "Campaigns", value: campaigns.length },
              { label: "Community interest", value: totalInterest },
              { label: "Pending preorders", value: pendingOrders.length },
              { label: "Pending order value", value: `${pendingRevenue.toFixed(3)} TND` },
              { label: "Verified paid units", value: paidUnits },
              { label: "Verified revenue", value: `${verifiedRevenue.toFixed(3)} TND` },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border bg-card p-5">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="mt-2 text-2xl font-bold tabular-nums">{stat.value}</p>
              </div>
            ))}
          </section>

          <section className="rounded-xl border bg-card p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-2">
              <Package size={19} />
              <h2 className="text-lg font-semibold">Create a drop campaign</h2>
            </div>

            <form onSubmit={createCampaign} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <label className="space-y-1 text-sm">
                Product title (French)
                <input name="title_fr" required minLength={3} maxLength={160} className="w-full rounded-lg border bg-background px-3 py-2" />
              </label>
              <label className="space-y-1 text-sm">
                Product title (English)
                <input name="title_en" required minLength={3} maxLength={160} className="w-full rounded-lg border bg-background px-3 py-2" />
              </label>
              <label className="space-y-1 text-sm">
                Image URL
                <input name="image_url" type="url" maxLength={2000} placeholder="https://…" className="w-full rounded-lg border bg-background px-3 py-2" />
              </label>
              <label className="space-y-1 text-sm">
                Description (FR)
                <textarea name="description_fr" rows={2} maxLength={3000} className="w-full rounded-lg border bg-background px-3 py-2" />
              </label>
              <label className="space-y-1 text-sm">
                Description (EN)
                <textarea name="description_en" rows={2} maxLength={3000} className="w-full rounded-lg border bg-background px-3 py-2" />
              </label>
              <label className="space-y-1 text-sm">
                Price (TND)
                <input name="price_tnd" type="number" min="0" step="0.001" required defaultValue="30" className="w-full rounded-lg border bg-background px-3 py-2" />
              </label>
              <label className="space-y-1 text-sm">
                Interest target
                <input name="interest_target" type="number" min="1" required defaultValue="30" className="w-full rounded-lg border bg-background px-3 py-2" />
              </label>
              <label className="space-y-1 text-sm">
                Paid order target / supplier MOQ
                <input name="paid_order_target" type="number" min="1" required defaultValue="20" className="w-full rounded-lg border bg-background px-3 py-2" />
              </label>
              <label className="space-y-1 text-sm">
                Member priority (hours)
                <input name="priority_hours" type="number" min="0" max="720" required defaultValue="24" className="w-full rounded-lg border bg-background px-3 py-2" />
              </label>
              <label className="space-y-1 text-sm">
                Preorder deadline
                <input name="deadline" type="date" className="w-full rounded-lg border bg-background px-3 py-2" />
              </label>
              <label className="flex items-center gap-2 self-end text-sm">
                <input name="publish" type="checkbox" className="h-4 w-4" />
                Publish immediately (start interest collection)
              </label>
              <div className="flex items-end">
                <button
                  disabled={busy === "create"}
                  className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                >
                  {busy === "create" ? <Loader2 className="mx-auto animate-spin" size={17} /> : "Create campaign"}
                </button>
              </div>
            </form>
          </section>

          <div className="flex flex-wrap gap-2 border-b pb-3">
            {([
              { id: "campaigns", label: `Campaigns (${campaigns.length})` },
              { id: "orders", label: `Preorders (${orders.length})`, count: pendingOrders.length },
              { id: "fulfillment", label: `Fulfilment (${paidOrders.length})`, count: paidOrders.length - deliveredOrders.length },
              { id: "ideas", label: `Suggestions (${suggestions.length})`, count: pendingIdeas.length },
            ] as const).map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                  tab === item.id ? "bg-primary text-primary-foreground" : "border hover:bg-muted"
                }`}
              >
                {item.label}
                {"count" in item && item.count > 0 && (
                  <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-900">
                    {item.count} pending
                  </span>
                )}
              </button>
            ))}
          </div>

          {tab === "campaigns" && (
            <section className="space-y-4">
              <div className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-[1fr_220px]">
                <label className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={campaignSearch}
                    onChange={(event) => {
                      setCampaignSearch(event.target.value);
                      setCampaignPage(1);
                    }}
                    placeholder="Search campaigns…"
                    className="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm"
                  />
                </label>
                <select
                  value={campaignStatus}
                  onChange={(event) => {
                    setCampaignStatusFilter(event.target.value);
                    setCampaignPage(1);
                  }}
                  className="rounded-lg border bg-background px-3 py-2 text-sm"
                >
                  <option value="all">All campaign statuses</option>
                  {Object.entries(workflow).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              {filteredCampaigns.length === 0 ? (
                <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  No campaigns match these filters.
                </div>
              ) : (
                <div className="grid gap-4 xl:grid-cols-2">
                  {visibleCampaigns.map((campaign) => {
                    const interestProgress = Math.min(
                      100,
                      Math.round((campaign.interest_count / Math.max(1, campaign.interest_target)) * 100)
                    );
                    const paidProgress = Math.min(
                      100,
                      Math.round((campaign.paid_quantity / Math.max(1, campaign.paid_order_target)) * 100)
                    );

                    return (
                      <article key={campaign.id} className="rounded-xl border bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold">{campaign.title_fr}</h3>
                            <p className="text-xs text-muted-foreground">{campaign.title_en}</p>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass[campaign.status] ?? "bg-muted"}`}>
                            {workflow[campaign.status] ?? campaign.status}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                          <div><p className="text-xs text-muted-foreground">Price</p><p className="font-semibold">{Number(campaign.price_tnd).toFixed(3)} TND</p></div>
                          <div><p className="text-xs text-muted-foreground">Interest</p><p className="font-semibold">{campaign.interest_count}/{campaign.interest_target}</p></div>
                          <div><p className="text-xs text-muted-foreground">Paid / MOQ</p><p className="font-semibold">{campaign.paid_quantity}/{campaign.paid_order_target}</p></div>
                          <div><p className="text-xs text-muted-foreground">Pending units</p><p className="font-semibold">{campaign.pending_quantity}</p></div>
                        </div>

                        <div className="mt-4 space-y-3">
                          <div>
                            <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Interest target</span><span>{interestProgress}%</span></div>
                            <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-[#d6ad55]" style={{ width: `${interestProgress}%` }} /></div>
                          </div>
                          <div>
                            <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Paid MOQ</span><span>{paidProgress}%</span></div>
                            <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${paidProgress}%` }} /></div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1"><Clock3 size={13} /> Priority: {campaign.member_priority_hours}h</span>
                          <span>Priority ends: {formatDate(campaign.priority_until)}</span>
                          <span>Deadline: {formatDate(campaign.preorder_deadline)}</span>
                        </div>

                        <details className="mt-4 rounded-lg border p-3">
                          <summary className="cursor-pointer text-sm font-semibold">Edit product & campaign settings</summary>
                          <form onSubmit={(event) => void updateCampaign(event, campaign)} className="mt-3 grid gap-3 sm:grid-cols-2">
                            <input name="title_fr" required minLength={3} maxLength={160} defaultValue={campaign.title_fr} placeholder="French title" className="rounded-lg border bg-background px-3 py-2 text-sm" />
                            <input name="title_en" required minLength={3} maxLength={160} defaultValue={campaign.title_en} placeholder="English title" className="rounded-lg border bg-background px-3 py-2 text-sm" />
                            <textarea name="description_fr" maxLength={3000} defaultValue={campaign.description_fr ?? ""} placeholder="French description" className="rounded-lg border bg-background px-3 py-2 text-sm" />
                            <textarea name="description_en" maxLength={3000} defaultValue={campaign.description_en ?? ""} placeholder="English description" className="rounded-lg border bg-background px-3 py-2 text-sm" />
                            <input name="image_url" type="url" maxLength={2000} defaultValue={campaign.image_url ?? ""} placeholder="Image URL" className="rounded-lg border bg-background px-3 py-2 text-sm" />
                            <input name="price_tnd" type="number" min="0" step="0.001" required defaultValue={campaign.price_tnd} placeholder="Price TND" className="rounded-lg border bg-background px-3 py-2 text-sm" />
                            <input name="interest_target" type="number" min="1" required defaultValue={campaign.interest_target} placeholder="Interest target" className="rounded-lg border bg-background px-3 py-2 text-sm" />
                            <input name="paid_order_target" type="number" min={campaign.paid_quantity} required defaultValue={campaign.paid_order_target} placeholder="Paid quantity target" className="rounded-lg border bg-background px-3 py-2 text-sm" />
                            <input name="priority_hours" type="number" min="0" max="720" required defaultValue={campaign.member_priority_hours} placeholder="Member priority hours" className="rounded-lg border bg-background px-3 py-2 text-sm" />
                            <input name="deadline" type="date" defaultValue={dateInput(campaign.preorder_deadline)} className="rounded-lg border bg-background px-3 py-2 text-sm" />
                            <button disabled={busy === `edit-${campaign.id}`} className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">
                              {busy === `edit-${campaign.id}` ? "Saving…" : "Save campaign"}
                            </button>
                          </form>
                        </details>

                        <div className="mt-4 flex flex-wrap gap-2">
                          {campaign.status === "draft" && (
                            <button onClick={() => void setCampaignStatus(campaign.id, "collecting_interest")} disabled={busy === `status-${campaign.id}`} className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">
                              Launch interest
                            </button>
                          )}
                          {campaign.status === "interest_target_reached" && (
                            <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">Member priority is enforced by the database</span>
                          )}
                          {campaign.status === "order_confirmed" && (
                            <button onClick={() => void setCampaignStatus(campaign.id, "in_production")} disabled={busy === `status-${campaign.id}`} className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">Start production</button>
                          )}
                          {campaign.status === "in_production" && (
                            <button onClick={() => void setCampaignStatus(campaign.id, "ready_for_delivery")} disabled={busy === `status-${campaign.id}`} className="rounded-lg border px-3 py-2 text-xs font-semibold">Ready for delivery</button>
                          )}
                          {campaign.status === "ready_for_delivery" && (
                            <button onClick={() => void setCampaignStatus(campaign.id, "completed")} disabled={busy === `status-${campaign.id}`} className="rounded-lg border px-3 py-2 text-xs font-semibold">Mark completed</button>
                          )}
                          {["draft", "collecting_interest", "interest_target_reached", "preorder_open"].includes(campaign.status) && (
                            <button onClick={() => void setCampaignStatus(campaign.id, "expired")} disabled={busy === `status-${campaign.id}`} className="rounded-lg border border-destructive/30 px-3 py-2 text-xs text-destructive">Close campaign</button>
                          )}
                          {campaign.status === "preorder_open" && (
                            <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">Public preorders available</span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <Pagination page={campaignPage} pageSize={campaignPageSize} total={filteredCampaigns.length} onPageChange={setCampaignPage} onPageSizeChange={(size) => { setCampaignPageSize(size); setCampaignPage(1); }} />
            </section>
          )}

          {tab === "orders" && (
            <section className="space-y-4">
              <div className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-2 xl:grid-cols-[1fr_190px_220px_auto]">
                <label className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input value={orderSearch} onChange={(event) => { setOrderSearch(event.target.value); setOrderPage(1); }} placeholder="Search customer, email, product or reference…" className="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm" />
                </label>
                <select value={orderStatus} onChange={(event) => { setOrderStatus(event.target.value); setOrderPage(1); }} className="rounded-lg border bg-background px-3 py-2 text-sm">
                  <option value="all">All payment statuses</option>
                  <option value="pending_payment">Pending payment</option>
                  <option value="paid">Paid</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>
                <select value={orderCampaign} onChange={(event) => { setOrderCampaign(event.target.value); setOrderPage(1); }} className="rounded-lg border bg-background px-3 py-2 text-sm">
                  <option value="all">All campaigns</option>
                  {campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.title_en || campaign.title_fr}</option>)}
                </select>
                <button onClick={exportOrders} disabled={filteredOrders.length === 0} className="inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-40">
                  <Download size={15} /> Export CSV
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Filtered preorders</p><p className="mt-1 text-xl font-bold">{filteredOrders.length}</p></div>
                <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Filtered units</p><p className="mt-1 text-xl font-bold">{filteredOrders.reduce((sum, order) => sum + Number(order.quantity), 0)}</p></div>
                <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Filtered paid revenue</p><p className="mt-1 text-xl font-bold">{filteredOrders.filter((order) => order.status === "paid").reduce((sum, order) => sum + Number(order.quantity) * Number(order.unit_price_tnd), 0).toFixed(3)} TND</p></div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No preorders match these filters.</div>
              ) : (
                <div className="space-y-3">
                  {visibleOrders.map((order) => (
                    <article key={order.id} className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold">{order.product_title}</h3>
                          <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${order.status === "paid" ? "bg-emerald-50 text-emerald-800" : order.status === "pending_payment" ? "bg-amber-50 text-amber-900" : "bg-muted text-muted-foreground"}`}>{order.status}</span>
                          {order.status === "paid" && (
                            <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${fulfillmentClasses[order.fulfillment_status]}`}>
                              {fulfillmentLabels[order.fulfillment_status]}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm">{order.full_name} · {order.email}</p>
                        <div className="mt-2 grid gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
                          <span>Quantity: {order.quantity}</span>
                          <span>Unit price: {Number(order.unit_price_tnd).toFixed(3)} TND</span>
                          <span>Total: <strong className="text-foreground">{(Number(order.quantity) * Number(order.unit_price_tnd)).toFixed(3)} TND</strong></span>
                          <span>Created: {formatDate(order.created_at)}</span>
                          {order.payment_method && <span>Method: {order.payment_method}</span>}
                          {order.payment_reference && <span>Reference: {order.payment_reference}</span>}
                        </div>
                        {order.payment_note && <p className="mt-2 text-xs text-muted-foreground">Payment note: {order.payment_note}</p>}
                        {order.fulfillment_status === "delivered" && <p className="mt-2 text-xs text-emerald-700">Delivered: {formatDate(order.fulfilled_at)}</p>}
                      </div>

                      {order.status === "pending_payment" && (
                        <div className="flex shrink-0 flex-wrap gap-2">
                          <input
                            value={paymentReferences[order.id] ?? ""}
                            onChange={(event) => setPaymentReferences((current) => ({ ...current, [order.id]: event.target.value }))}
                            maxLength={160}
                            placeholder="Payment reference (optional)"
                            className="min-w-0 rounded-lg border bg-background px-2 py-2 text-xs"
                          />
                          <button onClick={() => void verifyPayment(order, true)} disabled={busy === `order-${order.id}`} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                            <Check size={14} /> Verify paid
                          </button>
                          <button onClick={() => void verifyPayment(order, false)} disabled={busy === `order-${order.id}`} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50">
                            <X size={14} /> Cancel
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}

              <Pagination page={orderPage} pageSize={orderPageSize} total={filteredOrders.length} onPageChange={setOrderPage} onPageSizeChange={(size) => { setOrderPageSize(size); setOrderPage(1); }} />
            </section>
          )}

          {tab === "fulfillment" && (
            <section className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Paid orders to process</p><p className="mt-1 text-2xl font-bold">{paidOrders.filter((order) => !["delivered", "cancelled"].includes(order.fulfillment_status)).length}</p></div>
                <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Preparing</p><p className="mt-1 text-2xl font-bold">{preparingOrders.length}</p></div>
                <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Ready for collection</p><p className="mt-1 text-2xl font-bold">{readyOrders.length}</p></div>
                <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Delivered</p><p className="mt-1 text-2xl font-bold">{deliveredOrders.length} / {paidOrders.length}</p></div>
              </div>

              <div className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-2 xl:grid-cols-[1fr_220px_220px_auto]">
                <label className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input value={fulfillmentSearch} onChange={(event) => { setFulfillmentSearch(event.target.value); setFulfillmentPage(1); }} placeholder="Search customer, email, product or reference…" className="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm" />
                </label>
                <select value={fulfillmentStatus} onChange={(event) => { setFulfillmentStatus(event.target.value); setFulfillmentPage(1); }} className="rounded-lg border bg-background px-3 py-2 text-sm">
                  <option value="all">All fulfilment statuses</option>
                  {Object.entries(fulfillmentLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <select value={fulfillmentCampaign} onChange={(event) => { setFulfillmentCampaign(event.target.value); setFulfillmentPage(1); }} className="rounded-lg border bg-background px-3 py-2 text-sm">
                  <option value="all">All campaigns</option>
                  {campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.title_en || campaign.title_fr}</option>)}
                </select>
                <button onClick={exportFulfillment} disabled={filteredFulfillment.length === 0} className="inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-40">
                  <Download size={15} /> Delivery report
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold">Individual order fulfilment</h2>
                  <p className="text-xs text-muted-foreground">Only administrator-verified paid orders are listed here.</p>
                </div>
                <span className="text-xs text-muted-foreground">{filteredFulfillment.length} matching orders</span>
              </div>

              {filteredFulfillment.length === 0 ? (
                <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  No paid orders match these fulfilment filters.
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleFulfillment.map((order) => {
                    const draft = fulfillmentDrafts[order.id] ?? {
                      status: order.fulfillment_status ?? "not_started",
                      note: order.fulfillment_note ?? "",
                    };

                    const isChanged =
                      draft.status !== (order.fulfillment_status ?? "not_started") ||
                      draft.note !== (order.fulfillment_note ?? "");

                    return (
                      <article key={order.id} className="rounded-xl border bg-card p-4 sm:p-5">
                        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-semibold">{order.product_title}</h3>
                              <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${fulfillmentClasses[order.fulfillment_status]}`}>
                                {fulfillmentLabels[order.fulfillment_status]}
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-medium">{order.full_name}</p>
                            <p className="text-xs text-muted-foreground">{order.email}</p>
                            <div className="mt-3 grid gap-x-5 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2 xl:grid-cols-4">
                              <span>Quantity: <strong className="text-foreground">{order.quantity}</strong></span>
                              <span>Order value: <strong className="text-foreground">{(Number(order.quantity) * Number(order.unit_price_tnd)).toFixed(3)} TND</strong></span>
                              <span>Paid: <strong className="text-emerald-700">Verified</strong></span>
                              <span>Order date: {formatDate(order.created_at)}</span>
                              {order.payment_reference && <span>Payment ref: {order.payment_reference}</span>}
                              {order.fulfilled_at && <span>Delivered: {formatDate(order.fulfilled_at)}</span>}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                            <Truck size={16} />
                            <span>Order fulfilment</span>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-3 border-t pt-4 md:grid-cols-[220px_1fr_auto]">
                          <label className="space-y-1 text-xs font-medium">
                            Fulfilment status
                            <select
                              value={draft.status}
                              onChange={(event) => setFulfillmentDrafts((current) => ({
                                ...current,
                                [order.id]: {
                                  ...draft,
                                  status: event.target.value as FulfillmentStatus,
                                },
                              }))}
                              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                            >
                              {Object.entries(fulfillmentLabels).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </label>

                          <label className="space-y-1 text-xs font-medium">
                            Internal note
                            <textarea
                              value={draft.note}
                              onChange={(event) => setFulfillmentDrafts((current) => ({
                                ...current,
                                [order.id]: {
                                  ...draft,
                                  note: event.target.value,
                                },
                              }))}
                              maxLength={2000}
                              rows={2}
                              placeholder="Preparation details, collection arrangements, delivery notes…"
                              className="w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm"
                            />
                          </label>

                          <div className="flex items-end">
                            <button
                              onClick={() => void updateFulfillment(order)}
                              disabled={!isChanged || busy === `fulfillment-${order.id}`}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {busy === `fulfillment-${order.id}` ? (
                                <Loader2 size={16} className="animate-spin" />
                              ) : (
                                <Check size={16} />
                              )}
                              Save
                            </button>
                          </div>
                        </div>

                        {order.fulfillment_note && !isChanged && (
                          <p className="mt-2 text-xs text-muted-foreground">
                            Saved note: {order.fulfillment_note}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              <Pagination page={fulfillmentPage} pageSize={fulfillmentPageSize} total={filteredFulfillment.length} onPageChange={setFulfillmentPage} onPageSizeChange={(size) => { setFulfillmentPageSize(size); setFulfillmentPage(1); }} />
            </section>
          )}

          {tab === "ideas" && (
            <section className="space-y-4">
              <div className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-[1fr_220px]">
                <label className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input value={ideaSearch} onChange={(event) => { setIdeaSearch(event.target.value); setIdeaPage(1); }} placeholder="Search idea, contributor or email…" className="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm" />
                </label>
                <select value={ideaStatus} onChange={(event) => { setIdeaStatus(event.target.value); setIdeaPage(1); }} className="rounded-lg border bg-background px-3 py-2 text-sm">
                  <option value="all">All suggestion statuses</option>
                  <option value="pending">Pending</option>
                  <option value="reviewing">Under review</option>
                  <option value="accepted">Accepted</option>
                  <option value="declined">Declined</option>
                </select>
              </div>

              {filteredIdeas.length === 0 ? (
                <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No suggestions match these filters.</div>
              ) : (
                <div className="space-y-3">
                  {visibleIdeas.map((suggestion) => (
                    <article key={suggestion.id} className="rounded-xl border bg-card p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold">{suggestion.title}</h3>
                          <p className="mt-1 text-xs text-muted-foreground">{suggestion.suggested_by} · {suggestion.email} · {formatDate(suggestion.created_at)}</p>
                        </div>
                        <span className="rounded-full bg-muted px-2 py-1 text-xs">{suggestion.status}</span>
                      </div>
                      {suggestion.description && <p className="mt-3 text-sm text-muted-foreground">{suggestion.description}</p>}
                      {suggestion.admin_note && <p className="mt-2 text-xs text-muted-foreground">Admin note: {suggestion.admin_note}</p>}
                      {suggestion.status !== "accepted" && suggestion.status !== "declined" && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button onClick={() => void reviewSuggestion(suggestion.id, "accepted")} disabled={busy === `idea-${suggestion.id}`} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Accept idea</button>
                          <button onClick={() => void reviewSuggestion(suggestion.id, "reviewing")} disabled={busy === `idea-${suggestion.id}`} className="rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50">Under review</button>
                          <button onClick={() => void reviewSuggestion(suggestion.id, "declined")} disabled={busy === `idea-${suggestion.id}`} className="rounded-lg border px-3 py-2 text-xs font-semibold text-destructive disabled:opacity-50">Decline</button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}

              <Pagination page={ideaPage} pageSize={ideaPageSize} total={filteredIdeas.length} onPageChange={setIdeaPage} onPageSizeChange={(size) => { setIdeaPageSize(size); setIdeaPage(1); }} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
