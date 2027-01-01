import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { authFetch } from "@/lib/auth-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COLORS, CATEGORIES, OCCASIONS, FITS, STYLES, DEFAULT_PROFILE, styleMix, type ExperienceProfile } from "@shared/style-discovery";
import { safeReturnPath } from "@shared/return-path";

// Catalog photography illustrates the styles. Cards remain usable if an image fails.
const looks = [
  ["Streetwear", "1556821840-3a63f95609a7"],
  ["Classic Preppy", "1539533113208-f6df8cc8b543"],
  ["Minimalist", "1533867617858-e7b97e060509"],
  ["Techwear", "1624378439575-d8705ad7ae80"],
  ["Casual", "1521572163474-6864f9cf17ab"],
  ["Executive", "1592878904946-b3cd8ae243d0"],
  ["Bold", "1552346154-21d32810baa3"],
] as const;

export default function ProfileSetup() {
  const { firebaseUser, loading } = useAuth();
  const ar = useTheme().language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [, navigate] = useLocation();
  const [profile, setProfile] = useState<ExperienceProfile>({ ...DEFAULT_PROFILE });
  const [step, setStep] = useState(0);
  const [unknown, setUnknown] = useState(false);
  const [budget, setBudget] = useState("");
  const [sizes, setSizes] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!firebaseUser) return;
    let active = true;
    setReady(false); setError("");
    authFetch("/api/me/experience").then(async r => {
      if (!r.ok) throw Error();
      return r.json() as Promise<{ profile: ExperienceProfile }>;
    }).then(({ profile: p }) => {
      if (!active) return;
      const selectedStyles = [...new Set(p.styles || [])];
      setProfile({ ...DEFAULT_PROFILE, ...p, styles: selectedStyles,
        // When old saved data conflicts, keep the user's preferred selection.
        excludedStyles: (p.excludedStyles || []).filter(style => !selectedStyles.includes(style)),
        displayName: p.displayName || firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "" });
      setBudget(p.maxPrice == null ? "" : String(p.maxPrice));
      setSizes((p.sizes || []).join(", ")); setReady(true);
    }).catch(() => { if (active) setError(tr("Could not load your profile.", "تعذر تحميل ملفك.")); });
    return () => { active = false; };
  }, [firebaseUser?.uid, retry]);
  type Field = "styles" | "colors" | "categories" | "excludedStyles" | "occasions" | "fits";
  function toggle(field: Field, value: string) {
    setProfile(p => {
      const adding = !p[field].includes(value);
      const next = { ...p, [field]: adding ? [...p[field], value] : p[field].filter(v => v !== value) };
      if (adding && field === "styles") next.excludedStyles = next.excludedStyles.filter(v => v !== value);
      if (adding && field === "excludedStyles") next.styles = next.styles.filter(v => v !== value);
      return next;
    });
    if (field === "styles") setUnknown(false);
  }
  function chips(field: Field, values: readonly string[]) {
    return <div className="flex flex-wrap gap-2">{values.map(v => <button key={v} type="button" aria-pressed={profile[field].includes(v)}
      onClick={() => toggle(field, v)} className={"rounded-full border px-4 py-2 text-sm " +
        (profile[field].includes(v) ? "border-purple-500 bg-purple-600 text-white" : "border-border bg-card hover:border-purple-500")}>{v}</button>)}</div>;
  }
  const titles = [tr("Visual discovery", "الاكتشاف المرئي"), tr("Personal preferences", "التفضيلات الشخصية"),
    tr("Fashion lifestyle", "مناسبات الموضة"), tr("Fit & size", "القصة والمقاس"), tr("Your Style DNA", "بصمة أسلوبك")];
  function next() {
    if (step === 1 && budget && (!Number.isFinite(Number(budget)) || Number(budget) < 0 || Number(budget) > 1000000)) {
      setError(tr("Enter a valid budget.", "أدخل ميزانية صالحة.")); return;
    }
    setError(""); setStep(s => Math.min(4, s + 1));
  }
  async function finish() {
    if (!firebaseUser || busy) return;
    const parsedSizes = [...new Set(sizes.split(",").map(s => s.trim()).filter(Boolean))];
    if (parsedSizes.length > 20 || parsedSizes.some(s => s.length > 20)) {
      setError(tr("Use up to 20 short size labels.", "استخدم حتى 20 مقاساً مختصراً.")); return;
    }
    const excludedStyles = profile.excludedStyles.filter(style => !profile.styles.includes(style));
    setBusy(true); setError("");
    try {
      const r = await authFetch("/api/me/experience", { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profile, styles: unknown ? [] : profile.styles, excludedStyles, maxPrice: budget ? Number(budget) : null,
          sizes: parsedSizes, personalization: true }) });
      if (!r.ok) throw Error();
      navigate(safeReturnPath(new URLSearchParams(window.location.search).get("next")) || "/discover");
    } catch { setError(tr("Could not save your Style DNA. Please retry.", "تعذر حفظ بصمة أسلوبك. حاول مجدداً.")); }
    finally { setBusy(false); }
  }
  if (loading) return <p className="p-12 text-center">{tr("Loading…", "جار التحميل…")}</p>;
  if (!firebaseUser) return <main className="mx-auto max-w-lg space-y-4 p-10 pt-24"><h1 className="text-3xl font-bold">{titles[4]}</h1>
    <Link href="/signin?next=%2Fprofile%2Fsetup" className="text-purple-400 underline">{tr("Sign in to continue", "سجل الدخول للمتابعة")}</Link></main>;
  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto max-w-5xl space-y-6 px-4 pb-16 pt-24">
    <header className="space-y-3"><p className="text-xs font-bold uppercase tracking-widest text-purple-400">GenFashion · Style DNA</p>
      <h1 className="text-3xl font-extrabold sm:text-5xl">{titles[step]}</h1>
      <p className="text-muted-foreground">{tr("Build a personal fashion feed at your own pace. Every preference is optional.", "أنشئ موجز أزياء يناسبك بالسرعة التي تفضلها. جميع التفضيلات اختيارية.")}</p>
      <ol className="grid grid-cols-5 gap-2" aria-label={tr("Setup progress", "تقدم الإعداد")}>{titles.map((title, i) =>
        <li key={title} aria-current={i === step ? "step" : undefined} className="space-y-1">
          <div className={"h-1.5 rounded-full " + (i <= step ? "bg-purple-500" : "bg-muted")} />
          <span className="text-xs text-muted-foreground">{i + 1} · {title}</span></li>)}</ol>
    </header>
    {!ready ? <div role="status">{error || tr("Loading your preferences…", "جار تحميل تفضيلاتك…")}
      {error && <Button onClick={() => setRetry(n => n + 1)}>{tr("Retry", "إعادة المحاولة")}</Button>}</div> :
    <section className="space-y-5 rounded-3xl border border-border bg-card p-4 sm:p-8">
      {step === 0 && <>
        <p>{tr("Select the looks you like. Choose more than one or skip this step.", "اختر الإطلالات التي تعجبك. يمكنك اختيار عدة إطلالات أو تخطي الخطوة.")}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{looks.map(([style, image]) =>
          <button key={style} type="button" aria-pressed={!unknown && profile.styles.includes(style)} onClick={() => toggle("styles", style)}
            className={"overflow-hidden rounded-2xl border-2 text-start " + (!unknown && profile.styles.includes(style) ? "border-purple-500" : "border-border")}>
            <div className="relative aspect-[4/5] bg-gradient-to-br from-purple-950 to-zinc-700">
              <img src={`https://images.unsplash.com/photo-${image}?auto=format&fit=crop&w=480&q=75`} alt="" loading="lazy"
                onError={e => { e.currentTarget.style.visibility = "hidden"; }} className="h-full w-full object-cover" />
              {!unknown && profile.styles.includes(style) && <span className="absolute end-2 top-2 rounded-full bg-purple-600 px-3 py-1 text-white">✓</span>}
            </div><span className="block p-3 font-semibold">{style}</span>
          </button>)}</div>
        {chips("styles", STYLES.filter(s => !looks.some(([look]) => look === s)))}
        <button type="button" aria-pressed={unknown} className="rounded-xl border border-purple-500/50 px-4 py-2 text-purple-400"
          onClick={() => { setUnknown(v => !v); setProfile(p => ({ ...p, styles: [] })); }}>{tr("I don't know my style", "لا أعرف أسلوبي بعد")}</button>
      </>}
      {step === 1 && <>
        <h2 className="font-semibold">{tr("Favorite colors", "الألوان المفضلة")}</h2>{chips("colors", COLORS)}
        <h2 className="font-semibold">{tr("Clothing types", "أنواع الملابس")}</h2>{chips("categories", CATEGORIES)}
        <h2 className="font-semibold">{tr("Preferred cuts", "القصّات المفضلة")}</h2>{chips("fits", FITS)}
        <label className="block space-y-2">{tr("Maximum budget (USD, optional)", "الميزانية القصوى بالدولار، اختيارية")}
          <Input type="number" min="0" max="1000000" step="0.01" value={budget} onChange={e => setBudget(e.target.value)} /></label>
        <h2 className="font-semibold">{tr("Styles to avoid", "الأنماط غير المفضلة")}</h2>{chips("excludedStyles", STYLES)}
      </>}
      {step === 2 && <><p>{tr("When do you wear these looks?", "متى ترتدي هذه الإطلالات؟")}</p>{chips("occasions", OCCASIONS)}</>}
      {step === 3 && <><p>{tr("Fit and size are optional. Size availability is checked separately from style matching.", "القصة والمقاس اختياريان. يُفحص توفر المقاس بصورة مستقلة عن توافق الأسلوب.")}</p>
        {chips("fits", FITS)}<label className="block space-y-2">{tr("Sizes, separated by commas", "المقاسات مفصولة بفواصل")}
          <Input placeholder="S, M, 42" value={sizes} onChange={e => setSizes(e.target.value)} /></label></>}
      {step === 4 && <><h2 className="text-xl font-bold">{tr("Review your style mix", "راجع مزيج أسلوبك")}</h2>
        {styleMix(unknown ? [] : profile.styles).map(({ style, share }, i) => <div key={style}>
          <div className="flex justify-between"><span>{i === 0 ? tr("Primary style", "النمط الأساسي") : tr("Secondary style", "نمط ثانوي")} · {style}</span>
          <span>{Math.round(share * 100)}%</span></div><div className="mt-2 h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-purple-500" style={{ width: share * 100 + "%" }} /></div></div>)}
        {!profile.styles.length && <p>{tr("Your feed will start with a general selection.", "سيبدأ موجزك بمجموعة عامة.")}</p>}
        <p className="text-sm text-muted-foreground">{[...profile.colors, ...profile.categories, ...profile.occasions, ...profile.fits].join(" · ")}</p>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={profile.useBehavior}
          onChange={e => setProfile(p => ({ ...p, useBehavior: e.target.checked }))} />
          {tr("Use my explicit recommendation feedback to improve ranking. I can turn this off anytime.", "استخدم ملاحظاتي الصريحة لتحسين ترتيب التوصيات. يمكنني إيقاف ذلك في أي وقت.")}</label></>}
      {error && <p role="alert" className="text-red-400">{error}</p>}
      <footer className="flex flex-wrap justify-between gap-3 border-t border-border pt-4">
        <Button type="button" variant="outline" disabled={step === 0 || busy} onClick={() => { setError(""); setStep(s => s - 1); }}>{tr("Back", "رجوع")}</Button>
        <div className="flex gap-2">{step < 4 && <Button variant="ghost" onClick={next}>{tr("Skip", "تخطي")}</Button>}
          {step < 4 ? <Button onClick={next}>{tr("Continue", "متابعة")}</Button> :
            <Button disabled={busy} onClick={() => void finish()}>{busy ? tr("Saving…", "جار الحفظ…") : tr("Generate DNA & open feed", "إنشاء البصمة وفتح الموجز")}</Button>}</div>
      </footer>
    </section>}
  </main>;
}
