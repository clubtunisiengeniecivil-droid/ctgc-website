
"use client";

import Image from "next/image";
import Link from "next/link";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/i18n/language-provider";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Copy,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Truck,
} from "lucide-react";

type Campaign = {
  id: string;
  status: string;
  price_tnd: number;
  interest_target: number;
  paid_order_target: number;
  member_priority_hours: number;
  priority_until: string | null;
  preorder_deadline: string | null;
  interest_count: number;
  paid_quantity: number;
  title_fr: string;
  title_en: string;
  description_fr: string | null;
  description_en: string | null;
  image_url: string | null;
  category: string;
  member_priority_access?: boolean;
};

type Language = "fr" | "en" | "ar";

type TrackingOrder = {
  order_id: string;
  product_title: string;
  quantity: number;
  unit_price_tnd: number;
  total_tnd: number;
  payment_status: string;
  fulfillment_status: string;
  fulfilled_at: string | null;
  created_at: string;
  campaign_status: string;
};

const copy: Record<Language, Record<string, string>> = {
  fr: {
    eyebrow: "CTGC · COMMUNITY DROPS",
    title: "Des idées à la production.",
    subtitle:
      "Des éditions choisies par la communauté. Exprimez votre intérêt sans paiement : les précommandes ne s'ouvrent qu'après avoir atteint le seuil minimum.",
    loading: "Chargement des campagnes…",
    empty: "Aucun drop disponible pour le moment.",
    interest: "Collecte d'intérêt",
    priority: "Accès prioritaire membres",
    preorder: "Précommandes ouvertes",
    confirmed: "Commande fournisseur confirmée",
    production: "En production",
    ready: "Prêt pour livraison",
    completed: "Terminé",
    closed: "Clôturé",
    target: "Intérêts",
    paid: "Quantité payée et vérifiée",
    price: "Prix indicatif",
    register: "Je suis intéressé(e)",
    memberOrder: "Précommander · membre",
    order: "Précommander",
    noPayment: "Aucun paiement n'est demandé pendant la collecte d'intérêt.",
    memberWindow:
      "Le seuil d'intérêt est atteint. Les membres CTGC actifs bénéficient d'un accès prioritaire.",
    publicWindow: "L'accès public ouvrira à la fin de la période prioritaire.",
    memberLogin:
      "Déjà membre actif ? Connectez-vous pour vérifier votre accès prioritaire.",
    login: "Connexion membre",
    name: "Nom complet",
    email: "Adresse e-mail",
    quantity: "Quantité",
    paymentNote: "Note de paiement (facultatif)",
    send: "Envoyer",
    close: "Fermer",
    suggestionTitle: "Proposer une idée",
    suggestionText:
      "Un produit, un kit ou une édition que vous aimeriez voir chez CTGC ? Proposez-le à la communauté.",
    idea: "Votre idée",
    details: "Description (facultatif)",
    suggest: "Soumettre l'idée",
    success: "Votre demande a bien été enregistrée.",
    already:
      "Vous êtes déjà inscrit(e) à cette campagne. Votre intérêt est bien pris en compte.",
    error: "Une erreur est survenue.",
    paymentInfo:
      "Votre précommande sera enregistrée sans paiement en ligne. L'équipe CTGC vous contactera pour les modalités de paiement. Seules les commandes payées et vérifiées comptent dans le minimum fournisseur.",
    deadline: "Date limite",
    priorityUntil: "Fin de l'accès prioritaire",
    refresh: "Actualiser",
    workflow: "Comment ça marche",
    step1: "Exprimez votre intérêt — sans paiement.",
    step2: "Le seuil minimum est atteint ; les membres actifs ont la priorité.",
    step3: "Les précommandes publiques et les paiements sont ouverts.",
    step4:
      "La commande fournisseur est confirmée lorsque le minimum de commandes payées est atteint.",
    search: "Rechercher un produit…",
    allCategories: "Toutes les catégories",
    noResults: "Aucun produit ne correspond à votre recherche.",
    paidTarget: "Objectif fournisseur",
    quantityTotal: "Montant indicatif",
    category: "Catégorie",
    suggestionSent: "Merci ! Votre suggestion a été transmise à l'équipe CTGC.",
    trackingTitle: "Suivre ma précommande",
    trackingSubtitle:
      "Utilisez la référence privée reçue après votre précommande pour consulter son état.",
    trackingPlaceholder: "Votre référence de suivi",
    trackingSearch: "Consulter",
    trackingLoading: "Recherche de votre commande…",
    trackingNotFound: "Commande introuvable. Vérifiez votre référence.",
    trackingPayment: "Paiement",
    trackingFulfillment: "Préparation et livraison",
    trackingCreated: "Commande enregistrée",
    trackingQuantity: "Quantité",
    trackingTotal: "Total",
    trackingDelivered: "Livré le",
    trackingCopy: "Copier le lien de suivi",
    trackingCopied: "Lien copié.",
    trackingLink: "Votre lien privé de suivi",
    trackingPending: "En attente de paiement",
    trackingPaid: "Paiement vérifié",
    trackingCancelled: "Annulée",
    trackingRefunded: "Remboursée",
    notStarted: "En attente de préparation",
    preparing: "En préparation",
    readyCollection: "Prête à être récupérée",
    delivered: "Livrée",
    fulfillmentCancelled: "Livraison annulée",
    trackingPrivacy:
      "Conservez ce lien privé. Toute personne qui le possède peut consulter l'état de cette commande.",
    trackingRefresh: "Actualiser le suivi",
    backToDrops: "Retour aux Community Drops",
  },
  en: {
    eyebrow: "CTGC · COMMUNITY DROPS",
    title: "From ideas to production.",
    subtitle:
      "Community-selected limited editions. Register your interest with no payment; preorders open only after the minimum interest target is reached.",
    loading: "Loading campaigns…",
    empty: "No drops are available yet.",
    interest: "Interest collection",
    priority: "Member priority access",
    preorder: "Preorders open",
    confirmed: "Supplier order confirmed",
    production: "In production",
    ready: "Ready for delivery",
    completed: "Completed",
    closed: "Closed",
    target: "Interested",
    paid: "Paid and verified quantity",
    price: "Indicative price",
    register: "Register interest",
    memberOrder: "Preorder · member",
    order: "Preorder",
    noPayment: "No payment is requested during the interest phase.",
    memberWindow:
      "The interest target has been reached. Active CTGC members receive priority access.",
    publicWindow: "Public access opens when the priority period ends.",
    memberLogin: "Already an active member? Sign in to check your priority access.",
    login: "Member login",
    name: "Full name",
    email: "Email address",
    quantity: "Quantity",
    paymentNote: "Payment note (optional)",
    send: "Submit",
    close: "Close",
    suggestionTitle: "Suggest an idea",
    suggestionText:
      "A product, kit or limited edition you would like CTGC to create? Share it with the community.",
    idea: "Your idea",
    details: "Description (optional)",
    suggest: "Submit suggestion",
    success: "Your submission has been received.",
    already:
      "You are already registered for this campaign. Your interest is counted.",
    error: "Something went wrong.",
    paymentInfo:
      "Your preorder is recorded without online payment. The CTGC team will contact you with payment instructions. Only paid and verified orders count toward the supplier minimum.",
    deadline: "Deadline",
    priorityUntil: "Priority access ends",
    refresh: "Refresh",
    workflow: "How it works",
    step1: "Register interest — no payment.",
    step2: "The target is reached; active members get priority.",
    step3: "Public preorders and payment instructions open.",
    step4:
      "The supplier order is confirmed once the paid-order minimum is reached.",
    search: "Search products…",
    allCategories: "All categories",
    noResults: "No products match your search.",
    paidTarget: "Supplier target",
    quantityTotal: "Indicative total",
    category: "Category",
    suggestionSent: "Thank you! Your suggestion has been sent to the CTGC team.",
    trackingTitle: "Track my preorder",
    trackingSubtitle:
      "Use the private tracking reference received after placing your preorder.",
    trackingPlaceholder: "Your tracking reference",
    trackingSearch: "Track order",
    trackingLoading: "Looking up your order…",
    trackingNotFound: "Order not found. Please check your reference.",
    trackingPayment: "Payment",
    trackingFulfillment: "Preparation and delivery",
    trackingCreated: "Order placed",
    trackingQuantity: "Quantity",
    trackingTotal: "Total",
    trackingDelivered: "Delivered on",
    trackingCopy: "Copy tracking link",
    trackingCopied: "Tracking link copied.",
    trackingLink: "Your private tracking link",
    trackingPending: "Awaiting payment",
    trackingPaid: "Payment verified",
    trackingCancelled: "Cancelled",
    trackingRefunded: "Refunded",
    notStarted: "Awaiting preparation",
    preparing: "Preparing",
    readyCollection: "Ready for collection",
    delivered: "Delivered",
    fulfillmentCancelled: "Fulfilment cancelled",
    trackingPrivacy:
      "Keep this link private. Anyone with the link can view this order's status.",
    trackingRefresh: "Refresh tracking",
    backToDrops: "Back to Community Drops",
  },
  ar: {
    eyebrow: "CTGC · إصدارات المجتمع",
    title: "من الفكرة إلى الإنتاج.",
    subtitle:
      "إصدارات محدودة تختارها المجموعة. سجّل اهتمامك دون دفع؛ لا تفتح الطلبات المسبقة إلا بعد بلوغ الحد الأدنى للاهتمام.",
    loading: "جارٍ تحميل الحملات…",
    empty: "لا توجد إصدارات متاحة حاليًا.",
    interest: "جمع الاهتمام",
    priority: "أولوية للأعضاء",
    preorder: "الطلبات المسبقة مفتوحة",
    confirmed: "تم تأكيد طلب المورّد",
    production: "قيد الإنتاج",
    ready: "جاهز للتسليم",
    completed: "مكتمل",
    closed: "مغلق",
    target: "المهتمون",
    paid: "الكمية المدفوعة والمؤكدة",
    price: "السعر التقديري",
    register: "سجّل اهتمامك",
    memberOrder: "طلب مسبق · عضو",
    order: "طلب مسبق",
    noPayment: "لا يُطلب أي دفع خلال مرحلة جمع الاهتمام.",
    memberWindow:
      "تم بلوغ هدف الاهتمام. يحصل أعضاء CTGC النشطون على أولوية الوصول.",
    publicWindow: "يفتح الطلب للعموم بعد انتهاء فترة الأولوية.",
    memberLogin: "هل أنت عضو نشط؟ سجّل الدخول للتحقق من أولوية الوصول.",
    login: "دخول الأعضاء",
    name: "الاسم الكامل",
    email: "البريد الإلكتروني",
    quantity: "الكمية",
    paymentNote: "ملاحظة الدفع (اختياري)",
    send: "إرسال",
    close: "إغلاق",
    suggestionTitle: "اقترح فكرة",
    suggestionText:
      "هل لديك منتج أو مجموعة أو إصدار ترغب في رؤيته لدى CTGC؟ شارك فكرتك مع المجتمع.",
    idea: "فكرتك",
    details: "الوصف (اختياري)",
    suggest: "إرسال الاقتراح",
    success: "تم تسجيل طلبك بنجاح.",
    already: "أنت مسجل بالفعل في هذه الحملة، وقد تم احتساب اهتمامك.",
    error: "حدث خطأ.",
    paymentInfo:
      "يتم تسجيل الطلب المسبق دون دفع إلكتروني. سيتواصل معك فريق CTGC لتحديد طريقة الدفع. الطلبات المدفوعة والمؤكدة فقط تُحتسب ضمن الحد الأدنى للمورّد.",
    deadline: "آخر أجل",
    priorityUntil: "نهاية أولوية الوصول",
    refresh: "تحديث",
    workflow: "كيف تعمل العملية",
    step1: "سجّل اهتمامك دون دفع.",
    step2: "يتم بلوغ الهدف ويحصل الأعضاء النشطون على الأولوية.",
    step3: "تفتح الطلبات المسبقة للعموم وتعليمات الدفع.",
    step4: "يتم تأكيد طلب المورّد عند بلوغ الحد الأدنى للطلبات المدفوعة.",
    search: "ابحث عن منتج…",
    allCategories: "كل الفئات",
    noResults: "لا توجد منتجات تطابق البحث.",
    paidTarget: "هدف المورّد",
    quantityTotal: "المبلغ التقديري",
    category: "الفئة",
    suggestionSent: "شكرًا لك! تم إرسال اقتراحك إلى فريق CTGC.",
    trackingTitle: "تتبع طلبي المسبق",
    trackingSubtitle:
      "استخدم مرجع التتبع الخاص الذي تلقيته بعد إرسال طلبك.",
    trackingPlaceholder: "مرجع التتبع",
    trackingSearch: "تتبع الطلب",
    trackingLoading: "جارٍ البحث عن طلبك…",
    trackingNotFound: "لم يتم العثور على الطلب. تحقق من المرجع.",
    trackingPayment: "الدفع",
    trackingFulfillment: "التحضير والتسليم",
    trackingCreated: "تاريخ الطلب",
    trackingQuantity: "الكمية",
    trackingTotal: "المبلغ الإجمالي",
    trackingDelivered: "تاريخ التسليم",
    trackingCopy: "نسخ رابط التتبع",
    trackingCopied: "تم نسخ الرابط.",
    trackingLink: "رابط التتبع الخاص بك",
    trackingPending: "في انتظار الدفع",
    trackingPaid: "تم تأكيد الدفع",
    trackingCancelled: "ملغى",
    trackingRefunded: "تم استرجاع المبلغ",
    notStarted: "في انتظار التحضير",
    preparing: "قيد التحضير",
    readyCollection: "جاهز للاستلام",
    delivered: "تم التسليم",
    fulfillmentCancelled: "تم إلغاء التسليم",
    trackingPrivacy:
      "احتفظ بهذا الرابط بشكل خاص. يمكن لأي شخص يملكه الاطلاع على حالة الطلب.",
    trackingRefresh: "تحديث التتبع",
    backToDrops: "العودة إلى إصدارات المجتمع",
  },
};

function money(value: number) {
  return `${Number(value).toFixed(3)} TND`;
}

function formatDate(value: string | null, language: Language) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat(
    language === "ar" ? "ar-TN" : language === "en" ? "en-GB" : "fr-TN",
    { dateStyle: "medium", timeStyle: "short" },
  ).format(parsed);
}

function statusText(status: string, t: Record<string, string>) {
  if (status === "collecting_interest") return t.interest;
  if (status === "interest_target_reached") return t.priority;
  if (status === "preorder_open") return t.preorder;
  if (status === "order_confirmed") return t.confirmed;
  if (status === "in_production") return t.production;
  if (status === "ready_for_delivery") return t.ready;
  if (status === "completed") return t.completed;
  return t.closed;
}

function paymentLabel(status: string, t: Record<string, string>) {
  if (status === "paid") return t.trackingPaid;
  if (status === "cancelled") return t.trackingCancelled;
  if (status === "refunded") return t.trackingRefunded;
  return t.trackingPending;
}

function fulfillmentLabel(status: string, t: Record<string, string>) {
  if (status === "preparing") return t.preparing;
  if (status === "ready_for_collection") return t.readyCollection;
  if (status === "delivered") return t.delivered;
  if (status === "cancelled") return t.fulfillmentCancelled;
  return t.notStarted;
}

export default function CommunityDropsPage() {
  const { language: rawLanguage, direction } = useLanguage();
  const language = (rawLanguage in copy ? rawLanguage : "fr") as Language;
  const t = copy[language];
  const supabase = useMemo(() => createClient(), []);

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [openForm, setOpenForm] = useState<string | null>(null);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const [trackingInput, setTrackingInput] = useState("");
  const [trackingOrder, setTrackingOrder] = useState<TrackingOrder | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [newTrackingLink, setNewTrackingLink] = useState("");
  const [trackingCopied, setTrackingCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: queryError } = await supabase.rpc(
      "get_public_drop_campaigns",
    );

    if (queryError) {
      setError(true);
      setMessage(queryError.message);
    } else {
      setCampaigns((data?.campaigns ?? []) as Campaign[]);
      setError(false);
      setMessage("");
    }

    setLoading(false);
  }, [supabase]);

  const trackOrder = useCallback(
    async (token: string) => {
      const cleanToken = token.trim();

      if (!cleanToken) {
        setTrackingError(t.trackingNotFound);
        return;
      }

      setTrackingLoading(true);
      setTrackingError("");
      setTrackingOrder(null);

      const { data, error: rpcError } = await supabase.rpc(
        "get_drop_order_tracking",
        { p_tracking_token: cleanToken },
      );

      if (rpcError || !data?.success || !data?.order) {
        setTrackingError(
          rpcError?.message || data?.message || t.trackingNotFound,
        );
      } else {
        setTrackingOrder(data.order as TrackingOrder);
        setTrackingInput(cleanToken);
      }

      setTrackingLoading(false);
    },
    [supabase, t.trackingNotFound],
  );

  useEffect(() => {
    // `load` sets loading/error state before its first `await`. Running it
    // from a microtask (rather than calling it synchronously in the effect
    // body) keeps those updates out of the effect's synchronous render pass.
    void Promise.resolve().then(() => load());
  }, [load]);

  // If the customer opens a private tracking link, load its order.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("track");

    if (token) {
      void Promise.resolve().then(() => {
        setTrackingInput(token);
        void trackOrder(token);
      });
    }
  }, [trackOrder]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(campaigns.map((item) => item.category).filter(Boolean)),
      ).sort(),
    [campaigns],
  );

  const visibleCampaigns = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();

    return campaigns.filter((campaign) => {
      const title =
        `${campaign.title_fr} ${campaign.title_en}`.toLocaleLowerCase();
      const description =
        `${campaign.description_fr ?? ""} ${campaign.description_en ?? ""}`.toLocaleLowerCase();

      const matchesSearch =
        !term || title.includes(term) || description.includes(term);
      const matchesCategory =
        category === "all" || campaign.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [campaigns, category, search]);

  async function handleInterest(
    event: FormEvent<HTMLFormElement>,
    campaign: Campaign,
  ) {
    event.preventDefault();
    setBusy(campaign.id);
    setMessage("");
    setError(false);

    const formData = new FormData(event.currentTarget);

    const { data, error: rpcError } = await supabase.rpc(
      "submit_drop_interest",
      {
        p_campaign_id: campaign.id,
        p_full_name: String(formData.get("full_name") ?? ""),
        p_email: String(formData.get("email") ?? ""),
      },
    );

    setBusy(null);

    if (rpcError || !data?.success) {
      setError(true);
      setMessage(rpcError?.message ?? data?.message ?? t.error);
      return;
    }

    setMessage(data.already_registered ? t.already : t.success);
    setOpenForm(null);
    await load();
  }

  async function handlePreorder(
    event: FormEvent<HTMLFormElement>,
    campaign: Campaign,
  ) {
    event.preventDefault();
    setBusy(campaign.id);
    setMessage("");
    setError(false);
    setNewTrackingLink("");
    setTrackingOrder(null);

    const formData = new FormData(event.currentTarget);

    const { data, error: rpcError } = await supabase.rpc(
      "submit_drop_preorder",
      {
        p_campaign_id: campaign.id,
        p_full_name: String(formData.get("full_name") ?? ""),
        p_email: String(formData.get("email") ?? ""),
        p_quantity: Number(formData.get("quantity")),
        p_payment_method: "manual",
        p_payment_reference: "",
        p_payment_note: String(formData.get("payment_note") ?? ""),
      },
    );

    setBusy(null);

    if (rpcError || !data?.success) {
      setError(true);
      setMessage(rpcError?.message ?? data?.message ?? t.error);
      return;
    }

    if (data.tracking_token) {
      const url = new URL(window.location.href);
      url.searchParams.set("track", data.tracking_token);
      setNewTrackingLink(url.toString());
      setTrackingInput(data.tracking_token);
    }

    setMessage(`${t.success} ${t.paymentInfo}`);
    setOpenForm(null);
    await load();
  }

  async function handleSuggestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("suggestion");
    setMessage("");
    setError(false);

    const form = event.currentTarget;
    const formData = new FormData(form);

    const { data, error: rpcError } = await supabase.rpc(
      "submit_drop_suggestion",
      {
        p_title: String(formData.get("title") ?? ""),
        p_description: String(formData.get("description") ?? ""),
        p_suggested_by: String(formData.get("suggested_by") ?? ""),
        p_email: String(formData.get("email") ?? ""),
      },
    );

    setBusy(null);

    if (rpcError || !data?.success) {
      setError(true);
      setMessage(rpcError?.message ?? data?.message ?? t.error);
      return;
    }

    setMessage(t.suggestionSent);
    setSuggestionOpen(false);
    form.reset();
  }

  async function copyTrackingLink() {
    if (!newTrackingLink) return;

    try {
      await navigator.clipboard.writeText(newTrackingLink);
      setTrackingCopied(true);
    } catch {
      setTrackingCopied(false);
    }
  }

  async function handleTrackingSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await trackOrder(trackingInput);
  }

  return (
    <main dir={direction} className="min-h-screen bg-[#f7f8fa] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="font-extrabold tracking-wide text-[#102849]">
            CTGC
          </Link>
          <nav className="flex items-center gap-4 text-sm font-semibold text-slate-600">
            <Link href="/" className="hover:text-[#b58a32]">
              Home
            </Link>
            <Link href="/auth/login" className="hover:text-[#b58a32]">
              {t.login}
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#102849] text-white">
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -right-8 -top-16 h-64 w-64 rounded-full border border-[#d6ad55]/30" />

        <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
          <p className="text-xs font-bold tracking-[0.24em] text-[#e2c47d]">
            {t.eyebrow}
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
            {t.title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-200 sm:text-lg">
            {t.subtitle}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#drops"
              className="inline-flex items-center gap-2 rounded-lg bg-[#d6ad55] px-5 py-3 text-sm font-bold text-[#102849]"
            >
              Explore drops <ArrowRight size={16} />
            </a>
            <button
              onClick={() => setSuggestionOpen(true)}
              className="rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold hover:bg-white/10"
            >
              {t.suggestionTitle}
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-5 py-8 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
        {[
          { icon: Sparkles, text: t.step1 },
          { icon: Users, text: t.step2 },
          { icon: Package, text: t.step3 },
          { icon: CheckCircle2, text: t.step4 },
        ].map((item, index) => {
          const Icon = item.icon;

          return (
            <div
              key={index}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <Icon className="text-[#b58a32]" size={20} />
              <p className="mt-3 text-sm font-medium leading-6">{item.text}</p>
            </div>
          );
        })}
      </section>

      {/* CUSTOMER ORDER TRACKING */}
      <section
        id="order-tracking"
        className="mx-auto max-w-7xl scroll-mt-6 px-5 pb-12 sm:px-8"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#f5edda] p-3 text-[#805d19]">
              <Truck size={23} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#102849]">
                {t.trackingTitle}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {t.trackingSubtitle}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleTrackingSubmit}
            className="mt-5 flex flex-col gap-3 sm:flex-row"
          >
            <input
              value={trackingInput}
              onChange={(event) => setTrackingInput(event.target.value)}
              placeholder={t.trackingPlaceholder}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-[#b58a32]"
            />
            <button
              disabled={trackingLoading || !trackingInput.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#102849] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {trackingLoading ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Search size={16} />
              )}
              {t.trackingSearch}
            </button>
          </form>

          {trackingError && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              {trackingError}
            </p>
          )}

          {trackingLoading && (
            <p className="mt-5 text-sm text-slate-500">
              {t.trackingLoading}
            </p>
          )}

          {trackingOrder && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#b58a32]">
                    CTGC · COMMUNITY DROPS
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-[#102849]">
                    {trackingOrder.product_title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {t.trackingCreated}:{" "}
                    {formatDate(trackingOrder.created_at, language)}
                  </p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                  #{trackingOrder.order_id.slice(0, 8).toUpperCase()}
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <p className="text-xs text-slate-500">{t.trackingQuantity}</p>
                  <p className="mt-1 text-lg font-bold text-[#102849]">
                    {trackingOrder.quantity}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <p className="text-xs text-slate-500">{t.trackingTotal}</p>
                  <p className="mt-1 text-lg font-bold text-[#102849]">
                    {money(trackingOrder.total_tnd)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <p className="text-xs text-slate-500">
                    {t.trackingPayment}
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#102849]">
                    {paymentLabel(trackingOrder.payment_status, t)}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <h4 className="flex items-center gap-2 font-bold text-[#102849]">
                  <Package size={17} />
                  {t.trackingFulfillment}
                </h4>

                <div className="mt-4 flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      trackingOrder.fulfillment_status === "delivered"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-[#f5edda] text-[#805d19]"
                    }`}
                  >
                    {trackingOrder.fulfillment_status === "delivered" ? (
                      <CheckCircle2 size={20} />
                    ) : (
                      <Clock3 size={20} />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-[#102849]">
                      {fulfillmentLabel(trackingOrder.fulfillment_status, t)}
                    </p>
                    {trackingOrder.fulfillment_status === "delivered" &&
                      trackingOrder.fulfilled_at && (
                        <p className="mt-1 text-xs text-slate-500">
                          {t.trackingDelivered}:{" "}
                          {formatDate(trackingOrder.fulfilled_at, language)}
                        </p>
                      )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-1">
                  {[
                    "not_started",
                    "preparing",
                    "ready_for_collection",
                    "delivered",
                  ].map((step, index) => {
                    const order = [
                      "not_started",
                      "preparing",
                      "ready_for_collection",
                      "delivered",
                    ];
                    const current = order.indexOf(
                      trackingOrder.fulfillment_status,
                    );
                    const active =
                      current >= index &&
                      trackingOrder.fulfillment_status !== "cancelled";

                    return (
                      <div key={step}>
                        <div
                          className={`h-1.5 rounded-full ${
                            active ? "bg-[#d6ad55]" : "bg-slate-200"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void trackOrder(trackingInput)}
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#102849] hover:text-[#b58a32]"
              >
                <RefreshCw size={14} />
                {t.trackingRefresh}
              </button>
            </div>
          )}

          <p className="mt-4 text-xs leading-5 text-slate-500">
            <ShieldCheck size={13} className="mr-1 inline" />
            {t.trackingPrivacy}
          </p>
        </div>
      </section>

      {/* CAMPAIGNS */}
      <section
        id="drops"
        className="mx-auto max-w-7xl px-5 pb-16 sm:px-8"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#b58a32]">
              LIMITED EDITIONS
            </p>
            <h2 className="mt-2 text-3xl font-bold text-[#102849]">
              Community Drops
            </h2>
          </div>

          <button
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            {t.refresh}
          </button>
        </div>

        <div className="mb-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_auto]">
          <label className="relative block">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t.search}
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#b58a32]"
            />
          </label>

          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="min-w-48 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
          >
            <option value="all">{t.allCategories}</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {message && (
          <div
            role="status"
            className={`mb-5 rounded-lg border p-4 text-sm ${
              error
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {message}
          </div>
        )}

        {newTrackingLink && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex items-center gap-2 font-bold text-emerald-900">
              <CheckCircle2 size={19} />
              {t.trackingLink}
            </div>
            <p className="mt-2 text-sm text-emerald-800">
              {t.trackingPrivacy}
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={newTrackingLink}
                className="min-w-0 flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-2.5 text-xs text-slate-700"
              />
              <button
                type="button"
                onClick={() => void copyTrackingLink()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#102849] px-4 py-2.5 text-sm font-bold text-white"
              >
                <Copy size={15} />
                {trackingCopied ? t.trackingCopied : t.trackingCopy}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                void trackOrder(trackingInput);
                document
                  .getElementById("order-tracking")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className="mt-3 text-sm font-bold text-[#102849] underline"
            >
              {t.trackingTitle}
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border bg-white p-12 text-center text-slate-500">
            {t.loading}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
            {t.empty}
          </div>
        ) : visibleCampaigns.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
            {t.noResults}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {visibleCampaigns.map((campaign) => {
              const title =
                language === "en" ? campaign.title_en : campaign.title_fr;
              const description =
                language === "en"
                  ? campaign.description_en
                  : campaign.description_fr;

              const isInterest = campaign.status === "collecting_interest";
              const isPriority =
                campaign.status === "interest_target_reached";

              const canPreorder =
                campaign.status === "preorder_open" ||
                (isPriority && campaign.member_priority_access === true);

              const interestProgress = Math.min(
                100,
                Math.round(
                  (campaign.interest_count /
                    Math.max(1, campaign.interest_target)) *
                    100,
                ),
              );

              const paidProgress = Math.min(
                100,
                Math.round(
                  (campaign.paid_quantity /
                    Math.max(1, campaign.paid_order_target)) *
                    100,
                ),
              );

              const canShowForm = isInterest || canPreorder;

              return (
                <article
                  key={campaign.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  {campaign.image_url ? (
                    <div className="relative aspect-[16/9] bg-slate-100">
                      <Image
                        src={campaign.image_url}
                        alt={title}
                        fill
                        loading="lazy"
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-[#102849] to-[#1e416c]">
                      <Package className="text-[#d6ad55]" size={52} />
                    </div>
                  )}

                  <div className="space-y-4 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#f5edda] px-3 py-1 text-xs font-bold text-[#805d19]">
                        {statusText(campaign.status, t)}
                      </span>
                      <span className="text-sm font-bold text-[#102849]">
                        {money(campaign.price_tnd)}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-[#102849]">
                        {title}
                      </h3>
                      {description && (
                        <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
                          {description}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-slate-400">
                        {t.category}: {campaign.category}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-medium text-slate-600">
                          <span>{t.target}</span>
                          <span>
                            {campaign.interest_count} /{" "}
                            {campaign.interest_target}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#d6ad55] transition-all"
                            style={{ width: `${interestProgress}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex justify-between text-xs font-medium text-slate-600">
                          <span>{t.paid}</span>
                          <span>
                            {campaign.paid_quantity} /{" "}
                            {campaign.paid_order_target}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-all"
                            style={{ width: `${paidProgress}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {isInterest && (
                      <p className="rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-900">
                        {t.noPayment}
                      </p>
                    )}

                    {isPriority && (
                      <div className="space-y-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-950">
                        <p className="flex items-start gap-2">
                          <ShieldCheck
                            size={15}
                            className="mt-0.5 shrink-0"
                          />
                          {t.memberWindow}
                        </p>
                        <p>{t.publicWindow}</p>
                        {campaign.priority_until && (
                          <p className="flex items-center gap-1">
                            <Clock3 size={13} />
                            {t.priorityUntil}:{" "}
                            {formatDate(campaign.priority_until, language)}
                          </p>
                        )}
                        {!campaign.member_priority_access && (
                          <div className="border-t border-amber-200 pt-2">
                            <p>{t.memberLogin}</p>
                            <a
                              href="/auth/login"
                              className="mt-2 inline-flex items-center gap-1 font-bold underline"
                            >
                              {t.login} <ArrowRight size={13} />
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {campaign.status === "preorder_open" && (
                      <p className="rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-900">
                        {t.paymentInfo}
                      </p>
                    )}

                    {campaign.preorder_deadline && (
                      <p className="text-xs text-slate-500">
                        {t.deadline}:{" "}
                        {formatDate(campaign.preorder_deadline, language)}
                      </p>
                    )}

                    {canShowForm && (
                      <button
                        onClick={() => {
                          setOpenForm(
                            openForm === campaign.id ? null : campaign.id,
                          );
                          setMessage("");
                        }}
                        className="w-full rounded-lg bg-[#102849] px-4 py-3 text-sm font-bold text-white hover:bg-[#1a3c65]"
                      >
                        {isInterest
                          ? t.register
                          : isPriority
                            ? t.memberOrder
                            : t.order}
                      </button>
                    )}

                    {openForm === campaign.id && canShowForm && (
                      <form
                        onSubmit={(event) =>
                          isInterest
                            ? handleInterest(event, campaign)
                            : handlePreorder(event, campaign)
                        }
                        className="space-y-3 border-t pt-4"
                      >
                        <input
                          name="full_name"
                          required
                          minLength={2}
                          maxLength={160}
                          autoComplete="name"
                          placeholder={t.name}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                        />

                        <input
                          name="email"
                          required
                          type="email"
                          maxLength={254}
                          autoComplete="email"
                          placeholder={t.email}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                        />

                        {canPreorder && (
                          <>
                            <label className="block text-xs font-medium text-slate-600">
                              {t.quantity}
                              <input
                                name="quantity"
                                type="number"
                                min="1"
                                max="50"
                                defaultValue="1"
                                required
                                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                              />
                            </label>

                            <textarea
                              name="payment_note"
                              rows={2}
                              maxLength={1000}
                              placeholder={t.paymentNote}
                              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                            />

                            <p className="text-xs text-slate-500">
                              {t.quantityTotal}: {money(campaign.price_tnd)} ×
                              quantity. No online payment is collected here.
                            </p>
                          </>
                        )}

                        <div className="flex gap-2">
                          <button
                            disabled={busy === campaign.id}
                            className="flex-1 rounded-lg bg-[#d6ad55] px-4 py-2.5 text-sm font-bold text-[#102849] disabled:opacity-50"
                          >
                            {busy === campaign.id ? "…" : t.send}
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenForm(null)}
                            className="rounded-lg border px-4 py-2.5 text-sm"
                          >
                            {t.close}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SUGGESTIONS */}
      <section className="bg-[#102849] px-5 py-14 text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">
              COMMUNITY-LED
            </p>
            <h2 className="mt-2 text-2xl font-bold">{t.suggestionTitle}</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
              {t.suggestionText}
            </p>
          </div>
          <button
            onClick={() => setSuggestionOpen(true)}
            className="w-fit rounded-lg bg-[#d6ad55] px-5 py-3 text-sm font-bold text-[#102849]"
          >
            {t.suggest}
          </button>
        </div>
      </section>

      {suggestionOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
        >
          <form
            onSubmit={handleSuggestion}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 text-slate-900 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="drop-suggestion-title"
          >
            <div className="flex items-center justify-between">
              <h3
                id="drop-suggestion-title"
                className="text-xl font-bold"
              >
                {t.suggestionTitle}
              </h3>
              <button
                type="button"
                onClick={() => setSuggestionOpen(false)}
                className="text-sm text-slate-500"
              >
                {t.close}
              </button>
            </div>

            <p className="text-sm text-slate-600">{t.suggestionText}</p>

            <input
              name="title"
              required
              minLength={3}
              maxLength={160}
              placeholder={t.idea}
              className="w-full rounded-lg border px-3 py-2.5 text-sm"
            />

            <textarea
              name="description"
              rows={3}
              maxLength={2000}
              placeholder={t.details}
              className="w-full rounded-lg border px-3 py-2.5 text-sm"
            />

            <input
              name="suggested_by"
              required
              minLength={2}
              maxLength={160}
              placeholder={t.name}
              className="w-full rounded-lg border px-3 py-2.5 text-sm"
            />

            <input
              name="email"
              required
              type="email"
              maxLength={254}
              placeholder={t.email}
              className="w-full rounded-lg border px-3 py-2.5 text-sm"
            />

            <button
              disabled={busy === "suggestion"}
              className="w-full rounded-lg bg-[#102849] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {busy === "suggestion" ? "…" : t.suggest}
            </button>
          </form>
        </div>
      )}

      <footer className="border-t border-slate-200 bg-white px-5 py-6 text-center text-xs text-slate-500">
        <a href="#drops" className="font-semibold text-[#102849]">
          {t.backToDrops}
        </a>
      </footer>
    </main>
  );
}
