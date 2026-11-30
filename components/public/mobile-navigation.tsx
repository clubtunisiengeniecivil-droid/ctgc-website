
"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";

const translations = {
  fr: {
    about: "À propos",
    departments: "Départements",
    events: "Événements",
    media: "Médiathèque",
    academy: "Académie",
    career: "Carrière",
    membership: "Adhésion",
    partners: "Partenaires",
    contact: "Contact",
    recruitment: "Recrutement",
    drops: "Community Drops",
    login: "Espace membre",
    involved: "S'impliquer",
    open: "Ouvrir le menu",
    close: "Fermer le menu",
  },
  en: {
    about: "About",
    departments: "Departments",
    events: "Events",
    media: "Media Hub",
    academy: "Academy",
    career: "Career",
    membership: "Membership",
    partners: "Partners",
    contact: "Contact",
    recruitment: "Recruitment",
    drops: "Community Drops",
    login: "Member login",
    involved: "Get involved",
    open: "Open navigation",
    close: "Close navigation",
  },
  ar: {
    about: "من نحن",
    departments: "الأقسام",
    events: "الفعاليات",
    media: "الإعلام",
    academy: "الأكاديمية",
    career: "المسار المهني",
    membership: "العضوية",
    partners: "الشركاء",
    contact: "اتصل بنا",
    recruitment: "الانتداب",
    drops: "إصدارات المجتمع",
    login: "فضاء الأعضاء",
    involved: "شارك معنا",
    open: "فتح القائمة",
    close: "إغلاق القائمة",
  },
};

const links = [
  { href: "/about", key: "about" },
  { href: "/departments", key: "departments" },
  { href: "/events", key: "events" },
  { href: "/media", key: "media" },
  { href: "/academy", key: "academy" },
  { href: "/career", key: "career" },
  { href: "/membership", key: "membership" },
  { href: "/partners", key: "partners" },
  { href: "/contact", key: "contact" },
  { href: "/recruitment", key: "recruitment" },
  { href: "/community-drops", key: "drops" },
] as const;

export function MobileNavigation() {
  const [isOpen, setIsOpen] = useState(false);
  const { language } = useLanguage();

  const t = translations[language];
  const isRTL = language === "ar";

  const closeMenu = () => setIsOpen(false);

  return (
    <div className="relative xl:hidden">
      <button
        type="button"
        aria-label={isOpen ? t.close : t.open}
        aria-expanded={isOpen}
        aria-controls="mobile-navigation-menu"
        onClick={() => setIsOpen((previous) => !previous)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6AD55]"
      >
        {isOpen ? <X size={21} /> : <Menu size={21} />}
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label={t.close}
            onClick={closeMenu}
            className="fixed inset-0 z-40 cursor-default bg-black/20"
          />

          <nav
            id="mobile-navigation-menu"
            aria-label={t.open}
            dir={isRTL ? "rtl" : "ltr"}
            className="absolute end-0 top-full z-50 mt-3 max-h-[calc(100vh-6rem)] w-[min(90vw,22rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <div className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className="rounded-lg px-3 py-3 transition hover:bg-slate-50 hover:text-[#B58A32]"
                >
                  {t[link.key]}
                </Link>
              ))}

              <div className="my-2 border-t border-slate-200" />

              <Link
                href="/auth/login"
                onClick={closeMenu}
                className="rounded-lg px-3 py-3 transition hover:bg-slate-50 hover:text-[#B58A32]"
              >
                {t.login}
              </Link>

              <Link
                href="/membership"
                onClick={closeMenu}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#102849] px-4 py-3 font-semibold text-white transition hover:bg-[#193b63]"
              >
                {t.involved}
                <ArrowRight
                  className={isRTL ? "rotate-180" : ""}
                  size={16}
                />
              </Link>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
