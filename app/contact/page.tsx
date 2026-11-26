
"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Mail, MessageCircle, Globe, Users } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const EMAIL = "clubtunisiengeniecivil@gmail.com";

const translations = {
  fr: {
    back: "Retour à l'accueil",
    eyebrow: "RESTONS EN CONTACT",
    title: "Parlons ensemble.",
    description:
      "Une question, une proposition de partenariat ou envie de rejoindre notre communauté ? Nous sommes à votre écoute.",
    emailTitle: "Contact officiel",
    emailDescription: "Pour toute demande générale et communication officielle.",
    button: "Envoyer un e-mail",
    subjects: "Comment pouvons-nous vous aider ?",
    general: "Demandes générales",
    partnerships: "Partenariats et sponsoring",
    membership: "Adhésion et recrutement",
    collaboration: "Projets et collaboration",
    note: "Nous vous invitons à préciser l'objet de votre demande dans votre message afin de faciliter son traitement.",
    footer: "Organisation indépendante dédiée au développement de la communauté du génie civil en Tunisie.",
    home: "Accueil",
    recruitment: "Recrutement",
  },
  en: {
    back: "Back to homepage",
    eyebrow: "LET'S STAY CONNECTED",
    title: "Let's talk.",
    description:
      "Have a question, a partnership proposal, or want to join our community? We would be happy to hear from you.",
    emailTitle: "Official contact",
    emailDescription: "For general inquiries and official communication.",
    button: "Send an email",
    subjects: "How can we help you?",
    general: "General inquiries",
    partnerships: "Partnerships and sponsorship",
    membership: "Membership and recruitment",
    collaboration: "Projects and collaboration",
    note: "Please include the subject of your inquiry in your message so we can direct it appropriately.",
    footer: "An independent organization dedicated to developing the civil engineering community in Tunisia.",
    home: "Home",
    recruitment: "Recruitment",
  },
  ar: {
    back: "العودة إلى الصفحة الرئيسية",
    eyebrow: "لنبقَ على تواصل",
    title: "يسعدنا التواصل معكم.",
    description:
      "لديكم استفسار أو مقترح شراكة أو ترغبون في الانضمام إلى مجتمعنا؟ نحن هنا للاستماع إليكم.",
    emailTitle: "البريد الإلكتروني الرسمي",
    emailDescription: "للاستفسارات العامة والمراسلات الرسمية.",
    button: "إرسال بريد إلكتروني",
    subjects: "كيف يمكننا مساعدتكم؟",
    general: "استفسارات عامة",
    partnerships: "الشراكات والرعاية",
    membership: "العضوية والانضمام",
    collaboration: "المشاريع والتعاون",
    note: "يرجى توضيح موضوع رسالتكم لتسهيل توجيهها ومعالجتها.",
    footer: "منظمة مستقلة تهدف إلى تطوير مجتمع الهندسة المدنية في تونس.",
    home: "الرئيسية",
    recruitment: "الانضمام",
  },
};

export default function ContactPage() {
  const { language } = useLanguage();
  const t = translations[language];
  const isArabic = language === "ar";

  const subject = encodeURIComponent("Contact CTGC");
  const body = encodeURIComponent(
    "Hello CTGC,\n\nI would like to contact you regarding:\n\n"
  );

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      lang={language}
      className="min-h-screen bg-[#F8F7F4] text-slate-900"
    >
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link href="/" className="flex items-center">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC"
              width={150}
              height={85}
              className="h-14 w-auto object-contain"
              priority
            />
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/"
              className="hidden items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#B58A35] sm:inline-flex"
            >
              {isArabic ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
              {t.back}
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#102849] px-5 py-20 text-white lg:py-28">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-[#D6AD55]/20" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full border border-[#D6AD55]/20" />

        <div className="relative mx-auto max-w-4xl text-center">
          <p className="text-xs font-bold tracking-[0.25em] text-[#E8CB8A]">
            {t.eyebrow}
          </p>
          <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl">
            {t.title}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
            {t.description}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#F8F3E8] text-[#A77D2E]">
              <Mail size={28} />
            </div>

            <h2 className="mt-7 text-2xl font-bold text-[#102849]">
              {t.emailTitle}
            </h2>
            <p className="mt-3 leading-7 text-slate-500">
              {t.emailDescription}
            </p>

            <a
              href={`mailto:${EMAIL}?subject=${subject}&body=${body}`}
              className="mt-7 block break-all text-lg font-bold text-[#102849] underline decoration-[#D6AD55] decoration-2 underline-offset-8 transition hover:text-[#A77D2E] sm:text-xl"
            >
              {EMAIL}
            </a>

            <a
              href={`mailto:${EMAIL}?subject=${subject}&body=${body}`}
              className="mt-9 inline-flex items-center justify-center gap-3 rounded-lg bg-[#102849] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#193b64]"
            >
              <Mail size={17} />
              {t.button}
            </a>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
            <h2 className="text-2xl font-bold text-[#102849]">
              {t.subjects}
            </h2>

            <div className="mt-8 space-y-6">
              <div className="flex items-start gap-4">
                <div className="rounded-lg bg-[#F8F3E8] p-3 text-[#A77D2E]">
                  <MessageCircle size={21} />
                </div>
                <p className="pt-2 font-medium text-slate-700">{t.general}</p>
              </div>

              <div className="flex items-start gap-4">
                <div className="rounded-lg bg-[#F8F3E8] p-3 text-[#A77D2E]">
                  <Globe size={21} />
                </div>
                <p className="pt-2 font-medium text-slate-700">
                  {t.partnerships}
                </p>
              </div>

              <div className="flex items-start gap-4">
                <div className="rounded-lg bg-[#F8F3E8] p-3 text-[#A77D2E]">
                  <Users size={21} />
                </div>
                <p className="pt-2 font-medium text-slate-700">
                  {t.membership}
                </p>
              </div>

              <div className="flex items-start gap-4">
                <div className="rounded-lg bg-[#F8F3E8] p-3 text-[#A77D2E]">
                  <Globe size={21} />
                </div>
                <p className="pt-2 font-medium text-slate-700">
                  {t.collaboration}
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="mx-auto mt-8 max-w-3xl text-center text-sm leading-7 text-slate-500">
          {t.note}
        </p>

        <div className="mt-12 flex flex-wrap justify-center gap-4">
          <Link
            href="/"
            className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-[#102849] transition hover:bg-white"
          >
            {t.home}
          </Link>
          <Link
            href="/recruitment"
            className="rounded-lg bg-[#D6AD55] px-6 py-3 text-sm font-bold text-[#102849] transition hover:bg-[#E8CB8A]"
          >
            {t.recruitment}
          </Link>
        </div>
      </section>

      <footer className="bg-[#0B1C32] px-5 py-8 text-center text-sm text-slate-400">
        <p>{t.footer}</p>
        <p className="mt-3 text-xs text-[#D6AD55]">
          © 2026 CTGC. {language === "fr" ? "Tous droits réservés." : language === "ar" ? "جميع الحقوق محفوظة." : "All rights reserved."}
        </p>
      </footer>
    </main>
  );
}
