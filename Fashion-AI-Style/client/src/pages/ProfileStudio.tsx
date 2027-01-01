import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { authFetch } from "@/lib/auth-fetch";
import { safeReturnPath } from "@shared/return-path";
import { auth } from "@/lib/firebase";
import { updateProfile } from "firebase/auth";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  STYLES, COLORS, CATEGORIES, OCCASIONS, FITS, DEFAULT_PROFILE, styleMix, type ExperienceProfile,
} from "@shared/style-discovery";

export default function ProfileStudio({ onboarding = false }: { onboarding?: boolean }) {
  const { firebaseUser, loading } = useAuth();
  const { language } = useTheme();
  const ar = language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [, navigate] = useLocation();
  const client = useQueryClient();
  const [profile, setProfile] = useState<ExperienceProfile>({ ...DEFAULT_PROFILE });
  const [suggested, setSuggested] = useState<string[]>([]);
  const [brands, setBrands] = useState("");
  const [budget, setBudget] = useState("");
  const [minBudget, setMinBudget] = useState("");
  const [sizes, setSizes] = useState("");
  const [fetching, setFetching] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const [resetting, setResetting] = useState(false);
  function moveStyle(index: number, delta: number) {
    setProfile(p => {
      const styles = [...p.styles], target = index + delta;
      if (target < 0 || target >= styles.length) return p;
      [styles[index], styles[target]] = [styles[target], styles[index]];
      return { ...p, styles };
    });
    setNotice("");
  }
  async function resetHidden() {
    if (!window.confirm(tr("Restore all hidden recommendations?", "استعادة كل التوصيات المخفية؟"))) return;
    setResetting(true); setError(""); setNotice("");
    try {
      const r = await authFetch("/api/me/discovery/hidden", { method: "DELETE" });
      if (!r.ok) throw Error();
      await client.invalidateQueries({ queryKey: ["discovery"] });
      setNotice(tr("Hidden recommendations restored.", "تمت استعادة التوصيات المخفية."));
    } catch { setError(tr("Could not restore recommendations.", "تعذر استعادة التوصيات.")); }
    finally { setResetting(false); }
  }
  async function deleteDna() {
    if (!window.confirm(tr("Delete your saved Style DNA and recommendation feedback? Your account and public profile will remain.",
      "حذف بصمة أسلوبك وملاحظات التوصيات المحفوظة؟ سيبقى حسابك وملفك العام."))) return;
    setResetting(true); setError(""); setNotice("");
    try {
      const r = await authFetch("/api/me/style-dna", { method: "DELETE" });
      if (!r.ok) throw Error();
      setProfile(p => ({ ...DEFAULT_PROFILE, displayName: p.displayName, bio: p.bio, publicProfile: p.publicProfile }));
      setBrands(""); setBudget(""); setMinBudget(""); setSizes(""); setSuggested([]);
      await client.invalidateQueries({ queryKey: ["discovery"] });
      setNotice(tr("Saved Style DNA deleted.", "تم حذف بصمة الأسلوب المحفوظة."));
    } catch { setError(tr("Could not delete Style DNA.", "تعذر حذف بصمة الأسلوب.")); }
    finally { setResetting(false); }
  }
  useEffect(() => {
    if (!firebaseUser) return;
    let active = true; setFetching(true); setError(""); setReady(false);
    authFetch("/api/me/experience").then(async r => {
      if (!r.ok) throw Error("load");
      return r.json() as Promise<{ profile: ExperienceProfile; suggestedStyles: string[] }>;
    }).then(data => {
      if (!active) return;
      const selectedStyles = [...new Set(data.profile.styles || [])];
      const next = { ...data.profile, styles: selectedStyles,
        excludedStyles: (data.profile.excludedStyles || []).filter(style => !selectedStyles.includes(style)),
        displayName: data.profile.displayName || firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "" };
      setProfile(next); setSuggested(data.suggestedStyles || []); setBrands(next.brands.join(", "));
      setBudget(next.maxPrice === null ? "" : String(next.maxPrice)); setReady(true);
      setMinBudget(next.minPrice == null ? "" : String(next.minPrice)); setSizes((next.sizes || []).join(", "));
    }).catch(() => { if (active) setError("Could not load your profile. Please retry."); })
      .finally(() => { if (active) setFetching(false); });
    return () => { active = false; };
  }, [firebaseUser?.uid, retry]);
  function toggle(field: "styles" | "colors" | "categories" | "excludedStyles" | "occasions" | "fits", value: string) {
    setProfile(p => {
      const adding = !p[field].includes(value);
      const next = { ...p, [field]: adding ? [...p[field], value] : p[field].filter(x => x !== value) };
      if (adding && field === "styles") next.excludedStyles = next.excludedStyles.filter(x => x !== value);
      if (adding && field === "excludedStyles") next.styles = next.styles.filter(x => x !== value);
      return next;
    });
    setNotice("");
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (saving) return;
    setError(""); setNotice("");
    const maxPrice = budget.trim() ? Number(budget) : null;
    const minPrice = minBudget.trim() ? Number(minBudget) : null;
    const parsedSizes = [...new Set(sizes.split(",").map(s => s.trim()).filter(Boolean))];
    if (minPrice !== null && (!Number.isFinite(minPrice) || minPrice < 0 || maxPrice !== null && minPrice > maxPrice) ||
      parsedSizes.length > 20 || parsedSizes.some(s => s.length > 20)) {
      setError(tr("Check your budget range and sizes.", "تحقق من نطاق الميزانية والمقاسات.")); return;
    }
    if (profile.displayName.trim().length < 2 || (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0))) {
      setError(tr("Enter a name and a valid budget.", "أدخل اسماً وميزانية صالحة.")); return;
    }
    if (profile.styles.some(s => profile.excludedStyles.includes(s))) {
      setError(tr("A style cannot be both preferred and excluded.", "لا يمكن اختيار النمط نفسه ضمن المفضل والمستبعد.")); return;
    }
    const payload = { ...profile, displayName: profile.displayName.trim(), maxPrice, minPrice, sizes: parsedSizes,
      brands: Array.from(new Set(brands.split(",").map(v => v.trim()).filter(Boolean))) };
    setSaving(true);
    try {
      const res = await authFetch("/api/me/experience", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) throw Error(tr("Could not save your profile. Check the fields and retry.", "تعذر حفظ الملف. تحقق من الحقول وحاول مجدداً."));
      const data = await res.json() as { profile: ExperienceProfile };
      setProfile(data.profile); setBrands(data.profile.brands.join(", "));
      if (auth.currentUser) void updateProfile(auth.currentUser, { displayName: data.profile.displayName }).catch(() => {});
      await client.invalidateQueries({ queryKey: ["discovery"] });
      setNotice(tr("Profile saved.", "تم حفظ الملف."));
      if (onboarding) navigate(safeReturnPath(new URLSearchParams(window.location.search).get("next")) || "/discover");
    } catch (err) { setError(err instanceof Error ? err.message : tr("Save failed.", "تعذر الحفظ.")); }
    finally { setSaving(false); }
  }
  const chips = (field: "styles" | "colors" | "categories" | "excludedStyles" | "occasions" | "fits", values: readonly string[]) =>
    <div className="flex flex-wrap gap-2">{values.map(v => <button key={v} type="button" aria-pressed={profile[field].includes(v)}
      onClick={() => toggle(field, v)} className={"rounded-full border px-3 py-1.5 text-sm transition " +
        (profile[field].includes(v) ? "border-purple-500 bg-purple-600 text-white" : "border-border bg-muted/40 hover:bg-muted")}>{v}</button>)}</div>;
  if (loading || fetching) return <div className="p-12 text-center">{tr("Loading profile…", "جارٍ تحميل الملف…")}</div>;
  if (!firebaseUser) return <div className="mx-auto max-w-lg space-y-4 p-10 text-center"><h1 className="text-2xl font-bold">{tr("Your Style DNA", "بصمة أسلوبك")}</h1>
    <Link href="/signin" className="text-purple-400 underline">{tr("Sign in to edit your profile", "سجل الدخول لتعديل ملفك")}</Link></div>;
  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto max-w-4xl space-y-6 px-4 py-10">
    <header className="rounded-3xl border border-purple-500/20 bg-gradient-to-br from-purple-950/50 to-background p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-widest text-purple-400">GenFashion / Style DNA</p>
      <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{tr("Your profile and style", "ملفك وبصمة أسلوبك")}</h1>
      <p className="mt-2 text-muted-foreground">{tr("Choose what shapes your discovery experience. You can change it anytime.", "اختر ما يحدد تجربة الاكتشاف ويمكنك تعديله في أي وقت.")}</p>
    </header>
    {!ready ? <div role="alert" className="space-y-3"><p>{error}</p><Button onClick={() => setRetry(r => r + 1)}>{tr("Retry", "إعادة المحاولة")}</Button></div> :
    <form onSubmit={save} className="space-y-5">
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-xl font-bold">{tr("Profile", "الملف الشخصي")}</h2>
        <div className="space-y-2"><Label htmlFor="display-name">{tr("Display name", "الاسم المعروض")}</Label>
          <Input id="display-name" required maxLength={80} value={profile.displayName} onChange={e => setProfile({ ...profile, displayName: e.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor="bio">{tr("Bio", "نبذة")}</Label>
          <textarea id="bio" maxLength={300} value={profile.bio} onChange={e => setProfile({ ...profile, bio: e.target.value })}
            className="min-h-20 w-full rounded-xl border border-border bg-background p-3 text-sm" /></div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 accent-purple-600" checked={profile.publicProfile}
          onChange={e => setProfile({ ...profile, publicProfile: e.target.checked })} />
          {tr("Make my public profile and bio visible to others.", "إظهار ملفي العام ونبذتي للآخرين.")}</label>
      </section>
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-xl font-bold">My Style DNA</h2>
        {onboarding && <div className="space-y-2 rounded-xl bg-purple-500/10 p-4">
          <p className="text-sm font-semibold">{tr("Quick start · choose a starting mix", "بداية سريعة · اختر مزيجاً أولياً")}</p>
          <div className="flex flex-wrap gap-2">{([
            ["Everyday", "يومي", ["Casual", "Minimalist", "Streetwear"]],
            ["Tailored", "رسمي", ["Executive", "Classic Preppy", "Minimalist"]],
            ["Creative", "إبداعي", ["Bold", "Avant-Garde", "Vintage"]],
          ] as const).map(([en, arabic, styles]) => <button key={en} type="button" className="rounded-full border border-purple-500/40 px-3 py-1 text-sm"
            onClick={() => { setProfile(p => ({ ...p, styles: [...styles], excludedStyles: p.excludedStyles.filter(s => !(styles as readonly string[]).includes(s)) })); setNotice(tr("Starting mix selected. Adjust it before saving.", "تم اختيار المزيج الأولي. عدّله قبل الحفظ.")); }}>
            {tr(en, arabic)}</button>)}</div>
        </div>}
        <p className="text-sm text-muted-foreground">{tr("Select styles in order of preference. The first receives the strongest match weight.", "اختر الأنماط بالترتيب المفضل. يحصل الاختيار الأول على أعلى وزن.")}</p>
        {chips("styles", STYLES)}
        {!!suggested.length && <Button type="button" variant="outline" onClick={() => {
          setProfile(p => ({ ...p, styles: suggested.slice(0, 3), excludedStyles: p.excludedStyles.filter(x => !suggested.slice(0, 3).includes(x)) }));
          setNotice(tr("Quiz suggestions applied. Save to keep them.", "تم تطبيق اقتراحات الاختبار. احفظ لاعتمادها."));
        }}>{tr("Use quiz suggestions", "استخدم اقتراحات الاختبار")}</Button>}
        <div className="rounded-xl bg-purple-500/10 p-4 text-sm">
          <strong className="text-purple-400">{tr("Your style mix", "مزيج أسلوبك")}</strong>
          {profile.styles.length ? <div className="mt-3 space-y-3">{styleMix(profile.styles).map(({ style: s, share }, i) => <div key={s} className="space-y-1">
            <div className="flex items-center gap-2"><span className="flex-1">{i + 1}. {s} · {(share * 100).toFixed(0)}%</span>
              <button type="button" disabled={i === 0} aria-label={tr("Move up", "تحريك لأعلى")} onClick={() => moveStyle(i, -1)} className="rounded border px-2 disabled:opacity-30">↑</button>
              <button type="button" disabled={i === profile.styles.length - 1} aria-label={tr("Move down", "تحريك لأسفل")} onClick={() => moveStyle(i, 1)} className="rounded border px-2 disabled:opacity-30">↓</button></div>
            <div className="h-2 overflow-hidden rounded-full bg-purple-950/30"><div className="h-full rounded-full bg-purple-500" style={{ width: (share * 100) + "%" }} /></div>
          </div>)}</div> :
            <p className="mt-2 text-muted-foreground">{tr("Select a style to build your DNA.", "اختر نمطاً لبناء بصمتك.")}</p>}
        </div>
        <h3 className="font-semibold">{tr("Favorite colors", "الألوان المفضلة")}</h3>{chips("colors", COLORS)}
        <h3 className="font-semibold">{tr("Categories", "الفئات")}</h3>{chips("categories", CATEGORIES)}
        <h3 className="font-semibold">{tr("Occasions", "المناسبات")}</h3>{chips("occasions", OCCASIONS)}
        <h3 className="font-semibold">{tr("Fit preferences", "تفضيلات القصة")}</h3>{chips("fits", FITS)}
        <div className="space-y-2"><Label htmlFor="sizes">{tr("Preferred sizes (optional)", "المقاسات المفضلة اختيارياً")}</Label>
          <Input id="sizes" value={sizes} onChange={e => setSizes(e.target.value)} placeholder="S, M, 42" /></div>
        <div className="space-y-2"><Label htmlFor="brands">{tr("Favorite brands", "العلامات المفضلة")}</Label>
          <Input id="brands" value={brands} onChange={e => setBrands(e.target.value)} placeholder="Nike, Zara" maxLength={600} />
          <p className="text-xs text-muted-foreground">{tr("Separate brands with commas.", "افصل العلامات بفواصل.")}</p></div>
        <div className="space-y-2"><Label htmlFor="budget">{tr("Maximum product price (USD)", "أقصى سعر للمنتج بالدولار")}</Label>
          <Input id="budget" type="number" min="0" max="1000000" step="0.01" value={budget} onChange={e => setBudget(e.target.value)} placeholder={tr("No limit", "بلا حد")} /></div>
        <div className="space-y-2"><Label htmlFor="min-budget">{tr("Minimum product price (USD)", "أدنى سعر للمنتج بالدولار")}</Label>
          <Input id="min-budget" type="number" min="0" max="1000000" step="0.01" value={minBudget} onChange={e => setMinBudget(e.target.value)} /></div>
        <h3 className="font-semibold">{tr("Excluded styles", "الأنماط المستبعدة")}</h3>{chips("excludedStyles", STYLES)}
      </section>
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-xl font-bold">{tr("Discovery controls", "التحكم في الاكتشاف")}</h2>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 accent-purple-600" checked={profile.personalization}
          onChange={e => setProfile({ ...profile, personalization: e.target.checked })} />
          <span>{tr("Personalize recommendations using my selected preferences.", "خصص التوصيات باستخدام تفضيلاتي المختارة.")}</span></label>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 accent-purple-600" checked={profile.includeSocial}
          onChange={e => setProfile({ ...profile, includeSocial: e.target.checked })} />
          {tr("Include community posts in Discovery.", "أدرج منشورات المجتمع في الاكتشاف.")}</label>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={profile.useBehavior}
          onChange={e => setProfile({ ...profile, useBehavior: e.target.checked, preferredProducts: e.target.checked ? profile.preferredProducts : [] })} />
          {tr("Use my explicit product feedback to improve recommendations.", "استخدم ملاحظاتي الصريحة على المنتجات لتحسين التوصيات.")}</label>
        <p className="text-xs text-muted-foreground">{tr("Browsing activity is not tracked for ranking.", "لا يُتتبع نشاط التصفح لترتيب النتائج.")}</p>
        <button type="button" disabled={resetting} onClick={() => void resetHidden()} className="text-sm text-purple-400 underline">{tr("Restore hidden recommendations", "استعادة التوصيات المخفية")}</button>
        <button type="button" disabled={resetting} onClick={() => void deleteDna()} className="text-sm text-red-400 underline">{tr("Delete saved Style DNA", "حذف بصمة الأسلوب المحفوظة")}</button>
        <button type="button" className="text-sm text-purple-400 underline" onClick={() => {
          if (!window.confirm(tr("Clear style preferences in this form?", "مسح تفضيلات الأسلوب في هذا النموذج؟"))) return;
          setProfile(p => ({ ...p, styles: [], colors: [], categories: [], brands: [], excludedStyles: [], maxPrice: null,
            minPrice: null, occasions: [], fits: [], sizes: [], useBehavior: false, preferredProducts: [], personalization: false }));
          setBrands(""); setBudget(""); setMinBudget(""); setSizes(""); setNotice(tr("Preferences cleared. Save to confirm.", "تم مسح التفضيلات. احفظ للتأكيد."));
        }}>{tr("Reset style preferences", "إعادة ضبط تفضيلات الأسلوب")}</button>
      </section>
      {error && <p role="alert" className="text-red-400">{error}</p>}{notice && <p role="status" className="text-purple-400">{notice}</p>}
      <div className="flex flex-wrap gap-3"><Button disabled={saving} type="submit" className="bg-purple-600 text-white hover:bg-purple-500">{saving ? tr("Saving…", "جارٍ الحفظ…") : tr("Save profile", "حفظ الملف")}</Button>
        {!onboarding && <Link href="/discover" className="rounded-xl border border-border px-4 py-2 text-sm">{tr("Open Discovery", "فتح الاكتشاف")}</Link>}</div>
    </form>}
  </main>;
}

