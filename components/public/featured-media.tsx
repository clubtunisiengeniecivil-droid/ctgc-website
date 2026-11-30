"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Play, Star } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { createClient } from "@/lib/supabase/client";

type FeaturedItem = {
  id: string;
  title_fr: string;
  title_en: string | null;
  description_fr: string | null;
  description_en: string | null;
  media_type: "photo" | "video";
  storage_path: string;
  category: string;
  created_at: string;
  url?: string;
};

const labels = {
  fr: { featured: "À la une", empty: "Les moments marquants de nos activités seront publiés ici.", photo: "Photo", video: "Vidéo", view: "Voir toute la galerie" },
  en: { featured: "Featured moments", empty: "Highlights from our activities will appear here.", photo: "Photo", video: "Video", view: "Explore the full gallery" },
  ar: { featured: "مختارات", empty: "ستُنشر هنا أبرز لحظات أنشطتنا.", photo: "صورة", video: "فيديو", view: "اكتشف المعرض كاملاً" },
};

export function FeaturedMedia() {
  const { language } = useLanguage();
  const t = labels[language] ?? labels.fr;
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useState<FeaturedItem[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("media_items")
        .select("id,title_fr,title_en,description_fr,description_en,media_type,storage_path,category,created_at")
        .eq("status", "approved")
        .eq("is_public", true)
        .eq("is_featured", true)
        .order("created_at", { ascending: false })
        .limit(3);

      if (error || !data) {
        if (active) setItems([]);
        return;
      }

      const hydrated = await Promise.all(data.map(async (item) => {
        const { data: signed } = await supabase.storage
          .from("ctgc-media")
          .createSignedUrl(item.storage_path, 3600);
        return { ...item, url: signed?.signedUrl } as FeaturedItem;
      }));

      if (active) setItems(hydrated);
    })();
    return () => { active = false; };
  }, [supabase]);

  return (
    <div className="mt-12">
      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
          {t.empty}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="relative aspect-[4/3] bg-slate-100">
                {item.url && (item.media_type === "video" ? (
                  <video src={item.url} controls preload="metadata" className="h-full w-full object-cover" />
                ) : (
                  <Image src={item.url} alt={language === "en" ? item.title_en || item.title_fr : item.title_fr} fill loading="lazy" sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
                ))}
                {item.media_type === "video" && <span className="absolute left-3 top-3 rounded-full bg-black/70 p-2 text-white"><Play size={14} /></span>}
              </div>
              <div className="p-5">
                <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#A77D2E]"><Star size={13} />{t.featured} · {item.media_type === "photo" ? t.photo : t.video}</p>
                <h3 className="font-extrabold text-[#102849]">{language === "en" ? item.title_en || item.title_fr : item.title_fr}</h3>
                {(language === "en" ? item.description_en || item.description_fr : item.description_fr) && <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{language === "en" ? item.description_en || item.description_fr : item.description_fr}</p>}
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="mt-8 text-center">
        <Link href="/media" className="inline-flex items-center font-bold text-[#102849] transition hover:text-[#B58A35]">
          {t.view}<ArrowRight className="ms-2" size={17} />
        </Link>
      </div>
    </div>
  );
}
