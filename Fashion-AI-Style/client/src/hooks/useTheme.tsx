import React, { createContext, useContext, useEffect, useState } from "react";
import { authFetch } from "@/lib/auth-fetch";

type Theme = "dark" | "light";

type Language = "english" | "francais" | "arabic" | "chinese" | "espane";

type ThemeContextValue = {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggle: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  currentUserId: string | null;
  setCurrentUserId: (id: string | null) => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  const saved = window.localStorage.getItem("theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getInitialLanguage(): Language {
  if (typeof window === "undefined") return "english";
  const saved = window.localStorage.getItem("language");
  if (saved === "english" || saved === "francais" || saved === "arabic" || saved === "chinese" || saved === "espane") {
    return saved;
  }
  return "english";
}

function getLangAttribute(language: Language) {
  switch (language) {
    case "francais":
      return "fr";
    case "arabic":
      return "ar";
    case "chinese":
      return "zh";
    case "espane":
      return "es";
    default:
      return "en";
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem("userId");
  });
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", theme === "light");
    root.style.colorScheme = theme;
    window.localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!currentUserId) return;

    const fetchUserPreferences = async () => {
      try {
        const response = await authFetch(`/api/users/${currentUserId}`);
        if (!response.ok) return;
        const user = await response.json();
        const preferences = typeof user.preferences === "string" ? JSON.parse(user.preferences || "{}") : user.preferences;
        if (preferences?.theme === "light" || preferences?.theme === "dark") {
          setThemeState(preferences.theme);
        }
      } catch {
        // ignore network or JSON parse errors
      }
    };

    fetchUserPreferences();
  }, [currentUserId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (currentUserId) {
      window.localStorage.setItem("userId", currentUserId);
    } else {
      window.localStorage.removeItem("userId");
    }
  }, [currentUserId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("language", language);
    document.documentElement.lang = getLangAttribute(language);
  }, [language]);

  useEffect(() => {
    if (!currentUserId) return;

    const savePreference = async () => {
      try {
        await authFetch(`/api/users/${currentUserId}/preferences`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theme }),
        });
      } catch {
        // ignore persistence failures
      }
    };

    savePreference();
  }, [theme, currentUserId]);

  const setTheme = (theme: Theme) => setThemeState(theme);
  const setLanguage = (lang: Language) => setLanguageState(lang);

  const value: ThemeContextValue = {
    theme,
    setTheme,
    toggle: () => setThemeState((t) => (t === "dark" ? "light" : "dark")),
    language,
    setLanguage,
    currentUserId,
    setCurrentUserId,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className={"inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-background/90 text-foreground shadow-lg transition hover:bg-secondary focus-visible:ring-2 focus-visible:ring-purple-500/40 " + className}
    >
      {theme === "dark" ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

export default useTheme;
