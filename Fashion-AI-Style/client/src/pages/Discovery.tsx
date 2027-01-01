import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { authFetch } from "@/lib/auth-fetch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CATEGORIES, STYLES, type RankedCandidate } from "@shared/style-discovery";

const reasons: Record<string, [string, string]> = {
  style: ["Your style", "أسلوبك"], color: ["Favorite color", "لون مفضل"], category: ["Favorite category", "فئة مفضلة"],
  brand: ["Favorite brand", "علامة مفضلة"], budget: ["Within budget", "ضمن الميزانية"],
  fit: ["Preferred cut", "قصة مفضلة"], occasion: ["Occasion match", "توافق المناسبة"], feedback: ["Your feedback", "ملاحظاتك"],
};
type DiscoveryPage = { items: (RankedCandidate & { sizeMatch?: "match" | "no-match" | "unknown"; liked?: boolean })[];
  personalized: boolean; feedbackEnabled?: boolean; nextOffset: number | null };
export default function Discovery() {
  const { language } = useTheme(), { firebaseUser, loading } = useAuth();
  const ar = language === "arabic", tr = (en: string, arabic: string) => ar ? arabic : en;
  const [kind, setKind] = useState<"all" | "product" | "post">("all");
  const [search, setSearch] = useState(""), [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [style, setStyle] = useState("");
  const [lastHidden, setLastHidden] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [saving, setSaving] = useState(false);
  const client = useQueryClient();
  useEffect(() => { const timer = window.setTimeout(() => setQuery(search.trim()), 300); return () => window.clearTimeout(timer); }, [search]);
  const uid = firebaseUser?.uid;
  const feed = useInfiniteQuery<DiscoveryPage>({
    queryKey: ["discovery", uid, kind, query, category, style],
    enabled: !loading,
    initialPageParam: 0,
    getNextPageParam: last => last.nextOffset ?? undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ kind, q: query, category, style, paged: "1", offset: String(pageParam) });
      const url = "/api/discover?" + params.toString();
      const response = uid ? await authFetch(url) : await fetch(url);
      if (!response.ok) throw Error("Discovery unavailable");
      return response.json() as Promise<DiscoveryPage>;
    },
  });
  const items = feed.data?.pages.flatMap(p => p.items) || [];
  const personalized = feed.data?.pages[0]?.personalized;
  const feedbackEnabled = feed.data?.pages[0]?.feedbackEnabled;
  async function setLiked(id: string, liked: boolean) {
    if (saving) return;
    setSaving(true); setFeedbackError("");
    try {
      const r = await authFetch("/api/me/experience/feedback", { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: id, liked }) });
      if (!r.ok) throw Error();
      await client.invalidateQueries({ queryKey: ["discovery", uid] });
    } catch { setFeedbackError(tr("Could not save your feedback.", "تعذر حفظ ملاحظتك.")); }
    finally { setSaving(false); }
  }
  async function setHidden(key: string, hidden: boolean) {
    if (!uid || saving) return;
    setSaving(true); setFeedbackError("");
    try {
      const r = await authFetch("/api/me/discovery/hidden", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, hidden }) });
      if (!r.ok) throw Error();
      setLastHidden(hidden ? key : "");
      await client.invalidateQueries({ queryKey: ["discovery", uid] });
    } catch { setFeedbackError(tr("Could not update this recommendation.", "تعذر تحديث هذه التوصية.")); }
    finally { setSaving(false); }
  }
  return <main dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-[#0b0b0e] px-4 pb-20 text-white">
    <section className="mx-auto max-w-7xl space-y-4 py-12 sm:py-16">
      <p className="inline-flex rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-purple-300">GenFashion Discovery</p>
      <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">{tr("Discover your style", "اكتشف أسلوبك")}</h1>
      <p className="max-w-2xl text-lg text-zinc-400">{tr("Explore fashion pieces and community looks in one feed.", "استكشف قطع الأزياء وإطلالات المجتمع في موجز واحد.")}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Link href={uid ? "/profile" : "/signup"} className="rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold hover:bg-purple-500">{uid ? tr("Edit Style DNA", "تعديل بصمة الأسلوب") : tr("Create your Style DNA", "أنشئ بصمة أسلوبك")}</Link>
        <span className="text-sm text-zinc-400">{personalized ? tr("Personalized for you", "مخصص لك") : tr("General collection", "مجموعة عامة")}</span>
      </div>
    </section>
    <section className="mx-auto max-w-7xl space-y-5 border-t border-white/10 pt-6">
      <div className="flex flex-wrap gap-3">
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder={tr("Search styles, products or brands", "ابحث عن أسلوب أو منتج أو علامة")}
          aria-label={tr("Search discovery", "البحث في الاكتشاف")} className="h-11 max-w-md border-white/15 bg-white/5 text-white" />
        <select value={category} onChange={e => setCategory(e.target.value)} disabled={kind === "post"}
          aria-label={tr("Category", "الفئة")} className="rounded-xl border border-white/15 bg-[#17171c] px-3 text-sm text-white">
          <option value="">{tr("All categories", "كل الفئات")}</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label={tr("Style", "الأسلوب")} value={style} onChange={e => setStyle(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#17171c] px-3 text-sm text-white">
          <option value="">{tr("All styles", "كل الأنماط")}</option>{STYLES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {([["all", tr("All", "الكل")], ["product", tr("Products", "المنتجات")], ["post", tr("Community", "المجتمع")]] as const).map(([k, label]) =>
          <button key={k} aria-pressed={kind === k} onClick={() => { setKind(k); setCategory(""); }}
            className={"rounded-full border px-4 py-2 text-sm font-semibold " + (kind === k ? "border-purple-500 bg-purple-600" : "border-white/10 bg-white/5 text-zinc-300")}>{label}</button>)}
      </div>
      {lastHidden && <p role="status" className="text-sm text-purple-300">{tr("Recommendation hidden.", "تم إخفاء التوصية.")}{" "}
        <button disabled={saving} className="underline" onClick={() => void setHidden(lastHidden, false)}>{tr("Undo", "تراجع")}</button></p>}
      {feedbackError && <p role="alert" className="text-red-300">{feedbackError}</p>}
      {feed.isLoading ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-white/5" />)}</div> :
        feed.isError ? <div role="alert" className="space-y-3 rounded-xl border border-white/10 p-6"><p>{tr("Could not load discovery.", "تعذر تحميل الاكتشاف.")}</p><Button onClick={() => feed.refetch()}>{tr("Retry", "إعادة المحاولة")}</Button></div> :
        !items.length ? <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-zinc-400">{tr("No matches. Try clearing filters or editing your preferences.", "لا توجد نتائج. جرّب مسح الفلاتر أو تعديل تفضيلاتك.")}
          <button className="mt-3 block text-purple-300 underline" onClick={() => { setSearch(""); setQuery(""); setCategory(""); setStyle(""); setKind("all"); }}>{tr("Clear filters", "مسح الفلاتر")}</button></div> :
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {items.map(item => <article key={item.key} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#15151a]">
            <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-br from-purple-950 to-zinc-900">
              {item.image ? <img src={item.image} alt={item.title} loading="lazy" onError={e => { e.currentTarget.style.display = "none"; }}
                className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-4xl text-purple-300/50">GF</div>}
              <span className="absolute start-2 top-2 rounded-full bg-black/75 px-3 py-1 text-xs">{item.kind === "product" ? tr("Product", "منتج") : tr("Look", "إطلالة")}</span>
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
              <p className="text-xs font-semibold text-purple-300">{item.style || tr("Community", "المجتمع")}</p>
              <h2 className="break-words font-bold">{item.title}</h2>
              <p className="text-sm text-zinc-400">{item.kind === "product" ? (item.brand + " · $" + item.price?.toFixed(2)) : item.author}</p>
              {!!item.reasons.length && <p className="text-xs text-zinc-400">{item.reasons.map(r => reasons[r]?.[ar ? 1 : 0] || r).join(" · ")}</p>}
              {item.kind === "product" && item.sizeMatch && item.sizeMatch !== "unknown" && <p className="text-xs text-zinc-400">
                {item.sizeMatch === "match" ? tr("A preferred size is listed", "يتوفر مقاس مفضل ضمن القائمة") : tr("Preferred size not listed", "المقاس المفضل غير مدرج")}</p>}
              <Link href={item.kind === "product" ? "/marketplace?product=" + encodeURIComponent(item.sourceId) : "/social?post=" + encodeURIComponent(item.sourceId)}
                className="mt-auto rounded-xl border border-white/10 px-3 py-2 text-center text-sm font-semibold hover:border-purple-500 hover:bg-purple-600">
                {tr("View details", "عرض التفاصيل")}
              </Link>
              {uid && <button disabled={saving} onClick={() => void setHidden(item.key, true)} className="text-xs text-zinc-400 hover:text-purple-300">{tr("Hide recommendation", "إخفاء التوصية")}</button>}
              {feedbackEnabled && item.kind === "product" && <button disabled={saving} aria-pressed={!!item.liked}
                onClick={() => void setLiked(item.sourceId, !item.liked)} className="text-xs text-purple-300">
                {item.liked ? tr("Remove style feedback", "إزالة ملاحظة الذوق") : tr("More like this", "أعطني المزيد مثل هذا")}</button>}
            </div>
          </article>)}
        </div>}
      {feed.hasNextPage && <Button variant="outline" disabled={feed.isFetchingNextPage} onClick={() => void feed.fetchNextPage()}>{tr("Show more", "عرض المزيد")}</Button>}
      <p className="text-xs text-zinc-500">{tr("Product catalog currently uses demonstration data.", "يستخدم كتالوج المنتجات بيانات تجريبية حالياً.")}</p>
    </section>
  </main>;
}

