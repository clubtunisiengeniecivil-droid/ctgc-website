
"use client";

import { useMemo, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/i18n/language-provider";

type Language = "fr" | "en" | "ar";

type Props = {
  campaignId: string;
  onSuccess?: () => void;
};

const translations = {
  fr: {
    title: "Soutenir cette campagne",
    name: "Nom complet",
    email: "Adresse e-mail (facultatif)",
    donorType: "Type de donateur",
    individual: "Particulier",
    company: "Entreprise",
    amount: "Montant du don (TND)",
    payment: "Mode de paiement",
    manual: "À convenir avec le CTGC",
    bank: "Virement bancaire",
    cash: "Espèces",
    online: "Paiement en ligne",
    other: "Autre",
    anonymous: "Afficher mon don de manière anonyme",
    hideAmount: "Ne pas afficher le montant de mon don",
    message: "Message (facultatif)",
    submit: "Envoyer mon engagement",
    submitting: "Envoi en cours...",
    success: "Votre engagement a été enregistré. Votre don est en attente de vérification par le CTGC.",
    error: "Impossible d'envoyer votre don. Veuillez réessayer.",
    required: "Veuillez remplir les champs obligatoires.",
    pending: "Aucun paiement en ligne n'est effectué par ce formulaire. L'équipe CTGC vous communiquera les modalités de paiement et vérifiera votre contribution.",
  },
  en: {
    title: "Support this campaign",
    name: "Full name",
    email: "Email address (optional)",
    donorType: "Donor type",
    individual: "Individual",
    company: "Company",
    amount: "Donation amount (TND)",
    payment: "Payment method",
    manual: "To be arranged with CTGC",
    bank: "Bank transfer",
    cash: "Cash",
    online: "Online payment",
    other: "Other",
    anonymous: "Display my donation anonymously",
    hideAmount: "Hide my donation amount",
    message: "Message (optional)",
    submit: "Submit my donation",
    submitting: "Submitting...",
    success: "Your donation submission has been received. It is awaiting verification by CTGC.",
    error: "Unable to submit your donation. Please try again.",
    required: "Please complete all required fields.",
    pending: "This form does not process online payments. The CTGC team will provide payment instructions and verify your contribution.",
  },
  ar: {
    title: "ساهم في هذه الحملة",
    name: "الاسم الكامل",
    email: "البريد الإلكتروني (اختياري)",
    donorType: "نوع المتبرع",
    individual: "فرد",
    company: "شركة",
    amount: "مبلغ التبرع (دينار تونسي)",
    payment: "طريقة الدفع",
    manual: "يتم الاتفاق مع CTGC",
    bank: "تحويل بنكي",
    cash: "نقداً",
    online: "دفع إلكتروني",
    other: "أخرى",
    anonymous: "إظهار تبرعي بشكل مجهول",
    hideAmount: "إخفاء مبلغ التبرع",
    message: "رسالة (اختياري)",
    submit: "إرسال التبرع",
    submitting: "جارٍ الإرسال...",
    success: "تم تسجيل طلب تبرعك وهو في انتظار التحقق من CTGC.",
    error: "تعذر إرسال التبرع. يرجى المحاولة مرة أخرى.",
    required: "يرجى ملء الحقول المطلوبة.",
    pending: "هذا النموذج لا يعالج الدفع الإلكتروني. سيتواصل معك فريق CTGC لتوضيح طرق الدفع والتحقق من مساهمتك.",
  },
} satisfies Record<Language, Record<string, string>>;

export default function DonationSubmissionForm({
  campaignId,
  onSuccess,
}: Props) {
  const { language: currentLanguage, direction } = useLanguage();
  const language = (
    ["fr", "en", "ar"].includes(currentLanguage)
      ? currentLanguage
      : "fr"
  ) as Language;

  const t = translations[language];
  const supabase = useMemo(() => createClient(), []);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [donorType, setDonorType] = useState<"individual" | "company">("individual");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("manual");
  const [anonymous, setAnonymous] = useState(false);
  const [hideAmount, setHideAmount] = useState(false);
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess(false);

    const numericAmount = Number(amount);

    if (
      !campaignId ||
      name.trim().length < 2 ||
      name.trim().length > 150 ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      numericAmount > 10000000 ||
      (email.trim() !== "" &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    ) {
      setError(t.required);
      return;
    }

    setLoading(true);

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "submit_donation",
        {
          p_campaign_id: campaignId,
          p_donor_name: name.trim(),
          p_donor_email: email.trim() || null,
          p_donor_type: donorType,
          p_amount: numericAmount,
          p_payment_method: paymentMethod,
          p_is_anonymous: anonymous,
          p_hide_amount: hideAmount,
          p_donor_message: message.trim() || null,
        }
      );

      if (rpcError) throw rpcError;

      const result = data as {
        success?: boolean;
        message?: string;
        donation_id?: string;
      } | null;

      if (!result?.success) {
        throw new Error(result?.message || t.error);
      }

      setSuccess(true);
      setName("");
      setEmail("");
      setDonorType("individual");
      setAmount("");
      setPaymentMethod("manual");
      setAnonymous(false);
      setHideAmount(false);
      setMessage("");

      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
    } finally {
      setLoading(false);
    }
  }

  const fieldClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20";

  return (
    <section
      dir={direction}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
    >
      <h3 className="mb-2 text-xl font-bold text-slate-900">
        {t.title}
      </h3>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            {t.name} *
          </label>
          <input
            className={fieldClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={150}
            autoComplete="name"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            {t.email}
          </label>
          <input
            className={fieldClass}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={254}
            autoComplete="email"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            {t.donorType}
          </label>
          <select
            className={fieldClass}
            value={donorType}
            onChange={(e) =>
              setDonorType(e.target.value as "individual" | "company")
            }
          >
            <option value="individual">{t.individual}</option>
            <option value="company">{t.company}</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            {t.amount} *
          </label>
          <input
            className={fieldClass}
            type="number"
            min="0.001"
            max="10000000"
            step="0.001"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            {t.payment}
          </label>
          <select
            className={fieldClass}
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
          >
            <option value="manual">{t.manual}</option>
            <option value="bank_transfer">{t.bank}</option>
            <option value="cash">{t.cash}</option>
            <option value="online">{t.online}</option>
            <option value="other">{t.other}</option>
          </select>
        </div>

        <div className="space-y-3 rounded-xl bg-slate-50 p-4">
          <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
              className="mt-1 accent-amber-600"
            />
            <span>{t.anonymous}</span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={hideAmount}
              onChange={(e) => setHideAmount(e.target.checked)}
              className="mt-1 accent-amber-600"
            />
            <span>{t.hideAmount}</span>
          </label>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            {t.message}
          </label>
          <textarea
            className={fieldClass}
            rows={3}
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        <p className="text-xs leading-5 text-slate-500">
          {t.pending}
        </p>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
            {t.success}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? t.submitting : t.submit}
        </button>
      </form>
    </section>
  );
}
