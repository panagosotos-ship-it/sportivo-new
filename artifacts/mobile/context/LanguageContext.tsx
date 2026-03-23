import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { el } from "@/constants/translations/el";
import { en } from "@/constants/translations/en";
import type { TranslationKey } from "@/constants/translations/el";

export type Language = "el" | "en";

const STORAGE_KEY = "@sportivo_language";

const translations: Record<Language, typeof el> = { el, en };

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  language: "el",
  setLanguage: async () => {},
  t: (key) => el[key] as string,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLang] = useState<Language>("el");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === "el" || stored === "en") setLang(stored);
    });
  }, []);

  const setLanguage = async (lang: Language) => {
    setLang(lang);
    await AsyncStorage.setItem(STORAGE_KEY, lang);
  };

  const t = (key: TranslationKey): string => {
    const dict = translations[language] as Record<string, string>;
    return dict[key] ?? (el[key] as string) ?? key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
