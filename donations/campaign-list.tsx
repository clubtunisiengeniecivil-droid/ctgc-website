"use client";

import Link from "next/link";
import { CalendarDays, HandHeart, Target } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";

type PublicCampaign = {
  id: string;
  title_fr: string;
  title_en: string;
  title_ar: string;
  description_fr: string;
  description_en: string;
  description_ar: string;
  target_amount: number;
  currency: string;
  starts_at: string;
  ends_at: string;
  cover_image_url: string | null;
  collected_amount: number;
  donation_count: number;
  progress_percent: number;
};

function formatMoney(value: number, currency: string, language: string) {
  return new Intl.NumberFormat(
    language === "ar" ? "ar-TN" : language === "fr" ? "fr-TN" : "en-TN",
    { minimumFractionDigits: 3, maximumFractionDigits: 3 }
  ).format(value) + ` ${currency}`;
}

function formatDate(value: string, language: string) {
  return new Intl.DateTimeFormat(
    language === "ar" ? "ar-TN" : language === "fr" ? "fr-TN" : "en-GB",
    { day: "numeric", month: "short", year: "numeric" }
  ).format(new Date(`${value}T12:00:00`));
}

export function DonationCampaignList({
  campaigns,
  unavailable = false,
}: {
  campaigns: PublicCampaign[];
  unavailable?: boolean;
}) {
  const { language, direction } = useLanguage();

  const copy = {
    fr: {
      eyebrow: "Campagnes en cours",
      title: "Agir ensemble, concrètement",
      intro: "Découvrez les initiatives soutenues actuellement par la communauté CTGC.",
      raised: "Collecté",
      target: "Objectif",
      donors: "contributions confirmées",
      deadline: "Fin de campagne",
      contribute: "Contribuer",
      empty: "Aucune campagne de collecte n’est actuellement ouverte.",
      unavailable: "Les campagnes sont momentanément indisponibles. Veuillez réessayer plus tard.",
    },
    en: {
      eyebrow: "Current campaigns",
      title: "Make a tangible difference together",
      intro: "Explore the initiatives currently supported by the CTGC community.",
      raised: "Raised",
      target: "Target",
      donors: "confirmed contributions",
      deadline: "Campaign ends",
      contribute: "How to contribute",
      empty: "There are no open fundraising campaigns at the moment.",
      unavailable: "Campaign information is temporarily unavailable. Please try again later.",
    },
    ar: {
      eyebrow: "الحملات الحالية",
      title: "معًا نصنع أثرًا ملموسًا",
      intro: "اكتشف المبادرات التي يدعمها مجتمع النادي التونسي للهندسة المدنية حاليًا.",
      raised: "المبلغ المجموع",
      target: "الهدف",
      donors: "مساهمات مؤكدة",
      deadline: "نهاية الحملة",
      contribute: "كيفية المساهمة",
      empty: "لا توجد حاليًا حملات تبرع مفتوحة.",
      unavailable: "معلومات الحملات غير متاحة مؤقتًا. يرجى المحاولة لاحقًا.",
    },
  }[language];

  return (
    <section id="campaigns" className="space-y-7" dir={direction}>
      <div>
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-amber-700">
          <Target size={17} />
          {copy.eyebrow}
        </div>
        <h2 className="text-3xl font-bold">{copy.title}</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">{copy.intro}</p>
      </div>

      {unavailable ? (
        <div className="rounded-2xl border bg-card p-7 text-sm text-muted-foreground">
          {copy.unavailable}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-2xl border bg-card p-7 text-sm text-muted-foreground">
          {copy.empty}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {campaigns.map((campaign) => {
            const title = language === "ar"
              ? campaign.title_ar
              : language === "en"
                ? campaign.title_en
                : campaign.title_fr;
            const description = language === "ar"
              ? campaign.description_ar
              : language === "en"
                ? campaign.description_en
                : campaign.description_fr;
            const progress = Math.min(100, Math.max(0, Number(campaign.progress_percent) || 0));

            return (
              <article key={campaign.id} className="overflow-hidden rounded-2xl border bg-card">
                {campaign.cover_image_url ? (
                  <div
                    role="img"
                    aria-label={title}
                    className="h-44 bg-cover bg-center"
                    style={{ backgroundImage: `url("${campaign.cover_image_url.replace(/"/g, "%22")}")` }}
                  />
                ) : (
                  <div className="flex h-32 items-center justify-center bg-gradient-to-br from-slate-950 to-slate-800 text-amber-300">
                    <HandHeart size={38} />
                  </div>
                )}

                <div className="space-y-5 p-5 md:p-6">
                  <div>
                    <h3 className="text-xl font-bold">{title}</h3>
                    {description ? (
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{description}</p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-end justify-between gap-3 text-sm">
                      <div>
                        <p className="text-muted-foreground">{copy.raised}</p>
                        <p className="text-lg font-bold">{formatMoney(Number(campaign.collected_amount) || 0, campaign.currency, language)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-muted-foreground">{copy.target}</p>
                        <p className="font-semibold">{formatMoney(Number(campaign.target_amount) || 0, campaign.currency, language)}</p>
                      </div>
                    </div>
                    <div
                      className="h-2.5 overflow-hidden rounded-full bg-muted"
                      role="progressbar"
                      aria-label={`${title} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(progress)}
                    >
                      <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${progress}%` }} />
                    </div>
                    <div className="flex justify-between gap-3 text-xs text-muted-foreground">
                      <span>{progress.toLocaleString(language === "ar" ? "ar-TN" : language === "fr" ? "fr-TN" : "en-US", { maximumFractionDigits: 1 })}%</span>
                      <span>{campaign.donation_count} {copy.donors}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <CalendarDays size={14} />
                      {copy.deadline}: {formatDate(campaign.ends_at, language)}
                    </p>
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                    >
                      {copy.contribute}
                      <HandHeart size={16} />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
