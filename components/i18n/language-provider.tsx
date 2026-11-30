
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type Language = "fr" | "en" | "ar";

type LanguageContextType = {
  language: Language;
  setLanguage: (language: Language) => void;
  direction: "ltr" | "rtl";
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined
);

const STORAGE_KEY = "ctgc-language";

function isLanguage(value: string | null): value is Language {
  return value === "fr" || value === "en" || value === "ar";
}

// Reads the saved language preference as an external store. This lets us
// pick up the value saved in localStorage on first client render without
// calling setState from inside an effect, and it keeps SSR-safe by never
// touching `localStorage` while rendering on the server (getServerSnapshot
// never runs there).
function subscribeToStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function getStoredLanguageSnapshot(): Language | null {
  const saved = localStorage.getItem(STORAGE_KEY);
  return isLanguage(saved) ? saved : null;
}

function getServerLanguageSnapshot(): Language | null {
  return null;
}

function useStoredLanguagePreference() {
  return useSyncExternalStore(
    subscribeToStorage,
    getStoredLanguageSnapshot,
    getServerLanguageSnapshot
  );
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const storedLanguage = useStoredLanguagePreference();
  const [overrideLanguage, setOverrideLanguage] = useState<Language | null>(
    null
  );

  const language = overrideLanguage ?? storedLanguage ?? "fr";

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.documentElement.setAttribute(
      "dir",
      language === "ar" ? "rtl" : "ltr"
    );
    localStorage.setItem(STORAGE_KEY, language);
  }, [language]);

  const setLanguage = useCallback((nextLanguage: Language) => {
    setOverrideLanguage(nextLanguage);
  }, []);

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        direction: language === "ar" ? "rtl" : "ltr",
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }

  return context;
}
