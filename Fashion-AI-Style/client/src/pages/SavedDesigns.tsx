import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { authFetch } from "@/lib/auth-fetch";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { Copy, FolderHeart, Heart, Loader2, Plus, Share2, Sparkles, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";

type Kind = "outfit" | "concept" | "saved" | "moodboard" | "draft";
type Design = { id: string; ownerUid: string; title: string; prompt: string; imageUrl: string; kind: Kind; favorite: boolean;
  metadata?: Record<string, any>; sourceIds?: string[]; createdAt: number; updatedAt: number };
const tabs: { id: string; label: string }[] = [
  { id: "all", label: "All work" }, { id: "outfit", label: "Generated outfits" }, { id: "concept", label: "Fashion concepts" },
  { id: "saved", label: "Saved designs" }, { id: "moodboard", label: "Moodboards" }, { id: "draft", label: "Draft projects" }, { id: "favorites", label: "Favorites" },
];
const draftImage = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><defs><linearGradient id="g"><stop stop-color="#21152e"/><stop offset="1" stop-color="#0d0c10"/></linearGradient></defs><rect width="320" height="240" rx="20" fill="url(#g)"/><path d="M160 72v80m-40-40h80" stroke="#c084fc" stroke-width="3" stroke-linecap="round"/><text x="160" y="190" text-anchor="middle" fill="#b6a6c6" font-family="Arial" font-size="12" letter-spacing="2">DESIGN DRAFT</text></svg>');
export default function SavedDesigns() {
  const { firebaseUser } = useAuth(), ar = useTheme().language === "arabic";
  const tr = (en: string, a: string) => ar ? a : en;
  const [designs, setDesigns] = useState<Design[]>([]), [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [tab, setTab] = useState("all"), [selected, setSelected] = useState<string[]>([]), [busy, setBusy] = useState("");
  const [ratings, setRatings] = useState<Record<string, "like" | "dislike">>({});
  const load = useCallback(async () => {
    if (!firebaseUser) { setDesigns([]); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const r = await authFetch(`/api/designs?userId=${encodeURIComponent(firebaseUser.uid)}`);
      const data = await r.json().catch(() => []);
      if (!r.ok || !Array.isArray(data)) throw Error();
      setDesigns(data);
    } catch { setError(tr("Your library could not be loaded. Refresh to try again.", "تعذر تحميل مكتبتك. حدّث الصفحة وحاول مجدداً.")); }
    finally { setLoading(false); }
  }, [firebaseUser, ar]);
  useEffect(() => { void load(); }, [load]);
  const shown = useMemo(() => designs.filter(d => tab === "all" || (tab === "favorites" ? d.favorite : d.kind === tab)), [designs, tab]);
  async function toggleFavorite(d: Design) {
    setBusy(d.id);
    try { const r = await authFetch(`/api/designs/${encodeURIComponent(d.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ favorite: !d.favorite }) }); if (!r.ok) throw Error(); await load(); }
    catch { setError(tr("Could not update favorite.", "تعذر تحديث المفضلة.")); } finally { setBusy(""); }
  }
  async function remove(d: Design) {
    if (!window.confirm(tr("Delete this creation from your library?", "هل تريد حذف هذا العمل من مكتبتك؟"))) return;
    setBusy(d.id);
    try { const r = await authFetch(`/api/designs/${encodeURIComponent(d.id)}`, { method: "DELETE" }); if (!r.ok) throw Error(); setSelected(s => s.filter(id => id !== d.id)); await load(); }
    catch { setError(tr("Could not delete this creation.", "تعذر حذف هذا العمل.")); } finally { setBusy(""); }
  }
  async function duplicate(d: Design) {
    if (!firebaseUser) return;
    setBusy(d.id);
    try {
      const r = await authFetch("/api/designs/save", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: firebaseUser.uid, title: `${d.title} — Copy`, prompt: d.prompt, imageUrl: d.imageUrl,
          kind: "draft", metadata: d.metadata || {}, sourceIds: [d.id] }) });
      if (!r.ok) throw Error(); await load();
    } catch { setError(tr("Could not duplicate this creation.", "تعذر نسخ هذا العمل.")); } finally { setBusy(""); }
  }
  async function share(d: Design) {
    const text = `${d.title}\n${d.prompt}`;
    try {
      if (navigator.share) await navigator.share({ title: d.title, text });
      else { await navigator.clipboard.writeText(text); setError(tr("Design description copied to clipboard.", "نُسخ وصف التصميم.")); }
    } catch (e) { if ((e as Error).name !== "AbortError") setError(tr("Sharing is unavailable in this browser.", "المشاركة غير متاحة في هذا المتصفح.")); }
  }
  async function rate(d: Design, rating: "like" | "dislike") {
    setBusy(d.id); setError("");
    try {
      const r = await authFetch("/api/ai/design-feedback", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ designId: d.id, rating }) });
      if (!r.ok) throw Error();
      const data = await r.json(); setRatings(current => ({ ...current, [d.id]: rating }));
      if (!data.useForPersonalization) setError(tr("Thanks. Feedback is saved, and it will only shape future concepts when behavior-based personalization is enabled in your preferences.", "شكراً. حُفظ التقييم، ولن يؤثر في التصورات المستقبلية إلا عند تفعيل التخصيص المعتمد على التفاعلات من التفضيلات."));
    } catch { setError(tr("Could not save this rating.", "تعذر حفظ التقييم.")); } finally { setBusy(""); }
  }
  async function createMoodboard() {
    if (!firebaseUser || selected.length < 2) return;
    const items = designs.filter(d => selected.includes(d.id));
    setBusy("moodboard");
    try {
      const r = await authFetch("/api/designs/save", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: firebaseUser.uid, title: `Moodboard · ${new Date().toLocaleDateString()}`,
          prompt: items.map(d => d.title).join(" · "), imageUrl: items[0].imageUrl, kind: "moodboard", sourceIds: selected,
          metadata: { itemTitles: items.map(d => d.title) } }) });
      if (!r.ok) throw Error(); setSelected([]); setTab("moodboard"); await load();
    } catch { setError(tr("Could not create the moodboard.", "تعذر إنشاء لوحة الإلهام.")); } finally { setBusy(""); }
  }
  async function createDraft() {
    if (!firebaseUser) return;
    setBusy("draft"); setError("");
    try {
      const r = await authFetch("/api/designs/save", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: firebaseUser.uid, title: "Untitled design", prompt: "Start your design brief and choose a direction.",
          imageUrl: draftImage, kind: "draft", metadata: {} }) });
      if (!r.ok) throw Error(); await load(); setTab("draft");
    } catch { setError(tr("Could not create a draft.", "تعذر إنشاء المسودة.")); } finally { setBusy(""); }
  }

  if (!firebaseUser) return <main className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-center justify-center gap-4 px-4 text-center"><FolderHeart className="h-10 w-10 text-purple-400"/><h1 className="text-3xl font-bold">{tr("My Studio", "استوديو أعمالي")}</h1><p className="text-muted-foreground">{tr("Sign in to open your personal design library.", "سجّل الدخول لفتح مكتبة تصاميمك الشخصية.")}</p><Link href="/signin?next=%2Fsaved" className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white">{tr("Sign in", "تسجيل الدخول")}</Link></main>;
  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto min-h-screen max-w-7xl space-y-7 px-4 py-9 text-foreground sm:px-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-purple-400"><Sparkles className="h-4 w-4"/> PERSONAL CREATIVE SPACE</p><h1 className="mt-2 text-4xl font-extrabold">{tr("My Studio", "استوديو أعمالي")}</h1><p className="mt-2 text-muted-foreground">{tr("A home for your concepts, looks, favorites and works in progress.", "مساحة تجمع تصوراتك وإطلالاتك ومفضلاتك وأعمالك قيد التطوير.")}</p></div>
      <div className="flex flex-wrap gap-2"><button onClick={() => void createDraft()} disabled={busy === "draft"} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold disabled:opacity-50"><Plus className="h-4 w-4"/>{tr("New draft", "مسودة جديدة")}</button><Link href="/generate" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white"><Sparkles className="h-4 w-4"/>{tr("New concept", "تصور جديد")}</Link></div>
    </header>
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[
      [tr("All creations", "كل الأعمال"), designs.length], [tr("Concepts", "التصورات"), designs.filter(d => d.kind === "concept").length],
      [tr("Moodboards", "لوحات الإلهام"), designs.filter(d => d.kind === "moodboard").length], [tr("Favorites", "المفضلة"), designs.filter(d => d.favorite).length],
    ].map(([label, count]) => <div key={label} className="rounded-2xl border border-border bg-card/60 p-4"><p className="text-xs text-muted-foreground">{label}</p><strong className="mt-1 block text-2xl">{count}</strong></div>)}</section>
    <nav className="flex gap-2 overflow-x-auto border-b border-border pb-2">{tabs.map(t => <button key={t.id} onClick={() => setTab(t.id)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${tab === t.id ? "bg-purple-600 text-white" : "text-muted-foreground hover:bg-muted"}`}>{tr(t.label, ({ "all": "كل الأعمال", "outfit": "إطلالات مولّدة", "concept": "تصورات أزياء", "saved": "تصاميم محفوظة", "moodboard": "لوحات الإلهام", "draft": "مشاريع مسودة", "favorites": "المفضلة" } as Record<string, string>)[t.id])}</button>)}</nav>
    {selected.length > 1 && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-500/30 bg-purple-500/5 p-3"><span className="text-sm">{tr(`${selected.length} selected`, `تم تحديد ${selected.length}`)}</span><button disabled={busy === "moodboard"} onClick={() => void createMoodboard()} className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"><FolderHeart className="h-4 w-4"/>{tr("Create moodboard", "أنشئ لوحة إلهام")}</button></div>}
    {error && <p role="status" className="rounded-xl border border-border bg-muted/50 p-3 text-sm">{error}</p>}
    {loading ? <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-purple-400"/></div> : shown.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{shown.map(d => <article key={d.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted"><img src={d.imageUrl} alt={d.title} className="h-full w-full object-cover"/><span className="absolute start-3 top-3 rounded-full border border-white/10 bg-black/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">{d.kind}</span>
        <label className="absolute end-3 top-3 rounded-lg bg-black/65 p-2" title={tr("Select for moodboard", "حدد للوحة الإلهام")}><input type="checkbox" checked={selected.includes(d.id)} onChange={() => setSelected(s => s.includes(d.id) ? s.filter(id => id !== d.id) : [...s, d.id])} aria-label={tr("Select for moodboard", "حدد للوحة الإلهام")}/></label></div>
      <div className="space-y-3 p-4"><div><h2 className="line-clamp-1 font-semibold" title={d.title}>{d.title}</h2><p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">{d.prompt}</p><p className="mt-2 text-[11px] text-muted-foreground">{new Date(d.updatedAt || d.createdAt).toLocaleDateString()}</p></div>
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3"><Link href={`/generate?designId=${encodeURIComponent(d.id)}`} className="flex-1 rounded-lg bg-secondary px-3 py-2 text-center text-xs font-semibold hover:bg-secondary/80">{tr("Open / edit", "فتح / تعديل")}</Link>
          <button title={tr("Favorite", "أضف للمفضلة")} disabled={busy === d.id} onClick={() => void toggleFavorite(d)} className={`rounded-lg border border-border p-2 ${d.favorite ? "text-pink-400" : "text-muted-foreground"}`}><Heart className="h-4 w-4" fill={d.favorite ? "currentColor" : "none"}/></button>
          <button title={tr("Duplicate as draft", "نسخ كمسودة")} disabled={busy === d.id} onClick={() => void duplicate(d)} className="rounded-lg border border-border p-2 text-muted-foreground"><Copy className="h-4 w-4"/></button>
          <button title={tr("Share", "مشاركة")} onClick={() => void share(d)} className="rounded-lg border border-border p-2 text-muted-foreground"><Share2 className="h-4 w-4"/></button>
          <button title={tr("Delete", "حذف")} disabled={busy === d.id} onClick={() => void remove(d)} className="rounded-lg border border-border p-2 text-red-400"><Trash2 className="h-4 w-4"/></button></div>
        {d.kind === "concept" && <div className="flex items-center justify-between border-t border-border pt-3"><span className="text-xs text-muted-foreground">{tr("Help improve your design directions", "ساعدنا في تحسين اتجاهات التصميم")}</span><div className="flex gap-1">
          <button disabled={busy === d.id} onClick={() => void rate(d, "like")} title={tr("I like this concept", "أعجبني التصور")} className={`rounded-lg p-2 ${ratings[d.id] === "like" ? "text-emerald-400" : "text-muted-foreground"}`}><ThumbsUp className="h-4 w-4"/></button>
          <button disabled={busy === d.id} onClick={() => void rate(d, "dislike")} title={tr("I do not like this concept", "لم يعجبني التصور")} className={`rounded-lg p-2 ${ratings[d.id] === "dislike" ? "text-amber-400" : "text-muted-foreground"}`}><ThumbsDown className="h-4 w-4"/></button></div></div>}
      </div></article>)}</div> : <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center"><FolderHeart className="mx-auto h-10 w-10 text-purple-400/70"/><h2 className="mt-4 text-lg font-semibold">{tab === "all" ? tr("Your studio is ready for its first idea", "استوديوك جاهز لفكرتك الأولى") : tr("Nothing in this collection yet", "لا يوجد شيء في هذه المجموعة بعد")}</h2><p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{tr("Create a fashion concept, then save it here to revisit, refine and organize it.", "أنشئ تصوراً للأزياء واحفظه هنا لتعود إليه وتطوره وتنظمه.")}</p><Link href="/generate" className="mt-5 inline-flex rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white">{tr("Start designing", "ابدأ التصميم")}</Link></div>}
  </main>;
}
