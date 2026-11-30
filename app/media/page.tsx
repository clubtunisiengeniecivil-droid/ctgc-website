"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useLanguage } from "@/components/i18n/language-provider";
import { createClient } from "@/lib/supabase/client";
import { Play, Star, Images } from "lucide-react";

type PublicMedia = {
 id:string; title_fr:string; title_en:string|null; description_fr:string|null; description_en:string|null;
 media_type:"photo"|"video"; storage_path:string; category:string; is_featured:boolean; created_at:string; url?:string;
};
const copy={
 fr:{eyebrow:"GALERIE CTGC",title:"Les moments qui nous rassemblent",intro:"Découvrez les événements, formations, visites et projets de la communauté CTGC.",all:"Tout",events:"Événements",training:"Formations",site_visits:"Visites de chantiers",community:"Communauté",projects:"Projets",featured:"À la une",empty:"La galerie publique sera bientôt enrichie.",photo:"Photo",video:"Vidéo"},
 en:{eyebrow:"CTGC GALLERY",title:"Moments that bring us together",intro:"Explore events, training sessions, site visits and projects from the CTGC community.",all:"All",events:"Events",training:"Training",site_visits:"Site visits",community:"Community",projects:"Projects",featured:"Featured",empty:"The public gallery will be updated soon.",photo:"Photo",video:"Video"},
 ar:{eyebrow:"معرض CTGC",title:"لحظات تجمعنا",intro:"اكتشفوا فعاليات وتدريبات وزيارات ومشاريع مجتمع CTGC.",all:"الكل",events:"الفعاليات",training:"التدريبات",site_visits:"زيارات المواقع",community:"المجتمع",projects:"المشاريع",featured:"مختارات",empty:"سيتم إثراء المعرض قريباً.",photo:"صورة",video:"فيديو"}
};
const cats=["events","training","site_visits","community","projects"] as const;
export default function MediaPage(){
 const {language}=useLanguage();const t=copy[language]??copy.fr;const rtl=language==="ar";
 const supabase=useMemo(()=>createClient(),[]);
 const [items,setItems]=useState<PublicMedia[]>([]);const [category,setCategory]=useState("all");const [loading,setLoading]=useState(true);
 useEffect(()=>{
  // Reading the URL is browser-only and the result can differ from the
  // server-rendered default ("all"), so the update is deferred to a
  // microtask instead of being called synchronously in the effect body.
  void Promise.resolve().then(()=>{
   const requested=new URLSearchParams(window.location.search).get("category");
   if(requested&&(["events","training","site_visits","community","projects"].includes(requested)))setCategory(requested);
  });
 },[]);
 useEffect(()=>{let alive=true;(async()=>{
  const {data,error}=await supabase.from("media_items").select("id,title_fr,title_en,description_fr,description_en,media_type,storage_path,category,is_featured,created_at").eq("status","approved").eq("is_public",true).order("is_featured",{ascending:false}).order("created_at",{ascending:false});
  if(error){if(alive){setItems([]);setLoading(false);}return;}
  const hydrated=await Promise.all((data??[]).map(async row=>{
   const {data:signed}=await supabase.storage.from("ctgc-media").createSignedUrl(row.storage_path,3600);
   return {...row,url:signed?.signedUrl} as PublicMedia;
  }));
  if(alive){setItems(hydrated);setLoading(false);}
 })();return()=>{alive=false;};},[supabase]);
 const filtered=items.filter(x=>category==="all"||x.category===category);
 const featured=filtered.filter(x=>x.is_featured);const regular=filtered.filter(x=>!x.is_featured);
 function card(item:PublicMedia){return <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
  <div className="relative aspect-[4/3] bg-slate-100">{item.url&&(item.media_type==="video"?<video src={item.url} controls className="h-full w-full object-cover"/>:<Image src={item.url} alt={language==="en"?(item.title_en||item.title_fr):item.title_fr} fill loading="lazy" sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover"/>)}{item.media_type==="video"&&<span className="absolute left-3 top-3 rounded-full bg-black/70 p-2 text-white"><Play size={14}/></span>}</div>
  <div className="p-5"><div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#a77f2e]">{item.is_featured&&<Star size={13}/>}<span>{t[item.category as keyof typeof t]||item.category}</span><span>·</span><span>{item.media_type==="photo"?t.photo:t.video}</span></div><h2 className="font-extrabold text-[#10233f]">{language==="en"?(item.title_en||item.title_fr):item.title_fr}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{language==="en"?(item.description_en||item.description_fr):item.description_fr}</p></div>
 </article>}
 return <main dir={rtl?"rtl":"ltr"} className="min-h-screen bg-[#f6f7f9] text-slate-900">
  <header className="bg-[#10233f] px-5 py-20 text-white"><div className="mx-auto max-w-7xl"><p className="mb-3 text-xs font-black tracking-[.25em] text-[#d6ad55]">{t.eyebrow}</p><h1 className="max-w-3xl text-4xl font-black leading-tight sm:text-5xl">{t.title}</h1><p className="mt-5 max-w-2xl text-base leading-7 text-slate-300">{t.intro}</p></div></header>
  <div className="mx-auto max-w-7xl px-5 py-10"><div className="mb-8 flex flex-wrap gap-2"><button onClick={()=>setCategory("all")} className={`rounded-full px-4 py-2 text-sm font-bold ${category==="all"?"bg-[#10233f] text-white":"border bg-white text-slate-600"}`}>{t.all}</button>{cats.map(c=><button key={c} onClick={()=>setCategory(c)} className={`rounded-full px-4 py-2 text-sm font-bold ${category===c?"bg-[#10233f] text-white":"border bg-white text-slate-600"}`}>{t[c]}</button>)}</div>
   {loading?<div className="py-20 text-center text-sm text-slate-500">…</div>:filtered.length===0?<div className="rounded-2xl border border-dashed bg-white px-5 py-20 text-center"><Images className="mx-auto mb-3 text-[#b68d38]" size={32}/><p className="text-sm text-slate-500">{t.empty}</p></div>:<div className="space-y-10">{featured.length>0&&<section><h2 className="mb-5 text-2xl font-black text-[#10233f]">{t.featured}</h2><div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{featured.map(card)}</div></section>}{regular.length>0&&<section><div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{regular.map(card)}</div></section>}</div>}
  </div>
 </main>;
}
