import { useState } from "react";
import { Link, useLocation } from "wouter";
import { signOut } from "firebase/auth";
import { ArrowRight, Check, User, Palette, ShieldCheck, Sparkles } from "lucide-react";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/hooks/useAuth";
import { useTheme, ThemeToggle } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";

export default function Settings() {
  const { firebaseUser, loading } = useAuth();
  const { language, setCurrentUserId } = useTheme();
  const ar = language === "arabic", tr = (en: string, arabic: string) => ar ? arabic : en;
  const [, navigate] = useLocation();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    if (signingOut) return;
    setSigningOut(true); setError("");
    try { await signOut(auth); setCurrentUserId(null); navigate("/"); }
    catch { setError(tr("Could not sign out. Please try again.", "تعذر تسجيل الخروج. حاول مرة أخرى.")); }
    finally { setSigningOut(false); }
  }

  if (loading) return <main className="mx-auto max-w-4xl px-4 py-12" aria-busy="true"><div className="h-8 w-48 animate-pulse rounded bg-muted" /><div className="mt-8 h-48 animate-pulse rounded-3xl bg-muted/60" /></main>;
  if (!firebaseUser) return <main dir={ar ? "rtl" : "ltr"} className="mx-auto grid min-h-[55vh] max-w-xl place-items-center px-4 py-16 text-center">
    <section className="w-full rounded-3xl border border-border bg-card p-8 sm:p-10">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-purple-500/10 text-purple-300"><User className="h-6 w-6" /></span>
      <h1 className="mt-5 text-2xl font-bold">{tr("Your settings are waiting", "إعداداتك بانتظارك")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{tr("Sign in to manage your account and personal style.", "سجّل الدخول لإدارة حسابك وأسلوبك الشخصي.")}</p>
      <Link href="/signin" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-500">{tr("Sign in", "تسجيل الدخول")}<ArrowRight className={`h-4 w-4 ${ar ? "rotate-180" : ""}`} /></Link>
    </section>
  </main>;

  const displayName = firebaseUser.displayName || firebaseUser.email?.split("@")[0] || tr("Your account", "حسابك");
  return <main dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-6 sm:py-14">
    <div className="mx-auto max-w-5xl">
      <header className="mb-9 border-b border-border/70 pb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-400">{tr("YOUR SPACE", "مساحتك")}</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{tr("Settings", "الإعدادات")}</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">{tr("Manage your account, personal style, and the way GenFashionAI looks.", "أدر حسابك وأسلوبك الشخصي وطريقة ظهور GenFashionAI.")}</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-3xl border border-border bg-card/60 p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-purple-500/10 text-lg font-bold text-purple-300">{displayName.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{tr("ACCOUNT", "الحساب")}</p>
              <h2 className="mt-1 truncate text-xl font-bold">{displayName}</h2>
              <p className="mt-1 break-all text-sm text-muted-foreground">{firebaseUser.email}</p>
            </div>
            {firebaseUser.emailVerified && <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-400"><Check className="h-3.5 w-3.5" />{tr("Verified", "موثّق")}</span>}
          </div>
          <div className="mt-6 border-t border-border/70 pt-5">
            <Link href="/profile" className="group inline-flex w-full items-center justify-between rounded-2xl border border-border bg-background/60 p-4 transition hover:border-purple-400/30 hover:bg-background">
              <span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-purple-500/10 text-purple-300"><Sparkles className="h-5 w-5" /></span><span><span className="block font-semibold">{tr("Profile & Style DNA", "الملف وبصمة الأسلوب")}</span><span className="mt-0.5 block text-xs text-muted-foreground">{tr("Edit your preferences and public profile", "عدّل تفضيلاتك وملفك العام")}</span></span></span>
              <ArrowRight className={`h-4 w-4 text-muted-foreground transition group-hover:text-purple-300 ${ar ? "rotate-180" : ""}`} />
            </Link>
          </div>
        </section>

        <div className="space-y-5">
          <section className="rounded-3xl border border-border bg-card/60 p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-purple-500/10 text-purple-300"><Palette className="h-5 w-5" /></span>
              <div className="flex-1"><h2 className="font-bold">{tr("Appearance", "المظهر")}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{tr("Choose the theme that feels right for you.", "اختر المظهر المناسب لك.")}</p></div>
              <ThemeToggle />
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-card/60 p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-500/10 text-sky-300"><ShieldCheck className="h-5 w-5" /></span>
              <div className="flex-1"><h2 className="font-bold">{tr("Privacy & preferences", "الخصوصية والتفضيلات")}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{tr("Review how your style preferences and recommendation feedback are managed.", "راجع كيفية إدارة تفضيلات أسلوبك وملاحظات التوصيات.")}</p>
                <div className="mt-4 flex flex-wrap gap-2"><Link href="/profile" className="rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:border-purple-400/30 hover:text-purple-300">{tr("Manage Style DNA", "إدارة بصمة الأسلوب")}</Link><Link href="/privacy" className="rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:border-purple-400/30 hover:text-purple-300">{tr("Privacy details", "تفاصيل الخصوصية")}</Link></div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <section className="mt-5 flex flex-col gap-4 rounded-3xl border border-border bg-card/40 p-6 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div><h2 className="font-bold">{tr("Sign out", "تسجيل الخروج")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr("You can sign back in whenever you are ready.", "يمكنك تسجيل الدخول مجدداً متى شئت.")}</p></div>
        <Button variant="outline" disabled={signingOut} onClick={() => void logout()} className="gap-2"><ArrowRight className="h-4 w-4" />{signingOut ? tr("Signing out…", "جارٍ تسجيل الخروج…") : tr("Sign out", "تسجيل الخروج")}</Button>
      </section>
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
    </div>
  </main>;
}
