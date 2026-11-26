
"use client";

import { useLanguage, type Language } from "./language-provider";

const languages: {
  code: Language;
  label: string;
  name: string;
}[] = [
  { code: "fr", label: "FR", name: "Français" },
  { code: "en", label: "EN", name: "English" },
  { code: "ar", label: "AR", name: "العربية" },
];

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Choose website language"
      className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-1"
    >
      {languages.map((item) => (
        <button
          key={item.code}
          type="button"
          onClick={() => setLanguage(item.code)}
          lang={item.code}
          aria-label={item.name}
          aria-pressed={language === item.code}
          className={`min-w-9 rounded-md px-2 py-2 text-[11px] font-bold transition sm:min-w-10 sm:px-2.5 sm:text-xs ${
            language === item.code
              ? "bg-[#102849] text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 hover:text-[#102849]"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
