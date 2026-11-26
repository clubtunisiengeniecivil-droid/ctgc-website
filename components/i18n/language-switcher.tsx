
"use client";

import { useLanguage, type Language } from "./language-provider";

const languages: { code: Language; label: string; name: string }[] = [
  { code: "fr", label: "FR", name: "Français" },
  { code: "en", label: "EN", name: "English" },
  { code: "ar", label: "AR", name: "العربية" },
];

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1"
      aria-label="Choose website language"
    >
      {languages.map((item) => (
        <button
          key={item.code}
          type="button"
          onClick={() => setLanguage(item.code)}
          lang={item.code}
          aria-label={item.name}
          aria-pressed={language === item.code}
          className={`rounded-md px-3 py-2 text-xs font-bold transition ${
            language === item.code
              ? "bg-[#102849] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
