import { useCallback, useEffect, useState } from "react";
import { Link } from "wouter";
import { authFetch } from "@/lib/auth-fetch";
import { useTheme } from "@/hooks/useTheme";

type Product = { id: string; name?: string; brand?: string; sellerId?: string; category?: string; price?: number; active?: boolean; moderationNote?: string };
type Report = { id: string; postId: string; reason: string; createdAt: number; post: { text?: string; authorName?: string; image?: string | null } | null };
export default function AdminModeration() {
  const ar = useTheme().language === "arabic", tr = (en: string, a: string) => ar ? a : en;
  const [products, setProducts] = useState<Product[]>([]), [reports, setReports] = useState<Report[]>([]);
  const [busy, setBusy] = useState(""), [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const [p, r] = await Promise.all([authFetch("/api/admin/products"), authFetch("/api/social/reports")]);
      if (!p.ok || !r.ok) throw Error();
      const [pd, rd] = await Promise.all([p.json(), r.json()]);
      setProducts(pd.products || []); setReports(rd.reports || []);
    } catch { setError(tr("Could not load moderation queues.", "تعذر تحميل قوائم المراجعة.")); }
  }, [ar]);
  useEffect(() => { void load(); }, [load]);
  async function moderateProduct(product: Product, active: boolean) {
    setBusy(product.id); setError("");
    try {
      const r = await authFetch("/api/admin/products/" + encodeURIComponent(product.id), { method: "PATCH",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active, note: active ? "" : "Disabled by platform moderation" }) });
      if (!r.ok) throw Error();
      await load();
    } catch { setError(tr("Product review failed. Refresh and retry.", "تعذرت مراجعة المنتج. حدّث الصفحة وحاول مجدداً.")); }
    finally { setBusy(""); }
  }
  async function resolveReport(report: Report, removePost: boolean) {
    setBusy(report.id); setError("");
    try {
      if (removePost) {
        const removed = await authFetch("/api/social/posts/" + encodeURIComponent(report.postId), { method: "DELETE" });
        if (!removed.ok && removed.status !== 404) throw Error();
      }
      const r = await authFetch("/api/social/reports/" + encodeURIComponent(report.id), { method: "PATCH" });
      if (!r.ok) throw Error();
      await load();
    } catch { setError(tr("Report action failed. Refresh and retry.", "تعذر تنفيذ الإجراء على البلاغ. حدّث الصفحة وحاول مجدداً.")); }
    finally { setBusy(""); }
  }
  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto max-w-6xl space-y-8 px-4 py-8 text-foreground">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><Link href="/admin" className="text-sm text-purple-400">{tr("← Admin dashboard", "← لوحة الإدارة")}</Link>
      <h1 className="mt-2 text-3xl font-bold">{tr("Product and content review", "مراجعة المنتجات والمحتوى")}</h1></div>
      <button onClick={() => void load()} className="rounded-lg border border-border px-4 py-2">{tr("Refresh", "تحديث")}</button></div>
    {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-red-300">{error}</p>}
    <section className="space-y-3"><h2 className="text-xl font-semibold">{tr("Products", "المنتجات")} <span className="text-sm text-muted-foreground">({products.length})</span></h2>
      {!products.length && <p className="text-muted-foreground">{tr("No products in the review queue.", "لا توجد منتجات في قائمة المراجعة.")}</p>}
      <div className="grid gap-3 md:grid-cols-2">{products.map(p => <article key={p.id} className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{p.name || tr("Unnamed product", "منتج بلا اسم")}</h3>
          <p className="text-sm text-muted-foreground">{p.brand || p.sellerId} · {p.category || tr("Uncategorized", "بلا تصنيف")} · ${Number(p.price || 0).toFixed(2)}</p>
          <p className={p.active ? "mt-2 text-xs text-emerald-400" : "mt-2 text-xs text-amber-400"}>{p.active ? tr("Visible", "ظاهر") : tr("Hidden", "مخفي")}</p>
        </div><button disabled={busy === p.id} onClick={() => void moderateProduct(p, !p.active)} className="shrink-0 rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-50">
          {busy === p.id ? "…" : p.active ? tr("Hide product", "إخفاء المنتج") : tr("Publish product", "إظهار المنتج")}</button></div>
      </article>)}</div>
    </section>
    <section className="space-y-3"><h2 className="text-xl font-semibold">{tr("Reported posts", "المنشورات المبلّغ عنها")} <span className="text-sm text-muted-foreground">({reports.length})</span></h2>
      {!reports.length && <p className="text-muted-foreground">{tr("No pending reports.", "لا توجد بلاغات معلقة.")}</p>}
      {reports.map(r => <article key={r.id} className="space-y-3 rounded-xl border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">{tr("Reason", "السبب")}: {r.reason}</p>
        <p className="whitespace-pre-wrap">{r.post?.text || tr("The reported post is no longer available.", "المنشور المبلّغ عنه لم يعد متاحاً.")}</p>
        {r.post?.authorName && <p className="text-xs text-muted-foreground">{tr("Posted by", "نشره")}: {r.post.authorName}</p>}
        <div className="flex flex-wrap gap-2"><button disabled={busy === r.id} onClick={() => void resolveReport(r, false)} className="rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-50">{tr("Dismiss report", "إغلاق البلاغ")}</button>
          <button disabled={busy === r.id || !r.post} onClick={() => void resolveReport(r, true)} className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white disabled:opacity-50">{tr("Remove post and close", "حذف المنشور وإغلاق البلاغ")}</button></div>
      </article>)}
    </section>
    <p className="text-xs text-muted-foreground">{tr("Product visibility is controlled by the platform. Category definitions are currently managed in the shared catalog configuration.", "تتحكم المنصة في ظهور المنتجات. تُدار تعريفات التصنيفات حالياً من إعدادات الكتالوج المشتركة.")}</p>
  </main>;
}
