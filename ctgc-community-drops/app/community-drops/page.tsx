"use client";

import Image from "next/image";
import Link from "next/link";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/i18n/language-provider";
import { ArrowRight, CheckCircle2, Package, RefreshCw, Sparkles, Users } from "lucide-react";

type Campaign = {
  id: string; status: string; price_tnd: number; interest_target: number;
  paid_order_target: number; member_priority_hours: number; priority_until: string | null;
  preorder_deadline: string | null; interest_count: number; paid_quantity: number;
  title_fr: string; title_en: string; description_fr: string | null; description_en: string | null;
  image_url: string | null; category: string;
};

const copy = {
  fr: {
    eyebrow: "CTGC · COMMUNITY DROPS", title: "Des idées à la production.", subtitle: "Des éditions choisies par la communauté. Exprimez votre intérêt sans paiement : les précommandes ne s'ouvrent qu'après avoir atteint le seuil minimum.",
    loading: "Chargement des campagnes…", empty: "Aucun drop disponible pour le moment.", interest: "Collecte d'intérêt", priority: "Accès prioritaire membres", preorder: "Précommandes ouvertes", production: "En production", completed: "Terminé", expired: "Clôturé",
    target: "Intérêts", paid: "Quantité payée", price: "Prix indicatif", register: "Je suis intéressé(e)", order: "Précommander", targetReached: "Seuil d'intérêt atteint", noPayment: "Aucun paiement n'est demandé pendant la collecte d'intérêt.", memberWindow: "Les membres CTGC actifs bénéficient d'un accès prioritaire.", publicWindow: "L'accès public ouvrira à la fin de la période prioritaire.", name: "Nom complet", email: "Adresse e-mail", quantity: "Quantité", send: "Envoyer", close: "Fermer", suggestionTitle: "Proposer une idée", suggestionText: "Un produit, un kit ou une édition que vous aimeriez voir chez CTGC ?", idea: "Votre idée", details: "Description (facultatif)", suggest: "Soumettre l'idée", success: "Votre demande a bien été enregistrée.", error: "Une erreur est survenue.", paymentInfo: "Votre précommande sera enregistrée. L'équipe CTGC vous contactera pour les modalités de paiement. Seules les commandes payées et vérifiées comptent dans le minimum fournisseur.", deadline: "Date limite", refresh: "Actualiser", workflow: "Comment ça marche", step1: "Exprimez votre intérêt — sans paiement.", step2: "Le seuil minimum est atteint ; les membres actifs ont la priorité.", step3: "Les précommandes et paiements sont ouverts.", step4: "La commande fournisseur est confirmée lorsque le minimum de commandes payées est atteint.",
  },
  en: {
    eyebrow: "CTGC · COMMUNITY DROPS", title: "From ideas to production.", subtitle: "Community-selected limited editions. Register your interest with no payment; preorders open only after the minimum interest target is reached.",
    loading: "Loading campaigns…", empty: "No drops are available yet.", interest: "Interest collection", priority: "Member priority access", preorder: "Preorders open", production: "In production", completed: "Completed", expired: "Closed",
    target: "Interested", paid: "Paid quantity", price: "Indicative price", register: "Register interest", order: "Preorder", targetReached: "Interest target reached", noPayment: "No payment is requested during the interest phase.", memberWindow: "Active CTGC members receive priority access.", publicWindow: "Public access opens when the priority period ends.", name: "Full name", email: "Email address", quantity: "Quantity", send: "Submit", close: "Close", suggestionTitle: "Suggest an idea", suggestionText: "A product, kit or limited edition you would like CTGC to create?", idea: "Your idea", details: "Description (optional)", suggest: "Submit suggestion", success: "Your submission has been received.", error: "Something went wrong.", paymentInfo: "Your preorder will be recorded. The CTGC team will contact you with payment instructions. Only paid and verified orders count toward the supplier minimum.", deadline: "Deadline", refresh: "Refresh", workflow: "How it works", step1: "Register interest — no payment.", step2: "The target is reached; active members get priority.", step3: "Preorders and payment open.", step4: "The supplier order is confirmed once the paid-order minimum is reached.",
  },
  ar: {
    eyebrow: "CTGC · إصدارات المجتمع", title: "من الفكرة إلى الإنتاج.", subtitle: "إصدارات محدودة تختارها المجموعة. سجّل اهتمامك دون دفع؛ لا تفتح الطلبات المسبقة إلا بعد بلوغ الحد الأدنى للاهتمام.",
    loading: "جارٍ تحميل الحملات…", empty: "لا توجد إصدارات متاحة حاليًا.", interest: "جمع الاهتمام", priority: "أولوية للأعضاء", preorder: "الطلبات المسبقة مفتوحة", production: "قيد الإنتاج", completed: "مكتمل", expired: "مغلق",
    target: "المهتمون", paid: "الكمية المدفوعة", price: "السعر التقديري", register: "سجّل اهتمامك", order: "طلب مسبق", targetReached: "تم بلوغ هدف الاهتمام", noPayment: "لا يُطلب أي دفع خلال مرحلة جمع الاهتمام.", memberWindow: "يحصل أعضاء CTGC النشطون على أولوية الوصول.", publicWindow: "يفتح الطلب للعموم بعد انتهاء فترة الأولوية.", name: "الاسم الكامل", email: "البريد الإلكتروني", quantity: "الكمية", send: "إرسال", close: "إغلاق", suggestionTitle: "اقترح فكرة", suggestionText: "هل لديك منتج أو مجموعة أو إصدار ترغب في رؤيته لدى CTGC؟", idea: "فكرتك", details: "الوصف (اختياري)", suggest: "إرسال الاقتراح", success: "تم تسجيل طلبك بنجاح.", error: "حدث خطأ.", paymentInfo: "سيتم تسجيل طلبك المسبق. سيتواصل معك فريق CTGC لتحديد طريقة الدفع. الطلبات المدفوعة والمؤكدة فقط تُحتسب ضمن الحد الأدنى للمورّد.", deadline: "آخر أجل", refresh: "تحديث", workflow: "كيف تعمل العملية", step1: "سجّل اهتمامك دون دفع.", step2: "يتم بلوغ الهدف ويحصل الأعضاء النشطون على الأولوية.", step3: "تفتح الطلبات المسبقة والدفع.", step4: "يتم تأكيد طلب المورّد عند بلوغ الحد الأدنى للطلبات المدفوعة.",
  },
};

function money(value: number) { return `${Number(value).toFixed(3)} TND`; }
function date(value: string | null, language: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(language === "ar" ? "ar-TN" : language === "en" ? "en-GB" : "fr-TN", { dateStyle: "medium" }).format(new Date(value));
}

export default function CommunityDropsPage() {
  const { language, direction } = useLanguage();
  const t = copy[language];
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [openForm, setOpenForm] = useState<string | null>(null);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const supabase = useMemo(() => createClient(), []);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: queryError } = await supabase.rpc("get_public_drop_campaigns");
    if (queryError) { setError(true); setMessage(queryError.message); }
    else { setCampaigns((data?.campaigns ?? []) as Campaign[]); setError(false); setMessage(""); }
    setLoading(false);
  }, [supabase]);
  useEffect(() => {
    // `load` sets loading/error state before its first `await`. Running it
    // from a microtask keeps those updates out of the effect's synchronous
    // render pass.
    void Promise.resolve().then(() => load());
  }, [load]);

  async function handleInterest(event: FormEvent<HTMLFormElement>, campaign: Campaign) {
    event.preventDefault(); setBusy(campaign.id); setMessage(""); setError(false);
    const data = new FormData(event.currentTarget);
    const { data: result, error: rpcError } = await supabase.rpc("submit_drop_interest", {
      p_campaign_id: campaign.id, p_full_name: String(data.get("full_name")), p_email: String(data.get("email")),
    });
    setBusy(null);
    if (rpcError || !result?.success) { setError(true); setMessage(rpcError?.message ?? result?.message ?? t.error); return; }
    setMessage(t.success); setOpenForm(null); await load();
  }

  async function handlePreorder(event: FormEvent<HTMLFormElement>, campaign: Campaign) {
    event.preventDefault(); setBusy(campaign.id); setMessage(""); setError(false);
    const data = new FormData(event.currentTarget);
    const { data: result, error: rpcError } = await supabase.rpc("submit_drop_preorder", {
      p_campaign_id: campaign.id, p_full_name: String(data.get("full_name")), p_email: String(data.get("email")),
      p_quantity: Number(data.get("quantity")), p_payment_method: "manual",
      p_payment_reference: String(data.get("payment_reference") ?? ""), p_payment_note: String(data.get("payment_note") ?? ""),
    });
    setBusy(null);
    if (rpcError || !result?.success) { setError(true); setMessage(rpcError?.message ?? result?.message ?? t.error); return; }
    setMessage(`${t.success} ${t.paymentInfo}`); setOpenForm(null); await load();
  }

  async function handleSuggestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy("suggestion"); setMessage(""); setError(false);
    const form = event.currentTarget;
    const data = new FormData(form);
    const { data: result, error: rpcError } = await supabase.rpc("submit_drop_suggestion", {
      p_title: String(data.get("title")), p_description: String(data.get("description")),
      p_suggested_by: String(data.get("suggested_by")), p_email: String(data.get("email")),
    });
    setBusy(null);
    if (rpcError || !result?.success) { setError(true); setMessage(rpcError?.message ?? result?.message ?? t.error); return; }
    setMessage(t.success); setSuggestionOpen(false); form.reset();
  }

  function statusLabel(status: string) {
    if (status === "collecting_interest") return t.interest;
    if (status === "interest_target_reached") return t.priority;
    if (status === "preorder_open") return t.preorder;
    if (["order_confirmed", "in_production", "ready_for_delivery"].includes(status)) return t.production;
    if (status === "completed") return t.completed;
    return t.expired;
  }

  return (
    <main dir={direction} className="min-h-screen bg-[#f7f8fa] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="font-extrabold tracking-wide text-[#102849]">CTGC</Link>
          <div className="flex items-center gap-4 text-sm font-semibold text-slate-600">
            <Link href="/" className="hover:text-[#b58a32]">Home</Link>
            <Link href="/auth/login" className="hover:text-[#b58a32]">Member login</Link>
          </div>
        </div>
      </header>
      <section className="relative overflow-hidden bg-[#102849] text-white">
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -right-8 -top-16 h-64 w-64 rounded-full border border-[#d6ad55]/30" />
        <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
          <p className="text-xs font-bold tracking-[0.24em] text-[#e2c47d]">{t.eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">{t.title}</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-200 sm:text-lg">{t.subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#drops" className="inline-flex items-center gap-2 rounded-lg bg-[#d6ad55] px-5 py-3 text-sm font-bold text-[#102849]">Explore drops <ArrowRight size={16} /></a>
            <button onClick={() => setSuggestionOpen(true)} className="rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold hover:bg-white/10">{t.suggestionTitle}</button>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-5 py-8 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
        {[{icon:Sparkles,text:t.step1},{icon:Users,text:t.step2},{icon:Package,text:t.step3},{icon:CheckCircle2,text:t.step4}].map((item,index)=>{
          const Icon=item.icon; return <div key={index} className="rounded-xl border border-slate-200 bg-white p-4"><Icon className="text-[#b58a32]" size={20}/><p className="mt-3 text-sm font-medium leading-6">{item.text}</p></div>;
        })}
      </section>

      <section id="drops" className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-bold tracking-[0.2em] text-[#b58a32]">LIMITED EDITIONS</p><h2 className="mt-2 text-3xl font-bold text-[#102849]">Community Drops</h2></div>
          <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"><RefreshCw size={15}/>{t.refresh}</button>
        </div>
        {message && <div className={`mb-5 rounded-lg border p-4 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{message}</div>}
        {loading ? <div className="rounded-xl border bg-white p-12 text-center text-slate-500">{t.loading}</div> : campaigns.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">{t.empty}</div> :
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{campaigns.map((campaign)=>{
            const title=language === "en" ? campaign.title_en : campaign.title_fr;
            const description=language === "en" ? campaign.description_en : campaign.description_fr;
            const isInterest=campaign.status === "collecting_interest";
            const isPreorder=["interest_target_reached","preorder_open"].includes(campaign.status);
            const progress=Math.min(100,Math.round((campaign.interest_count/Math.max(1,campaign.interest_target))*100));
            return <article key={campaign.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {campaign.image_url ? <div className="relative aspect-[16/9] bg-slate-100"><Image src={campaign.image_url} alt={title} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" /></div> : <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-[#102849] to-[#1e416c]"><Package className="text-[#d6ad55]" size={52}/></div>}
              <div className="space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-[#f5edda] px-3 py-1 text-xs font-bold text-[#805d19]">{statusLabel(campaign.status)}</span><span className="text-sm font-bold text-[#102849]">{money(campaign.price_tnd)}</span></div>
                <div><h3 className="text-xl font-bold text-[#102849]">{title}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{description}</p></div>
                <div className="space-y-2"><div className="flex justify-between text-xs font-medium text-slate-600"><span>{t.target}</span><span>{campaign.interest_count} / {campaign.interest_target}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#d6ad55]" style={{width:`${progress}%`}}/></div><div className="flex justify-between text-xs text-slate-500"><span>{progress}%</span><span>{t.paid}: {campaign.paid_quantity} / {campaign.paid_order_target}</span></div></div>
                {isInterest && <p className="rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-900">{t.noPayment}</p>}
                {campaign.status === "interest_target_reached" && <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">{t.memberWindow} {t.publicWindow} {campaign.priority_until ? `(${date(campaign.priority_until,language)})` : ""}</p>}
                {campaign.status === "preorder_open" && <p className="rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-900">{t.paymentInfo}</p>}
                {campaign.preorder_deadline && <p className="text-xs text-slate-500">{t.deadline}: {date(campaign.preorder_deadline,language)}</p>}
                {(isInterest || isPreorder) && <button onClick={()=>{setOpenForm(openForm===campaign.id?null:campaign.id);setMessage("");}} className="w-full rounded-lg bg-[#102849] px-4 py-3 text-sm font-bold text-white hover:bg-[#1a3c65]">{isInterest?t.register:t.order}</button>}
                {openForm===campaign.id && <form onSubmit={(event)=>isInterest?handleInterest(event,campaign):handlePreorder(event,campaign)} className="space-y-3 border-t pt-4">
                  <input name="full_name" required minLength={2} placeholder={t.name} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"/>
                  <input name="email" required type="email" placeholder={t.email} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"/>
                  {isPreorder && <><label className="block text-xs font-medium text-slate-600">{t.quantity}<input name="quantity" type="number" min="1" max="50" defaultValue="1" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"/></label><textarea name="payment_note" rows={2} placeholder="Payment note (optional)" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"/></>}
                  <div className="flex gap-2"><button disabled={busy===campaign.id} className="flex-1 rounded-lg bg-[#d6ad55] px-4 py-2.5 text-sm font-bold text-[#102849] disabled:opacity-50">{busy===campaign.id?"…":t.send}</button><button type="button" onClick={()=>setOpenForm(null)} className="rounded-lg border px-4 py-2.5 text-sm">{t.close}</button></div>
                </form>}
              </div>
            </article>;
          })}</div>}
      </section>

      <section className="bg-[#102849] px-5 py-14 text-white sm:px-8"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 md:flex-row md:items-center"><div><p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">COMMUNITY-LED</p><h2 className="mt-2 text-2xl font-bold">{t.suggestionTitle}</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">{t.suggestionText}</p></div><button onClick={()=>setSuggestionOpen(true)} className="w-fit rounded-lg bg-[#d6ad55] px-5 py-3 text-sm font-bold text-[#102849]">{t.suggest}</button></div></section>

      {suggestionOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><form onSubmit={handleSuggestion} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 text-slate-900 shadow-2xl"><div className="flex items-center justify-between"><h3 className="text-xl font-bold">{t.suggestionTitle}</h3><button type="button" onClick={()=>setSuggestionOpen(false)} className="text-sm text-slate-500">{t.close}</button></div><p className="text-sm text-slate-600">{t.suggestionText}</p><input name="title" required minLength={3} maxLength={160} placeholder={t.idea} className="w-full rounded-lg border px-3 py-2.5 text-sm"/><textarea name="description" rows={3} placeholder={t.details} className="w-full rounded-lg border px-3 py-2.5 text-sm"/><input name="suggested_by" required minLength={2} placeholder={t.name} className="w-full rounded-lg border px-3 py-2.5 text-sm"/><input name="email" required type="email" placeholder={t.email} className="w-full rounded-lg border px-3 py-2.5 text-sm"/><button disabled={busy==="suggestion"} className="w-full rounded-lg bg-[#102849] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{busy==="suggestion"?"…":t.suggest}</button></form></div>}
    </main>
  );
}
