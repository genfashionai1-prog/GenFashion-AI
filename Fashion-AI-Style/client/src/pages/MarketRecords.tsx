import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { authFetch } from "@/lib/auth-fetch";
import { useTheme } from "@/hooks/useTheme";
import OrderCard from "@/components/OrderCard";

function clearPurchased(order: any) {
  try {
    const mapping = "genfashion.checkout.order." + order.id;
    const checkoutKey = sessionStorage.getItem(mapping);
    if (checkoutKey) { sessionStorage.removeItem(checkoutKey); sessionStorage.removeItem(mapping); }
    const marker = "genfashion.purchased." + order.id;
    if (localStorage.getItem(marker)) return;
    const key = "genfashion.market.bag.v1";
    const bag = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(bag)) return;
    const next = bag.map((row: any) => {
      const line = order.items.find((i: any) => i.id === row.id && i.size === row.size);
      return line ? { ...row, quantity: row.quantity - line.quantity } : row;
    }).filter((row: any) => row.quantity > 0);
    localStorage.setItem(key, JSON.stringify(next));
    localStorage.setItem(marker, "1");
  } catch { /* Storage may be unavailable. */ }
}

export default function MarketRecords({ uid }: { uid?: string }) {
  const { firebaseUser, loading } = useAuth();
  const ar = useTheme().language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (!uid && !firebaseUser) return;
    let active = true, timer: ReturnType<typeof setTimeout> | undefined, attempts = 0;
    setData(null); setError(false); setWaiting(false);
    const params = new URLSearchParams(window.location.search);
    const orderId = ["success", "cod"].includes(params.get("checkout") || "") ? params.get("order") : null;
    async function load() {
      try {
        const r = await (uid ? fetch("/api/marketplace/stores/" + encodeURIComponent(uid)) : authFetch("/api/marketplace/orders"));
        if (!r.ok) throw Error();
        const d = await r.json();
        if (!active) return;
        setData(d);
        if (!uid && orderId) {
          const order = d.orders?.find((o: any) => o.id === orderId);
          if (order && ["paid", "cod_due", "cod_collected"].includes(order.paymentStatus)) { clearPurchased(order); setWaiting(false); }
          else if (attempts++ < 10) { setWaiting(true); timer = setTimeout(() => void load(), 3000); }
          else setWaiting(false);
        }
      } catch { if (active) setError(true); }
    }
    void load();
    return () => { active = false; if (timer) clearTimeout(timer); };
  }, [uid, firebaseUser?.uid, revision]);
  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto max-w-3xl space-y-5 px-4 pb-16 pt-24">
    <Link href="/marketplace" className="text-purple-400">{tr("Back to marketplace", "العودة للمتجر")}</Link>
    <h1 className="text-3xl font-bold">{uid ? data?.store?.name || tr("Seller store", "متجر البائع") : tr("My orders", "طلباتي")}</h1>
    {!uid && !loading && !firebaseUser && <Link href="/signin" className="text-purple-400">{tr("Sign in", "سجل الدخول")}</Link>}
    {error && <p role="alert">{tr("Could not load records.", "تعذر تحميل البيانات.")}</p>}
    {waiting && <p role="status">{tr("Waiting for payment confirmation…", "بانتظار تأكيد الدفع…")}</p>}
    {!uid && <button className="text-purple-400" onClick={() => setRevision(n => n + 1)}>{tr("Refresh orders", "تحديث الطلبات")}</button>}
    {uid ? <>{data?.store?.cover && <img src={data.store.cover} alt="" className="aspect-[3/1] w-full rounded-2xl object-cover" />}
      {data?.store?.logo && <img src={data.store.logo} alt="" className="h-16 w-16 rounded-xl object-cover" />}
      <p>{data?.store?.description}</p>{data?.products?.map((p: any) => <Link key={p.id} href={"/marketplace?product=" + p.id} className="block rounded-xl border border-border p-4">{p.name} · ${p.price}</Link>)}</> :
      data?.orders?.length === 0 ? <p>{tr("No orders yet.", "لا توجد طلبات بعد.")}</p> :
      data?.orders?.map((o: any) => <OrderCard key={o.id} order={o} ar={ar} onChange={() => setRevision(n => n + 1)} />)}
  </main>;
}
