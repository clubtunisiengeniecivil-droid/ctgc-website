
"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const translations = {
  fr: {
    about: "À propos",
    departments: "Départements",
    activities: "Activités",
    join: "Rejoindre le CTGC",
    login: "Espace membre",
    involved: "S'impliquer",
    open: "Ouvrir le menu",
    close: "Fermer le menu",
  },
  en: {
    about: "About",
    departments: "Departments",
    activities: "Activities",
    join: "Join CTGC",
    login: "Member login",
    involved: "Get involved",
    open: "Open navigation",
    close: "Close navigation",
  },
  ar: {
    about: "من نحن",
    departments: "الأقسام",
    activities: "الأنشطة",
    join: "انضم إلى النادي",
    login: "فضاء الأعضاء",
    involved: "شارك معنا",
    open: "فتح القائمة",
    close: "إغلاق القائمة",
  },
};

export function MobileNavigation() {
  const [isOpen, setIsOpen] = useState(false);
  const { language } = useLanguage();
  const t = translations[language];
  const closeMenu = () => setIsOpen(false);

  return (
    <div className="lg:hidden">
      <div className="flex items-center justify-between px-5 pb-3">
        <LanguageSwitcher />

        <button
          type="button"
          aria-label={isOpen ? t.close : t.open}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="rounded-lg border border-slate-200 p-2 text-slate-700 transition hover:bg-slate-100"
        >
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {isOpen && (
        <nav className="border-t border-slate-200 bg-white px-5 py-5">
          <div className="flex flex-col gap-5 text-sm font-medium text-slate-700">
            <Link href="/#about" onClick={closeMenu}>
              {t.about}
            </Link>

            <Link href="/#departments" onClick={closeMenu}>
              {t.departments}
            </Link>

            <Link href="/#activities" onClick={closeMenu}>
              {t.activities}
            </Link>

            <Link href="/#join" onClick={closeMenu}>
              {t.join}
            </Link>

            <Link href="/auth/login" onClick={closeMenu}>
              {t.login}
            </Link>

            <Link
              href="/#join"
              onClick={closeMenu}
              className="inline-flex items-center justify-center rounded-lg bg-[#102849] px-4 py-3 font-semibold text-white transition hover:bg-[#193b63]"
            >
              {t.involved}
              <ArrowRight className="ms-2" size={16} />
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}
