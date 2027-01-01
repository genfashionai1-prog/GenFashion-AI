import { useEffect, useState } from "react";
import { Link } from "wouter";
import { authFetch } from "@/lib/auth-fetch";
import { useTheme } from "@/hooks/useTheme";

type Overview = { users: number; pendingSellers: number; pendingReports: number; orders: number;
  feedback: { id: string; area: string; rating: number; message: string }[] };
export default function AdminOverview() {
  const ar = useTheme().language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState(false);
  const [market, setMarket] = useState<{ users: number; sellers: number; products: number; orders: number; delivered: number; gmvCents: number } | null>(null);
  const [marketError, setMarketError] = useState(false);
  async function load() {
    setError(false);
    setMarketError(false);
    void authFetch("/api/admin/market-analytics").then(async r => {
      if (!r.ok) throw Error();
      setMarket(await r.json());
    }).catch(() => { setMarket(null); setMarketError(true); });
    try {
      const r = await authFetch("/api/admin/overview");
      if (!r.ok) throw Error();
      setData(await r.json());
    } catch { setError(true); }
  }
  useEffect(() => { void load(); }, []);
  return <section dir={ar ? "rtl" : "ltr"} className="space-y-4 p-6">
    <h1 className="text-3xl font-bold">{tr("Platform control center", "مركز إدارة المنصة")}</h1>
    {error && <p role="alert">{tr("Could not load overview.", "تعذر تحميل الملخص.")}</p>}
    <button onClick={() => void load()} className="text-purple-400 underline">{tr("Refresh", "تحديث")}</button>
    <section className="space-y-3 rounded-2xl border border-border p-4">
      <h2 className="text-xl font-bold">{tr("Marketplace analytics", "تحليلات السوق")}</h2>
      {marketError && <p role="alert">{tr("Marketplace metrics unavailable.", "مؤشرات السوق غير متاحة.")}</p>}
      {market && <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[[tr("Users", "المستخدمون"), market.users], [tr("Stores", "المتاجر"), market.sellers],
          [tr("Products", "المنتجات"), market.products], [tr("Orders", "الطلبات"), market.orders],
          [tr("Delivered", "المسلّمة"), market.delivered], [tr("Gross collected GMV", "إجمالي قيمة المبيعات المحصلة"), "$" + (market.gmvCents / 100).toFixed(2)]]
          .map(([label, value]) => <div key={label} className="rounded-xl bg-muted/40 p-3"><p className="text-sm text-muted-foreground">{label}</p><strong>{value}</strong></div>)}
      </div>}
      <p className="text-xs text-muted-foreground">{tr("Conversion and retention require a consented session analytics dataset and are currently unavailable.",
        "يتطلب قياس التحويل والاحتفاظ بيانات جلسات بموافقة المستخدم، وهما غير متاحين حالياً.")}</p>
    </section>
    {data && <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[[tr("Users", "المستخدمون"), data.users], [tr("Pending sellers", "بائعون بانتظار الاعتماد"), data.pendingSellers],
          [tr("Pending reports", "بلاغات معلقة"), data.pendingReports], [tr("Orders", "الطلبات"), data.orders]].map(([label, value]) =>
          <div key={label} className="rounded-xl border border-border p-4"><p className="text-sm text-muted-foreground">{label}</p><strong className="text-2xl">{value}</strong></div>)}
      </div>
      <div className="flex flex-wrap gap-4 text-purple-400"><Link href="/admin/commerce">{tr("Orders, returns and payouts", "الطلبات والإرجاع والمستحقات")}</Link>
        <Link href="/admin/sellers">{tr("Review sellers", "مراجعة البائعين")}</Link>
        <Link href="/admin/moderation">{tr("Products and content moderation", "مراجعة المنتجات والمحتوى")}</Link></div>
      <section className="space-y-2"><h2 className="text-xl font-bold">{tr("Recent beta feedback", "آخر ملاحظات Beta")}</h2>
        {!data.feedback.length && <p>{tr("No feedback yet.", "لا توجد ملاحظات بعد.")}</p>}
        {data.feedback.map(f => <article key={f.id} className="rounded-xl border border-border p-3"><strong>{f.area} · {f.rating}/5</strong><p className="break-words">{f.message}</p></article>)}
      </section>
    </>}
  </section>;
}
