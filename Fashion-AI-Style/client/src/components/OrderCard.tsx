import { useState } from "react";
import { authFetch } from "@/lib/auth-fetch";
import { RETURN_DAYS, DAY_MS } from "@shared/commerce";

export default function OrderCard({ order: o, ar, onChange }: { order: any; ar: boolean; onChange: () => void }) {
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [seller, setSeller] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function cancelCheckout() {
    if (!window.confirm(tr("Cancel this unpaid checkout?", "إلغاء عملية الدفع غير المكتملة؟"))) return;
    setBusy(true); setMessage("");
    try {
      const r = await authFetch("/api/marketplace/orders/" + encodeURIComponent(o.id) + "/cancel-checkout", { method: "POST" });
      if (!r.ok) throw Error();
      try {
        const mapping = "genfashion.checkout.order." + o.id;
        const key = sessionStorage.getItem(mapping);
        if (key) { sessionStorage.removeItem(key); sessionStorage.removeItem(mapping); }
      } catch { /* Storage may be unavailable. */ }
      onChange(); setMessage(tr("Checkout cancelled.", "تم إلغاء عملية الدفع."));
    } catch { setMessage(tr("Could not cancel. Check the payment status.", "تعذر الإلغاء. تحقق من حالة الدفع.")); }
    finally { setBusy(false); }
  }
  async function cancelCod() {
    if (!window.confirm(tr("Cancel this order and release its inventory?", "إلغاء هذا الطلب وإعادة المخزون؟"))) return;
    setBusy(true); setMessage("");
    try {
      const r = await authFetch("/api/marketplace/orders/" + encodeURIComponent(o.id) + "/cancel-cod", { method: "POST" });
      if (!r.ok) throw Error();
      onChange(); setMessage(tr("Order cancelled.", "تم إلغاء الطلب."));
    } catch { setMessage(tr("Could not cancel. The seller may have started processing.", "تعذر الإلغاء. ربما بدأ البائع تجهيز الطلب.")); }
    finally { setBusy(false); }
  }
  async function requestReturn() {
    setBusy(true); setMessage("");
    try {
      const r = await authFetch("/api/marketplace/orders/" + encodeURIComponent(o.id) + "/return", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sellerId: seller, reason }),
      });
      if (!r.ok) throw Error();
      setSeller(""); setReason(""); onChange();
      setMessage(tr("Return request submitted.", "تم إرسال طلب الإرجاع."));
    } catch { setMessage(tr("Return request could not be submitted.", "تعذر إرسال طلب الإرجاع.")); }
    finally { setBusy(false); }
  }
  return <article className="space-y-3 rounded-xl border border-border p-4">
    <p className="break-all text-xs text-muted-foreground">{o.id}</p>
    {o.items.map((i: any) => <p key={i.id + ":" + i.size}>{i.name} · {i.size} × {i.quantity}</p>)}
    <p className="font-bold">${Number(o.total).toFixed(2)} USD</p>
    <p>{tr("Payment", "الدفع")} · {o.paymentStatus || tr("Legacy order", "طلب سابق")}</p>
    {o.paymentStatus === "pending" && <button disabled={busy} onClick={() => void cancelCheckout()} className="text-red-500">
      {tr("Cancel checkout", "إلغاء عملية الدفع")}</button>}
    {o.paymentStatus === "cod_due" && Object.values(o.parts || {}).length > 0 &&
      Object.values(o.parts).every((p: any) => p.status === "placed") && <button disabled={busy} onClick={() => void cancelCod()} className="text-red-500">
        {tr("Cancel order", "إلغاء الطلب")}</button>}
    {Object.entries(o.parts || {}).map(([id, part]: [string, any]) => {
      const canReturn = part.status === "delivered" && !part.returnStatus && Date.now() <= part.deliveredAtMs + RETURN_DAYS * DAY_MS;
      return <div key={id} className="space-y-2 rounded-lg border border-border p-3">
        <p>{o.items.filter((i: any) => i.sellerId === id).map((i: any) => i.name).join(", ")} · {part.status}</p>
        {part.tracking && <p>{tr("Tracking", "التتبع")} · {part.tracking}</p>}
        {part.returnStatus && <p>{tr("Return", "الإرجاع")} · {part.returnStatus}</p>}
        {canReturn && (seller === id ? <form onSubmit={e => { e.preventDefault(); void requestReturn(); }} className="space-y-2">
          <textarea required minLength={5} maxLength={1000} value={reason} onChange={e => setReason(e.target.value)} placeholder={tr("Reason for return", "سبب الإرجاع")} className="w-full rounded border border-border bg-background p-2" />
          <button disabled={busy} className="rounded bg-purple-600 px-3 py-2 text-white">{tr("Submit request", "إرسال الطلب")}</button>
          <button type="button" onClick={() => setSeller("")} className="px-3">{tr("Cancel", "إلغاء")}</button>
        </form> : <button onClick={() => { setSeller(id); setReason(""); }} className="text-purple-400">{tr("Request return", "طلب إرجاع")}</button>)}
      </div>;
    })}
    {!o.parts && <p>{o.status}</p>}
    {message && <p role="status">{message}</p>}
  </article>;
}
