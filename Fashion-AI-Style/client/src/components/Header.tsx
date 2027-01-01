import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import useTheme from "@/hooks/useTheme";
import { useTranslation } from "@/hooks/useTranslation";
import { useAuth } from "@/hooks/useAuth";

type HeaderNavItem = {
  key: "lab" | "discover" | "marketplace" | "social" | "agents" | "studio";
  href: string;
};

const pageItems = [
  { key: "home" as const, href: "/" },
  { key: "about" as const, href: "/about" },
  { key: "blog" as const, href: "/blog" },
  { key: "contact" as const, href: "/contact" },
];

const navItems: HeaderNavItem[] = [
  { key: "lab", href: "/lab" },
  { key: "discover", href: "/discover" },
  { key: "marketplace", href: "/marketplace" },
  { key: "social", href: "/social" },
  { key: "agents", href: "/agents" },
  { key: "studio", href: "/saved" },
];

const labels: Record<string, Record<string, string>> = {
  discover: { english: "Discover", francais: "Découvrir", arabic: "اكتشف", chinese: "发现", espane: "Descubrir" },
  lab: { english: "Styling Lab", francais: "Styling Lab", arabic: "مختبر التنسيق", chinese: "造型实验室", espane: "Styling Lab" },
  marketplace: { english: "Marketplace", francais: "Marketplace", arabic: "السوق", chinese: "市场", espane: "Marketplace" },
  social: { english: "Social", francais: "Communauté", arabic: "المجتمع", chinese: "社区", espane: "Comunidad" },
  agents: { english: "Agent Studio", francais: "Agent Studio", arabic: "فريق الوكلاء", chinese: "智能体工作室", espane: "Agent Studio" },
  studio: { english: "My Studio", francais: "Mon Studio", arabic: "استوديو أعمالي", chinese: "我的工作室", espane: "Mi Studio" },
  settings: { english: "Settings", francais: "Paramètres", arabic: "الإعدادات", chinese: "设置", espane: "Ajustes" },
  signIn: { english: "Sign in", francais: "Connexion", arabic: "تسجيل الدخول", chinese: "登录", espane: "Iniciar sesión" },
  getStarted: { english: "Get started", francais: "Commencer", arabic: "ابدأ الآن", chinese: "开始使用", espane: "Empezar" },
  admin: { english: "Admin", francais: "Admin", arabic: "الإدارة", chinese: "管理", espane: "Admin" },
  openMenu: { english: "Open navigation menu", francais: "Ouvrir le menu", arabic: "فتح قائمة التنقل", chinese: "打开导航菜单", espane: "Abrir el menú" },
  closeMenu: { english: "Close navigation menu", francais: "Fermer le menu", arabic: "إغلاق قائمة التنقل", chinese: "关闭导航菜单", espane: "Cerrar el menú" },
  language: { english: "Select language", francais: "Choisir la langue", arabic: "اختر اللغة", chinese: "选择语言", espane: "Elegir idioma" },
};

const languageOptions = [
  { value: "english", label: "English" },
  { value: "francais", label: "Français" },
  { value: "arabic", label: "العربية" },
  { value: "chinese", label: "中文" },
  { value: "espane", label: "Español" },
] as const;

function label(key: keyof typeof labels, language: string) {
  return labels[key][language] || labels[key].english;
}

function MenuIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
      <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
    </svg>
  );
}

function ThemeIcon({ theme }: { theme: "dark" | "light" }) {
  if (theme === "dark") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
        <path d="M12 3v2.5" strokeLinecap="round" />
        <path d="M12 18.5v2.5" strokeLinecap="round" />
        <path d="M4.9 4.9l1.8 1.8" strokeLinecap="round" />
        <path d="M17.3 17.3l1.8 1.8" strokeLinecap="round" />
        <path d="M3 12h2.5" strokeLinecap="round" />
        <path d="M18.5 12H21" strokeLinecap="round" />
        <path d="M4.9 19.1l1.8-1.8" strokeLinecap="round" />
        <path d="M17.3 6.7l1.8-1.8" strokeLinecap="round" />
        <circle cx="12" cy="12" r="3.8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
      <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Header() {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggle, language, setLanguage } = useTheme();
  const { isAdmin, firebaseUser } = useAuth();
  const t = useTranslation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  const navLabel = (key: HeaderNavItem["key"]) => label(key, language);
  const pageLabel = (key: (typeof pageItems)[number]["key"]) => t.header[key];

  const isActive = (href: string) => (href === "/" ? location === "/" : location === href || location.startsWith(href + "/"));

  const userLinks = null;

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-3 text-lg font-semibold tracking-tight text-foreground">
          <img src="/favicon.png" alt="GenFashionAI logo" className="h-9 w-9 rounded-lg object-cover ring-0" />
          <span>
            GenFashion<span className="text-purple-400">AI</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-5 sm:flex">
          {pageItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={`whitespace-nowrap text-sm font-medium transition-colors ${
                isActive(item.href) ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {pageLabel(item.key)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <nav aria-label="Workspace" className="hidden items-center gap-4 md:flex">
            {userLinks}
          </nav>

          <div className="relative hidden sm:inline-flex">
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value as typeof language)}
              className="appearance-none rounded-full border border-border/60 bg-background/90 px-4 py-1.5 pr-8 text-xs font-semibold text-foreground shadow-sm transition hover:bg-secondary focus:outline-none"
              aria-label={label("language", language)}
            >
              {languageOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <svg className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-foreground/70" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <button
            type="button"
            onClick={toggle}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/60 bg-background/90 text-foreground shadow transition hover:bg-secondary focus-visible:ring-2 focus-visible:ring-purple-500/30"
            aria-label={`Switch to ${theme === "dark" ? t.header.lightMode : t.header.darkMode}`}
          >
            <ThemeIcon theme={theme} />
          </button>

          {!firebaseUser && (
            <Link href="/signin" className="hidden text-sm font-semibold text-muted-foreground hover:text-foreground sm:inline-flex">
              {label("signIn", language)}
            </Link>
          )}
          {!firebaseUser && (
            <Link
              href="/signup"
              className="hidden rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-900/20 transition hover:from-purple-500 hover:to-indigo-500 sm:inline-flex"
            >
              {label("getStarted", language)}
            </Link>
          )}
          {firebaseUser && (
            <Link
              href="/settings"
              aria-label={label("settings", language)}
              title={label("settings", language)}
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-border/60 bg-background/90 text-xs font-bold uppercase text-foreground shadow transition hover:bg-secondary sm:inline-flex"
            >
              {(firebaseUser.displayName || firebaseUser.email || "U").slice(0, 1)}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-background/80 text-foreground transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/40"
            aria-label={menuOpen ? label("closeMenu", language) : label("openMenu", language)}
            aria-expanded={menuOpen}
            aria-controls="header-navigation-menu"
          >
            <MenuIcon open={menuOpen} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="header-navigation-menu" className="border-t border-border/60 bg-background/95 px-6 py-3 shadow-xl backdrop-blur-xl">
          <nav aria-label="Workspace menu" className="mx-auto flex max-w-7xl flex-col gap-1 lg:px-2">
            {navItems.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isActive(item.href) ? "bg-purple-500/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {navLabel(item.key)}
              </Link>
            ))}
            <div className="my-2 h-px bg-border/70 sm:hidden" />
            <div className="flex flex-col gap-1 sm:hidden">
              {pageItems.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                    isActive(item.href) ? "bg-purple-500/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {pageLabel(item.key)}
                </Link>
              ))}
            </div>
            {firebaseUser && (
              <>
                <div className="my-2 h-px bg-border/70" />
                <Link href="/profile" className="rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">Style DNA</Link>
                <Link href="/settings" className="rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{label("settings", language)}</Link>
                {isAdmin && <Link href="/admin" className="rounded-xl px-3 py-2 text-sm font-semibold text-purple-400 hover:bg-muted">{label("admin", language)}</Link>}
              </>
            )}
            {!firebaseUser && (
              <>
                <div className="my-2 h-px bg-border/70" />
                <Link href="/signin" className="rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{label("signIn", language)}</Link>
                <Link href="/signup" className="mt-1 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-center text-sm font-semibold text-white">{label("getStarted", language)}</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
