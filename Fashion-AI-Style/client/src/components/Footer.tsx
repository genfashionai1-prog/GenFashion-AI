import { Link } from "wouter";
import { Sparkles, Mail, ArrowRight } from "lucide-react";
import useTheme from "@/hooks/useTheme";
import { useTranslation } from "@/hooks/useTranslation";

const productLinks = [
  { key: "styleAdvisor", href: "/style-advisor" },
  { key: "generateDesign", href: "/generate" },
  { key: "stylistChat", href: "/stylist-chat" },
  { key: "agents", href: "/agents" },
  { key: "marketplace", href: "/marketplace" },
] as const;

const companyLinks = [
  { key: "about", href: "/about" },
  { key: "blog", href: "/blog" },
  { key: "contact", href: "/contact" },
  { key: "privacyPolicy", href: "/privacy" },
] as const;

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function Footer() {
  const t = useTranslation();
  const { language } = useTheme();
  const ar = language === "arabic";
  const year = new Date().getFullYear();

  return (
    <footer dir={ar ? "rtl" : "ltr"} className="relative mt-16 overflow-hidden border-t border-border/60 bg-card/40 text-muted-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-purple-500/60 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-44 left-1/2 h-80 w-[42rem] -translate-x-1/2 rounded-full bg-purple-600/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-6 py-14">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5 text-lg font-semibold text-foreground">
              <img src="/favicon.png" alt="GenFashionAI logo" className="h-10 w-10 rounded-xl object-cover ring-1 ring-border/70" />
              <span>
                GenFashion<span className="text-purple-400">AI</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed">{t.footer.tagline}</p>
            <div className="mt-5 flex items-center gap-2">
              <a
                href="https://www.instagram.com/genfashionai/"
                target="_blank"
                rel="noreferrer"
                aria-label={t.footer.instagram}
                className="grid h-10 w-10 place-items-center rounded-xl border border-border/60 bg-background/60 text-muted-foreground transition hover:border-purple-500/50 hover:text-foreground"
              >
                <InstagramIcon />
              </a>
              <a
                href={`mailto:${t.footer.supportEmail}`}
                aria-label={t.footer.supportEmail}
                className="grid h-10 w-10 place-items-center rounded-xl border border-border/60 bg-background/60 text-muted-foreground transition hover:border-purple-500/50 hover:text-foreground"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-foreground/80">{t.footer.product}</h3>
            <ul className="flex flex-col gap-2.5 text-sm">
              {productLinks.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className="inline-flex items-center gap-1.5 transition hover:text-foreground">
                    {t.footer[item.key]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-foreground/80">{t.footer.company}</h3>
            <ul className="flex flex-col gap-2.5 text-sm">
              {companyLinks.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className="inline-flex items-center gap-1.5 transition hover:text-foreground">
                    {t.footer[item.key]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-600/15 via-card to-card p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Sparkles className="h-4 w-4 text-purple-400" />
                {t.footer.getStarted}
              </div>
              <p className="mt-2 text-sm leading-relaxed">{t.footer.startTestDesc}</p>
              <Link
                href="/quiz"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-500"
              >
                {t.footer.startTest}
                <ArrowRight className={`h-4 w-4 ${ar ? "rotate-180" : ""}`} />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-6 text-xs sm:flex-row">
          <p>© {year} GenFashionAI · {t.footer.rights}</p>
          <div className="flex items-center gap-5">
            <a href="https://www.instagram.com/genfashionai/" target="_blank" rel="noreferrer" className="transition hover:text-foreground">
              {t.footer.instagram}
            </a>
            <a href={`mailto:${t.footer.supportEmail}`} className="transition hover:text-foreground">
              {t.footer.supportEmail}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
