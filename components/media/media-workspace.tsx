 "use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import { useLanguage } from "@/components/i18n/language-provider";
import { createClient } from "@/lib/supabase/client";
import { Check, ImagePlus, Loader2, LockKeyhole, Trash2, UploadCloud, X, Star } from "lucide-react";

type Mode = "member" | "admin";
type MediaItem = {
  id: string; title_fr: string; title_en: string | null; description_fr: string | null;
  description_en: string | null; media_type: "photo" | "video"; storage_path: string;
  original_filename: string; mime_type: string; file_size: number;
  status: "pending" | "approved" | "rejected"; uploaded_by: string; created_at: string;
  is_public: boolean; is_featured: boolean; category: string; url?: string;
};
const categories = ["events", "training", "site_visits", "community", "projects"];
const allowed = ["image/jpeg", "image/png", "image/webp", "image/avif", "video/mp4", "video/webm", "video/quicktime"];
const maxBytes = 100 * 1024 * 1024;

const copy = {
 fr: {
  title:"CTGC Media Hub", intro:"Partagez les moments et les réalisations de la communauté CTGC.",
  upload:"Partager un média", titleField:"Titre", description:"Description (facultatif)", choose:"Choisir une photo ou vidéo",
  submit:"Envoyer pour validation", mine:"Mes contributions", all:"Toutes les contributions", pending:"À modérer",
  empty:"Aucun média dans cette section.", signIn:"Connectez-vous pour accéder à cet espace.",
  notMember:"Cet espace est réservé aux membres actifs du CTGC.", sent:"Votre média a été envoyé pour validation.",
  approve:"Approuver", reject:"Refuser", delete:"Supprimer", pendingTag:"En attente", rejectedTag:"Refusé",
  approvedTag:"Approuvé", public:"Visible dans la galerie publique", featured:"À la une", category:"Catégorie",
  published:"Publié", private:"Non publié", save:"Enregistrer", max:"100 Mo maximum · JPG, PNG, WebP, AVIF, MP4, WebM, MOV",
  error:"Une erreur est survenue.", photo:"Photo", video:"Vidéo", status:"Statut", moderation:"Modération et publication",
  events:"Événements", training:"Formations", site_visits:"Visites de chantiers", community:"Communauté", projects:"Projets",
  login:"Connexion", memberOnly:"L'accès à cet espace nécessite une adhésion active.", total:"Total", approvedCount:"Approuvés", publishedCount:"Publiés", featuredCount:"À la une", filterStatus:"Filtrer par statut", filterCategory:"Filtrer par catégorie", search:"Rechercher un média", allStatuses:"Tous les statuts", allCategories:"Toutes les catégories"
 },
 en: {
  title:"CTGC Media Hub", intro:"Share moments and achievements from the CTGC community.",
  upload:"Share media", titleField:"Title", description:"Description (optional)", choose:"Choose a photo or video",
  submit:"Submit for review", mine:"My contributions", all:"All submissions", pending:"Needs review",
  empty:"No media in this section.", signIn:"Sign in to access this space.",
  notMember:"This space is reserved for active CTGC members.", sent:"Your media has been submitted for review.",
  approve:"Approve", reject:"Reject", delete:"Delete", pendingTag:"Pending", rejectedTag:"Rejected",
  approvedTag:"Approved", public:"Visible in public gallery", featured:"Featured", category:"Category",
  published:"Published", private:"Not published", save:"Save", max:"100 MB maximum · JPG, PNG, WebP, AVIF, MP4, WebM, MOV",
  error:"Something went wrong.", photo:"Photo", video:"Video", status:"Status", moderation:"Moderation & publishing",
  events:"Events", training:"Training", site_visits:"Site visits", community:"Community", projects:"Projects",
  login:"Sign in", memberOnly:"An active membership is required to access this space.", total:"Total", approvedCount:"Approved", publishedCount:"Published", featuredCount:"Featured", filterStatus:"Filter by status", filterCategory:"Filter by category", search:"Search media", allStatuses:"All statuses", allCategories:"All categories"
 },
 ar: {
  title:"مكتبة CTGC الإعلامية", intro:"شاركوا لحظات وإنجازات مجتمع CTGC.",
  upload:"مشاركة ملف", titleField:"العنوان", description:"الوصف (اختياري)", choose:"اختر صورة أو فيديو",
  submit:"إرسال للمراجعة", mine:"مساهماتي", all:"كل المساهمات", pending:"قيد المراجعة",
  empty:"لا توجد ملفات في هذا القسم.", signIn:"يرجى تسجيل الدخول للوصول إلى هذا الفضاء.",
  notMember:"هذا الفضاء مخصص للأعضاء النشطين في CTGC.", sent:"تم إرسال الملف للمراجعة.",
  approve:"موافقة", reject:"رفض", delete:"حذف", pendingTag:"قيد الانتظار", rejectedTag:"مرفوض",
  approvedTag:"تمت الموافقة", public:"ظاهر في المعرض العام", featured:"مميز", category:"الفئة",
  published:"منشور", private:"غير منشور", save:"حفظ", max:"الحد الأقصى 100 ميغابايت · JPG وPNG وWebP وAVIF وMP4 وWebM وMOV",
  error:"حدث خطأ.", photo:"صورة", video:"فيديو", status:"الحالة", moderation:"المراجعة والنشر",
  events:"الفعاليات", training:"التدريبات", site_visits:"زيارات المواقع", community:"المجتمع", projects:"المشاريع",
  login:"تسجيل الدخول", memberOnly:"يتطلب الوصول إلى هذا الفضاء عضوية نشطة.", total:"الإجمالي", approvedCount:"تمت الموافقة", publishedCount:"منشور", featuredCount:"مميز", filterStatus:"تصفية حسب الحالة", filterCategory:"تصفية حسب الفئة", search:"ابحث عن ملف", allStatuses:"كل الحالات", allCategories:"كل الفئات"
 }
};
export function MediaWorkspace({ mode }: { mode: Mode }) {
 const { language } = useLanguage();
 const t = copy[language] ?? copy.fr;
 const rtl = language === "ar";
 const supabase = useMemo(() => createClient(), []);
 const [uid,setUid] = useState<string|null>(null);
 const [allowedUser,setAllowedUser] = useState(false);
 const [items,setItems] = useState<MediaItem[]>([]);
 const [tab,setTab] = useState<"all"|"mine"|"pending">("all");
 const [statusFilter,setStatusFilter] = useState("all");
 const [categoryFilter,setCategoryFilter] = useState("all");
 const [searchTerm,setSearchTerm] = useState("");
 const [title,setTitle] = useState("");
 const [description,setDescription] = useState("");
 const [file,setFile] = useState<File|null>(null);
 const [busy,setBusy] = useState(false);
 const [error,setError] = useState("");
 const [message,setMessage] = useState("");

 const load = useCallback(async () => {
   const { data, error: queryError } = await supabase.from("media_items").select("*").order("created_at",{ascending:false});
   if(queryError){setError(queryError.message);return;}
   const rows=(data??[]) as MediaItem[];
   const hydrated=await Promise.all(rows.map(async item=>{
     const {data:signed}=await supabase.storage.from("ctgc-media").createSignedUrl(item.storage_path,3600);
     return {...item,url:signed?.signedUrl};
   }));
   setItems(hydrated);
 },[supabase]);

 useEffect(()=>{
  let alive=true;
  (async()=>{
   const {data:{user}}=await supabase.auth.getUser();
   if(!alive)return;
   if(!user){setUid(null);return;}
   setUid(user.id);
   if(mode==="admin"){
        const { data, error: adminError } = await supabase.rpc("is_admin");
    if (!alive) return;
    const ok = !adminError && data === true;
    setAllowedUser(ok);
    if(ok)await load();
   } else {
    const {data:member}=await supabase.from("members").select("id").eq("user_id",user.id).eq("status","active").maybeSingle();
    if(!alive)return;
    setAllowedUser(!!member);
    if(member)await load();
   }
  })();
  return()=>{alive=false;};
 },[mode,supabase,load]);

 async function submit(e:FormEvent){
  e.preventDefault();setError("");setMessage("");
  if(!file||!title.trim()){setError(t.error);return;}
  if(!allowed.includes(file.type)||file.size>maxBytes){setError(t.max);return;}
  if(!uid)return;
  setBusy(true);
  const ext=file.name.split(".").pop()?.toLowerCase()||"bin";
  const path=`${uid}/${crypto.randomUUID()}.${ext}`;
  const {error:uploadError}=await supabase.storage.from("ctgc-media").upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError){setError(uploadError.message);setBusy(false);return;}
  const {error:insertError}=await supabase.from("media_items").insert({
   title_fr:title.trim(),title_en:title.trim(),description_fr:description.trim()||null,description_en:description.trim()||null,
   media_type:file.type.startsWith("video/")?"video":"photo",storage_path:path,original_filename:file.name,
   mime_type:file.type,file_size:file.size,status:"pending",uploaded_by:uid
  });
  if(insertError){await supabase.storage.from("ctgc-media").remove([path]);setError(insertError.message);}
  else{setMessage(t.sent);setTitle("");setDescription("");setFile(null);await load();}
  setBusy(false);
 }

 async function update(item:MediaItem, patch:Record<string,unknown>){
  setBusy(true);setError("");
  const {error:updateError}=await supabase.from("media_items").update({...patch,updated_at:new Date().toISOString()}).eq("id",item.id);
  if(updateError)setError(updateError.message);else await load();
  setBusy(false);
 }
 async function remove(item:MediaItem){
  setBusy(true);setError("");
  const {error:storageError}=await supabase.storage.from("ctgc-media").remove([item.storage_path]);
  if(storageError){setError(storageError.message);setBusy(false);return;}
  const {error:dbError}=await supabase.from("media_items").delete().eq("id",item.id);
  if(dbError)setError(dbError.message);else await load();
  setBusy(false);
 }

 if(uid===null)return <AccessMessage title={t.title} message={t.signIn} href="/auth/login" action={t.login} rtl={rtl}/>;
 if(!allowedUser)return <AccessMessage title={t.title} message={mode==="admin"?"Administrator access is required.":t.notMember} href={mode==="admin"?"/protected":"/membership"} action={mode==="admin"?"Administration":"Adhésion"} rtl={rtl}/>;

 const visible=items.filter(item=>{
  if(mode==="member" && item.uploaded_by!==uid) return false;
  if(mode==="admin" && tab==="pending" && item.status!=="pending") return false;
  if(mode==="admin" && tab==="mine" && item.uploaded_by!==uid) return false;
  if(mode==="admin" && statusFilter!=="all" && item.status!==statusFilter) return false;
  if(mode==="admin" && categoryFilter!=="all" && item.category!==categoryFilter) return false;
  if(searchTerm.trim() && !`${item.title_fr} ${item.title_en||""} ${item.original_filename}`.toLowerCase().includes(searchTerm.toLowerCase())) return false;
  return true;
 });
 const stats={total:items.length,approved:items.filter(x=>x.status==="approved").length,published:items.filter(x=>x.status==="approved"&&x.is_public).length,featured:items.filter(x=>x.status==="approved"&&x.is_public&&x.is_featured).length};
 return <main dir={rtl?"rtl":"ltr"} className="space-y-7 text-slate-900">
  <header className="rounded-2xl bg-[#10233f] px-6 py-10 text-white sm:px-9">
   <p className="text-xs font-black uppercase tracking-[.22em] text-[#d6ad55]">{mode==="admin"?t.moderation:"CTGC · Espace membre"}</p>
   <h1 className="mt-3 text-3xl font-black sm:text-4xl">{t.title}</h1><p className="mt-3 max-w-2xl text-sm text-slate-300">{t.intro}</p>
  </header>
  {mode==="member"&&<section className="rounded-2xl border bg-white p-6 shadow-sm">
   <div className="mb-5 flex items-center gap-2 text-[#10233f]"><ImagePlus/><h2 className="text-xl font-extrabold">{t.upload}</h2></div>
   <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
    <label className="text-sm font-bold">{t.titleField}<input value={title} onChange={e=>setTitle(e.target.value)} required maxLength={120} className="mt-2 w-full rounded-lg border px-3 py-2 font-normal"/></label>
    <label className="text-sm font-bold">{t.description}<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={2} maxLength={1000} className="mt-2 w-full rounded-lg border px-3 py-2 font-normal"/></label>
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed p-4 text-sm md:col-span-2"><UploadCloud className="text-[#b68d38]"/>{file?.name||t.choose}<input type="file" accept={allowed.join(",")} className="sr-only" onChange={e=>setFile(e.target.files?.[0]??null)}/></label>
    <p className="text-xs text-slate-500 md:col-span-2">{t.max}</p>
    <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#10233f] px-5 py-3 text-sm font-bold text-white disabled:opacity-50 md:col-span-2">{busy?<Loader2 className="animate-spin" size={17}/>:<UploadCloud size={17}/>} {t.submit}</button>
   </form>
   {message&&<p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
   {error&&<p className="mt-4 break-words rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  </section>}
  {mode==="admin"&&error&&<p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  <section>
   {mode==="admin"&&<div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
    {[[t.total,stats.total],[t.approvedCount,stats.approved],[t.publishedCount,stats.published],[t.featuredCount,stats.featured]].map(([label,value])=><div key={String(label)} className="rounded-xl border bg-white p-4"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-black tabular-nums text-[#10233f]">{value}</p></div>)}
   </div>}
   <div className="mb-5 flex flex-wrap gap-2">
    {(mode==="admin"?["all","pending","mine"]:["mine"]).map(key=><button key={key} onClick={()=>setTab(key as typeof tab)} className={`rounded-full px-4 py-2 text-sm font-bold ${tab===key?"bg-[#10233f] text-white":"border bg-white text-slate-600"}`}>{key==="all"?t.all:key==="pending"?t.pending:t.mine}</button>)}
   </div>
   <div className="mb-6 grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-3">
    <input value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} placeholder={t.search} className="w-full rounded-lg border px-3 py-2 text-sm" />
    {mode==="admin"&&<>
     <label className="text-xs font-semibold text-slate-500">{t.filterStatus}<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm font-normal"><option value="all">{t.allStatuses}</option><option value="pending">{t.pendingTag}</option><option value="approved">{t.approvedTag}</option><option value="rejected">{t.rejectedTag}</option></select></label>
     <label className="text-xs font-semibold text-slate-500">{t.filterCategory}<select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm font-normal"><option value="all">{t.allCategories}</option>{categories.map(c=><option key={c} value={c}>{t[c as keyof typeof t]||c}</option>)}</select></label>
    </>}
   </div>
   {visible.length===0?<div className="rounded-2xl border border-dashed bg-white py-16 text-center text-sm text-slate-500">{t.empty}</div>:
   <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{visible.map(item=><article key={item.id} className="overflow-hidden rounded-2xl border bg-white shadow-sm">
    <div className="relative aspect-[4/3] bg-slate-100">{item.url&&(item.media_type==="video"?<video src={item.url} controls className="h-full w-full object-cover"/>:<Image src={item.url} alt={item.title_fr} fill sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover"/>)}</div>
    <div className="space-y-3 p-4">
     <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-bold uppercase text-[#a77f2e]">{item.media_type==="photo"?t.photo:t.video}</span><span className="rounded-full bg-slate-100 px-2 py-1">{item.status==="pending"?t.pendingTag:item.status==="approved"?t.approvedTag:t.rejectedTag}</span>{item.is_public&&<span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-800">{t.published}</span>}</div>
     <h3 className="font-extrabold text-[#10233f]">{language==="en"?(item.title_en||item.title_fr):item.title_fr}</h3>
     <p className="line-clamp-2 text-sm text-slate-500">{language==="en"?(item.description_en||item.description_fr):item.description_fr}</p>
     {mode==="admin"&&<div className="space-y-3 border-t pt-3">
      {item.status==="pending"&&<div className="flex gap-2"><button disabled={busy} onClick={()=>update(item,{status:"approved",approved_by:uid,approved_at:new Date().toISOString()})} className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white"><Check size={14}/>{t.approve}</button><button disabled={busy} onClick={()=>update(item,{status:"rejected",is_public:false,is_featured:false})} className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white"><X size={14}/>{t.reject}</button></div>}
      {item.status==="approved"&&<>
       <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={item.is_public} disabled={busy} onChange={e=>update(item,{is_public:e.target.checked,is_featured:e.target.checked?item.is_featured:false})}/>{t.public}</label>
       <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={item.is_featured} disabled={busy||!item.is_public} onChange={e=>update(item,{is_featured:e.target.checked})}/><Star size={15} className="text-[#b68d38]"/>{t.featured}</label>
       <label className="block text-sm">{t.category}<select value={item.category||"community"} disabled={busy} onChange={e=>update(item,{category:e.target.value})} className="mt-1 w-full rounded-lg border px-3 py-2">{categories.map(c=><option key={c} value={c}>{t[c as keyof typeof t]||c}</option>)}</select></label>
      </>}
     </div>}
     {(mode==="admin"||item.uploaded_by===uid&&item.status!=="approved")&&<button disabled={busy} onClick={()=>remove(item)} className="inline-flex items-center gap-1 text-xs font-semibold text-red-700"><Trash2 size={13}/>{t.delete}</button>}
    </div>
   </article>)}</div>}
  </section>
 </main>;
}
function AccessMessage({title,message,href,action,rtl}:{title:string;message:string;href:string;action:string;rtl:boolean}){
 return <main dir={rtl?"rtl":"ltr"} className="mx-auto max-w-3xl rounded-2xl border bg-white p-10 text-center shadow-sm"><LockKeyhole className="mx-auto mb-4 text-[#b68d38]" size={38}/><h1 className="text-3xl font-black text-[#10233f]">{title}</h1><p className="mt-4 text-slate-600">{message}</p><a className="mt-6 inline-block rounded-lg bg-[#10233f] px-6 py-3 font-bold text-white" href={href}>{action}</a></main>;
}
