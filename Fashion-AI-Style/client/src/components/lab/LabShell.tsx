import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Search, X } from "lucide-react";
import useTheme from "@/hooks/useTheme";
import { getLabCopy, isRtl } from "@/lib/lab-i18n";
import { labStore, type LabPalette } from "@/lib/lab-store";

export type LabNavKey = "home" | "about" | "styling" | "analyzer" | "outfits" | "colors" | "wardrobe" | "advisor" | "discover" | "me";

const navOrder: { key: LabNavKey; href: string }[] = [
  { key: "home", href: "/lab" },
  { key: "about", href: "/lab/about" },
  { key: "styling", href: "/lab/styling" },
  { key: "analyzer", href: "/lab/analyzer" },
  { key: "outfits", href: "/lab/outfits" },
  { key: "colors", href: "/lab/colors" },
  { key: "wardrobe", href: "/lab/wardrobe" },
  { key: "advisor", href: "/lab/advisor" },
  { key: "discover", href: "/lab/discover" },
  { key: "me", href: "/lab/me" },
];

const paletteCopy: Record<"en" | "fr" | "ar", { search: string; empty: string; jump: string; palette: string; theme: string; work: string; looks: string; wardrobe: string; modules: string }> = {
  en: {
    search: "Search the Lab…",
    empty: "No module matches.",
    jump: "Jump to",
    palette: "Command menu",
    theme: "Toggle light / dark",
    work: "Workspace",
    looks: "Saved looks",
    wardrobe: "Wardrobe pieces",
    modules: "Modules",
  },
  fr: {
    search: "Rechercher dans le labo…",
    empty: "Aucun module ne correspond.",
    jump: "Aller à",
    palette: "Menu de commandes",
    theme: "Basculer clair / sombre",
    work: "Espace de travail",
    looks: "Looks enregistrés",
    wardrobe: "Pièces du dressing",
    modules: "Modules",
  },
  ar: {
    search: "ابحث في المختبر…",
    empty: "لا توجد وحدة مطابقة.",
    jump: "الانتقال إلى",
    palette: "قائمة الأوامر",
    theme: "تبديل الوضع الفاتح / الداكن",
    work: "مساحة العمل",
    looks: "الإطلالات المحفوظة",
    wardrobe: "قطع الخزانة",
    modules: "الوحدات",
  },
};

export function useLabCopy() {
  const { language } = useTheme();
  return { language, rtl: isRtl(language), t: getLabCopy(language) };
}

function useLabLang(): "en" | "fr" | "ar" {
  const { language } = useTheme();
  return language === "francais" ? "fr" : language === "arabic" ? "ar" : "en";
}

function useWorkspaceCounts() {
  return useMemo(() => {
    const profile = labStore.getProfile();
    return {
      hasProfile: Boolean(profile),
      looks: labStore.getLooks().length,
      wardrobe: labStore.getWardrobe().length,
    };
  }, []);
}

export function LabShell({ children, active }: { children: ReactNode; active?: LabNavKey }) {
  const { t, rtl, language } = useLabCopy();
  const lang = useLabLang();
  const { theme, toggle } = useTheme();
  const counts = useWorkspaceCounts();
  const [location, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isActive = (href: string) => (href === "/lab" ? location === "/lab" : location === href || location.startsWith(href + "/"));
  const current: LabNavKey = active || navOrder.find((n) => isActive(n.href))?.key || "home";
  const copy = paletteCopy[lang];
  const arrow = rtl ? "rotate-180" : "";

  const items = useMemo(
    () =>
      navOrder.map((item) => ({
        ...item,
        label: t.nav[item.key],
        group: item.key === "home" || item.key === "about" ? copy.modules : copy.work,
      })),
    [t, copy],
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.label.toLowerCase().includes(q) || item.href.toLowerCase().includes(q) || item.key.includes(q));
  }, [items, query]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setCursor(0);
      return;
    }
    const id = window.setTimeout(() => inputRef.current?.focus(), 30);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(id);
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => setCursor(0), [query]);

  function go(href: string) {
    setOpen(false);
    navigate(href);
  }

  const statusRows = [
    { label: copy.looks, value: counts.looks },
    { label: copy.wardrobe, value: counts.wardrobe },
  ];

  return (
    <main dir={rtl ? "rtl" : "ltr"} lang={lang} className="lab-surface min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      {/* Desktop workspace rail */}
      <aside className="sticky top-0 hidden h-screen flex-col border-e lab-hairline bg-[var(--lab-panel)] lg:flex">
        <div className="border-b lab-hairline px-5 py-5">
          <Link href="/lab" className="flex items-center gap-2.5">
            <LabMark className="h-5 w-5 shrink-0" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight">{t.shell.lab}</span>
              <span className="lab-mono mt-0.5 block text-[10px] uppercase tracking-[0.16em] lab-muted">{t.shell.badge}</span>
            </span>
          </Link>
        </div>

        <nav aria-label={t.shell.lab} className="flex-1 overflow-y-auto px-3 py-4 [scrollbar-width:thin]">
          <p className="lab-mono px-2 pb-2 text-[10px] uppercase tracking-[0.2em] lab-muted">{copy.modules}</p>
          <ul className="space-y-0.5">
            {navOrder.map((item, index) => {
              const on = current === item.key;
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    aria-current={on ? "page" : undefined}
                    className={
                      "group flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition " +
                      (on
                        ? "bg-[var(--lab-chip)] font-semibold text-[var(--lab-text)] ring-1 ring-[var(--lab-accent)]"
                        : "text-[var(--lab-muted)] hover:bg-[var(--lab-panel-2)] hover:text-[var(--lab-text)]")
                    }
                  >
                    <span className={"lab-mono w-4 shrink-0 text-[10px] tracking-[0.1em] " + (on ? "lab-accent" : "opacity-70")}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="truncate">{t.nav[item.key]}</span>
                    {on && <span aria-hidden="true" className="ms-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lab-accent)]" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-4 border-t lab-hairline p-4">
          <div className="rounded-xl border lab-hairline bg-[var(--lab-panel-2)] p-3">
            <p className="lab-mono flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] lab-accent">
              <span aria-hidden="true" className={"h-1.5 w-1.5 rounded-full " + (counts.hasProfile ? "bg-emerald-400" : "bg-[var(--lab-muted)]")} />
              {copy.work}
            </p>
            <dl className="mt-2.5 space-y-1.5">
              {statusRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2 text-xs">
                  <dt className="lab-muted truncate">{row.label}</dt>
                  <dd className="lab-mono font-semibold">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border lab-hairline px-3 py-2 text-xs lab-muted transition hover:border-[var(--lab-accent)] hover:text-[var(--lab-text)]"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              {copy.search}
            </span>
            <kbd className="lab-mono rounded-md border lab-hairline px-1.5 py-0.5 text-[10px]">⌘K</kbd>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggle}
              aria-label={copy.theme}
              title={copy.theme}
              className="grid h-9 w-9 place-items-center rounded-xl border lab-hairline text-[var(--lab-text)] transition hover:bg-[var(--lab-panel-2)]"
            >
              {theme === "dark" ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
            </button>
            <Link
              href="/"
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border lab-hairline px-3 text-xs font-semibold text-[var(--lab-text)] transition hover:bg-[var(--lab-panel-2)]"
            >
              <ArrowLeft className={"h-3.5 w-3.5 " + arrow} />
              {t.shell.site}
            </Link>
          </div>
        </div>
      </aside>

      {/* Mobile top strip */}
      <div className="lg:hidden">
        <nav aria-label={t.shell.lab} className="sticky top-0 z-40 border-b lab-hairline bg-[var(--lab-bg)]/85 backdrop-blur-xl">
          <div className="flex items-center gap-2 px-5 pt-3">
            <Link href="/lab" className="inline-flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold tracking-tight">
              <LabMark className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.shell.lab}</span>
            </Link>
            <button
              type="button"
              onClick={toggle}
              aria-label={copy.theme}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border lab-hairline"
            >
              {theme === "dark" ? <SunIcon className="h-3.5 w-3.5" /> : <MoonIcon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={copy.palette}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border lab-hairline"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto px-5 pb-2.5 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {navOrder.map((item) => {
              const on = current === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={
                    "lab-mono whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] uppercase tracking-[0.1em] transition " +
                    (on ? "bg-[var(--lab-chip)] text-[var(--lab-text)] ring-1 ring-[var(--lab-accent)]" : "lab-muted hover:text-[var(--lab-text)]")
                  }
                >
                  {t.nav[item.key]}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-6 sm:py-14 lg:px-10">{children}</div>
        <footer className="border-t lab-hairline">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs lab-muted sm:px-6 lg:px-10">
            <span className="inline-flex items-center gap-2">
              <LabMark className="h-3.5 w-3.5" />
              {t.shell.brand} · {t.shell.lab}
            </span>
            <span className="lab-mono text-[10px] uppercase tracking-[0.18em]">{t.shell.badge}</span>
          </div>
        </footer>
      </div>

      {/* Command palette */}
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center bg-black/55 px-4 pt-[12vh] backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={copy.palette}
          onClick={() => setOpen(false)}
        >
          <div
            className="lab-panel w-full max-w-lg overflow-hidden shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b lab-hairline px-4 py-3">
              <CommandIcon className="h-4 w-4 shrink-0 lab-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setCursor((c) => (results.length ? (c + 1) % results.length : 0));
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setCursor((c) => (results.length ? (c - 1 + results.length) % results.length : 0));
                  } else if (event.key === "Enter" && results[cursor]) {
                    event.preventDefault();
                    go(results[cursor].href);
                  }
                }}
                placeholder={copy.search}
                aria-label={copy.search}
                className="w-full bg-transparent text-sm text-[var(--lab-text)] outline-none placeholder:text-[var(--lab-muted)]"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[var(--lab-muted)] transition hover:text-[var(--lab-text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <ul className="max-h-[52vh] overflow-y-auto p-2" role="listbox">
              {results.length === 0 && <li className="px-3 py-6 text-center text-sm lab-muted">{copy.empty}</li>}
              {results.map((item, index) => {
                const on = index === cursor;
                const here = current === item.key;
                return (
                  <li key={item.key} role="option" aria-selected={on}>
                    <button
                      type="button"
                      onMouseEnter={() => setCursor(index)}
                      onClick={() => go(item.href)}
                      className={
                        "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition " +
                        (on ? "bg-[var(--lab-chip)] text-[var(--lab-text)]" : "text-[var(--lab-muted)] hover:text-[var(--lab-text)]")
                      }
                    >
                      <span className="lab-mono w-4 shrink-0 text-[10px] lab-accent">{String(navOrder.findIndex((n) => n.key === item.key) + 1).padStart(2, "0")}</span>
                      <span className="flex-1 truncate font-medium">{item.label}</span>
                      <span className="lab-mono hidden text-[10px] uppercase tracking-[0.12em] lab-muted sm:inline">{item.href}</span>
                      {here && <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lab-accent)]" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="flex items-center justify-between gap-2 border-t lab-hairline px-4 py-2 text-[10px] lab-muted">
              <span className="inline-flex items-center gap-3">
                <span>↑ ↓</span>
                <span>Enter</span>
                <span>Esc</span>
              </span>
              <span className="lab-mono uppercase tracking-[0.14em]">{copy.jump}</span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export function CommandIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <path d="M9 6V5a3 3 0 1 0-3 3h1m0 0v8m0-8h8m0 0h1a3 3 0 1 0-3-3v1m0 0v8m0 0h-8m8 0v1a3 3 0 1 0 3-3h-1m0 0" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SunIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
    </svg>
  );
}

export function MoonIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Bookmark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <path d="M6 4h12v16l-6-4-6 4V4Z" strokeLinejoin="round" />
    </svg>
  );
}

export function ArrowUpRight({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <path d="M7 17 17 7M8 7h9v9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SendHorizonal({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <path d="M4 12 20 4l-4 16-4-6-8-2Z" strokeLinejoin="round" />
    </svg>
  );
}

export function LabMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M12 2.5 14.6 9.4 21.5 12l-6.9 2.6L12 21.5l-2.6-6.9L2.5 12l6.9-2.6L12 2.5Z" fill="var(--lab-accent)" />
      <circle cx="12" cy="12" r="2.2" fill="var(--lab-bg)" />
    </svg>
  );
}

export function LabPageHead({ kicker, title, lead }: { kicker: string; title: string; lead: string }) {
  return (
    <header className="max-w-3xl">
      <p className="lab-kicker">{kicker}</p>
      <h1 className="mt-3 text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-5xl">{title}</h1>
      <p className="lab-muted mt-4 max-w-2xl text-base leading-7 sm:text-lg">{lead}</p>
    </header>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-2">
      <span className="lab-mono block text-[11px] uppercase tracking-[0.18em] lab-muted">{label}</span>
      {children}
    </label>
  );
}

export function Swatches({ palette, size = "md" }: { palette: LabPalette[]; size?: "sm" | "md" }) {
  if (!palette.length) return null;
  return (
    <div className={"grid gap-2 " + (palette.length > 4 ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-2 sm:grid-cols-4")}>
      {palette.map((c) => (
        <div key={c.hex + c.name} className="lab-swatch">
          <div className={size === "sm" ? "h-10" : "h-16"} style={{ background: c.hex }} />
          <div className="border-t lab-hairline px-2 py-1.5">
            <p className="truncate text-[11px] font-semibold">{c.name}</p>
            <p className="lab-mono text-[10px] uppercase lab-muted">{c.hex}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Pending({ label }: { label: string }) {
  return (
    <div className="lab-panel p-6" role="status" aria-live="polite">
      <p className="lab-mono text-[11px] uppercase tracking-[0.2em] lab-accent">{label}</p>
      <div className="mt-4 space-y-2.5">
        <div className="lab-shimmer h-3 w-2/3 rounded-full" />
        <div className="lab-shimmer h-3 w-full rounded-full" />
        <div className="lab-shimmer h-3 w-5/6 rounded-full" />
        <div className="lab-shimmer h-16 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function ErrorNote({ message, retryLabel, onRetry }: { message: string; retryLabel: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="lab-panel flex flex-wrap items-center justify-between gap-3 border-red-400/40 p-4 text-sm">
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="lab-btn lab-btn-ghost !px-3 !py-1.5 text-xs">
          {retryLabel}
        </button>
      )}
    </div>
  );
}

function IsoCube({ x, y, s, opacity = 1 }: { x: number; y: number; s: number; opacity?: number }) {
  const top = `${x},${y - s * 0.5} ${x + s},${y} ${x},${y + s * 0.5} ${x - s},${y}`;
  const left = `${x - s},${y} ${x},${y + s * 0.5} ${x},${y + s * 1.5} ${x - s},${y + s}`;
  const right = `${x},${y + s * 0.5} ${x + s},${y} ${x + s},${y + s} ${x},${y + s * 1.5}`;
  return (
    <g opacity={opacity}>
      <polygon points={top} fill="url(#labTop)" />
      <polygon points={left} fill="url(#labLeft)" />
      <polygon points={right} fill="url(#labRight)" />
      <polygon points={top} fill="none" stroke="var(--lab-art-edge)" strokeWidth="0.7" />
      <polyline points={`${x - s},${y} ${x},${y + s * 0.5} ${x + s},${y}`} fill="none" stroke="var(--lab-art-edge)" strokeWidth="0.7" />
      <line x1={x} y1={y + s * 0.5} x2={x} y2={y + s * 1.5} stroke="var(--lab-art-edge)" strokeWidth="0.7" />
    </g>
  );
}

/** Original isometric artwork for the Lab hero — fabric blocks + an orb. Colors follow the site theme. */
export function LabArt() {
  return (
    <div className="relative aspect-square w-full max-w-[30rem] overflow-hidden rounded-2xl border lab-hairline lab-grid-bg">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_58%_38%,var(--lab-art-glow),transparent_58%)]" />
      <svg viewBox="0 0 480 480" className="relative h-full w-full" role="img" aria-label="AI Styling Lab isometric artwork">
        <defs>
          <linearGradient id="labTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--lab-art-top-1)" /><stop offset="1" stopColor="var(--lab-art-top-2)" />
          </linearGradient>
          <linearGradient id="labLeft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--lab-art-left-1)" /><stop offset="1" stopColor="var(--lab-art-left-2)" />
          </linearGradient>
          <linearGradient id="labRight" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--lab-art-right-1)" /><stop offset="1" stopColor="var(--lab-art-right-2)" />
          </linearGradient>
          <radialGradient id="labOrb" cx="0.38" cy="0.32" r="0.75">
            <stop offset="0" stopColor="#ffffff" /><stop offset="0.32" stopColor="var(--lab-art-orb-1)" /><stop offset="0.72" stopColor="var(--lab-art-orb-2)" /><stop offset="1" stopColor="var(--lab-art-orb-3)" />
          </radialGradient>
          <radialGradient id="labGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="var(--lab-art-glow-strong)" stopOpacity="0.55" /><stop offset="1" stopColor="var(--lab-art-glow-strong)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="300" cy="210" r="150" fill="url(#labGlow)" />

        <IsoCube x={240} y={250} s={58} />
        <IsoCube x={240} y={366} s={58} opacity={0.92} />
        <IsoCube x={358} y={300} s={52} opacity={0.9} />
        <IsoCube x={126} y={310} s={44} opacity={0.85} />
        <IsoCube x={150} y={196} s={38} opacity={0.8} />
        <IsoCube x={374} y={196} s={34} opacity={0.7} />

        <g>
          <ellipse cx="300" cy="186" rx="88" ry="26" fill="none" stroke="var(--lab-art-edge)" strokeWidth="1" />
          <ellipse cx="300" cy="186" rx="60" ry="60" fill="none" stroke="var(--lab-art-edge)" strokeWidth="1" />
          <circle cx="300" cy="168" r="42" fill="url(#labOrb)" />
          <ellipse cx="286" cy="152" rx="13" ry="8" fill="rgba(255,255,255,0.55)" transform="rotate(-28 286 152)" />
          <ellipse cx="300" cy="222" rx="46" ry="9" fill="var(--lab-art-shadow)" />
        </g>

        <g stroke="var(--lab-art-edge)" strokeWidth="0.8" fill="none" strokeDasharray="3 5">
          <path d="M126 268 L126 310" />
          <path d="M358 248 L358 300" />
          <path d="M240 290 L240 308" />
        </g>

        <g>
          <circle cx="126" cy="252" r="4" fill="var(--lab-art-dot)" />
          <circle cx="358" cy="232" r="4" fill="var(--lab-art-dot)" />
          <circle cx="408" cy="352" r="3" fill="var(--lab-art-dot)" />
          <circle cx="86" cy="380" r="3" fill="var(--lab-art-dot)" />
          <path d="M408 352 L358 320" stroke="var(--lab-art-edge)" strokeWidth="0.8" />
        </g>
      </svg>
      <span className="lab-mono absolute bottom-3 start-4 text-[10px] uppercase tracking-[0.24em] text-[var(--lab-muted)]">fig. 01 — style engine</span>
    </div>
  );
}
