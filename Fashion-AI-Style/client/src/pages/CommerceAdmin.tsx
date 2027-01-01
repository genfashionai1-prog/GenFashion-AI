import { useEffect, useState } from "react";
import { Link } from "wouter";
import { authFetch } from "@/lib/auth-fetch";
import { useTheme } from "@/hooks/useTheme";
import { payoutEligible } from "@shared/commerce";

function ConnectControls({ id, sellerId, retry, ar, onChange }: { id: string; sellerId: string; retry: boolean; ar: boolean; onChange: () => void }) {
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [account, setAccount] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(connect: boolean) {
    if (!connect && !window.confirm(tr("Transfer this amount to the seller's connected account?", "تحويل المبلغ إلى حساب البائع المرتبط؟"))) return;
    if (connect && !window.confirm(tr("Confirm you have verified ownership of this Stripe account.", "أكد أنك تحققت من ملكية حساب Stripe هذا."))) return;
    setBusy(true); setMessage("");
    try {
      const url = connect ? "/api/admin/commerce/sellers/" + encodeURIComponent(sellerId) + "/account" :
        "/api/admin/commerce/" + encodeURIComponent(id) + "/transfer";
      const r = await authFetch(url, { method: connect ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(connect ? { accountId: account.trim() } : { sellerId }) });
      if (!r.ok) throw Error();
      setMessage(connect ? tr("Account linked.", "تم ربط الحساب.") : tr("Transfer recorded.", "تم تسجيل التحويل."));
      onChange();
    } catch { setMessage(tr("Operation unavailable. Check account and transfer state before retrying.", "العملية غير متاحة. تحقق من الحساب وحالة التحويل قبل المحاولة.")); }
    finally { setBusy(false); }
  }
  return <div className="space-y-2">
    {!retry && <div className="flex flex-wrap gap-2"><input value={account} onChange={e => setAccount(e.target.value)}
      placeholder="acct_..." className="rounded border border-border bg-background px-3 py-2" />
      <button disabled={busy || !account.trim()} onClick={() => void run(true)} className="text-purple-400">{tr("Link verified account", "ربط حساب تم التحقق منه")}</button></div>}
    <button disabled={busy} onClick={() => void run(false)} className="rounded-lg bg-purple-600 px-3 py-2 text-white">
      {retry ? tr("Retry transfer", "إعادة محاولة التحويل") : tr("Transfer via Stripe", "تحويل عبر Stripe")}</button>
    {message && <p role="status">{message}</p>}
  </div>;
}

export default function CommerceAdmin() {
  const ar = useTheme().language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [orders, setOrders] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [references, setReferences] = useState<Record<string, string>>({});
  async function load() {
    const r = await authFetch("/api/admin/commerce");
    if (!r.ok) throw Error();
    setOrders((await r.json()).orders);
  }
  useEffect(() => { void load().catch(() => setMessage(tr("Could not load commerce records.", "تعذر تحميل سجلات التجارة."))); }, []);
  async function decide(id: string, sellerId: string, action: string) {
    const key = id + ":" + sellerId;
    if (action === "refund" && !window.confirm(tr("Refund this seller's entire portion?", "رد قيمة حصة هذا البائع بالكامل؟"))) return;
    if (["record_payout", "record_cod_refund"].includes(action) && (!references[key]?.trim() ||
      !window.confirm(tr("Confirm the external payment has already been completed.", "أكد أن الدفع الخارجي قد اكتمل بالفعل.")))) return;
    setBusy(true); setMessage("");
    try {
      const r = await authFetch("/api/admin/commerce/" + encodeURIComponent(id) + "/decision", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sellerId, action, ...(["record_payout", "record_cod_refund"].includes(action) ? { reference: references[key] } : {}) }),
      });
      if (!r.ok) throw Error();
      await load(); setMessage(tr("Decision saved.", "تم حفظ القرار."));
    } catch { setMessage(tr("Operation failed. Refresh and check the order state.", "تعذرت العملية. حدث البيانات وتحقق من حالة الطلب.")); }
    finally { setBusy(false); }
  }
  async function recordCollection(id: string) {
    if (!references[id]?.trim() || !window.confirm(tr("Confirm cash was collected for the entire order.", "أكد تحصيل المبلغ النقدي للطلب بالكامل."))) return;
    setBusy(true); setMessage("");
    try {
      const r = await authFetch("/api/admin/commerce/" + encodeURIComponent(id) + "/cod-collected", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference: references[id] }),
      });
      if (!r.ok) throw Error();
      await load(); setMessage(tr("Collection recorded.", "تم تسجيل التحصيل."));
    } catch { setMessage(tr("Could not record collection.", "تعذر تسجيل التحصيل.")); }
    finally { setBusy(false); }
  }
  const button = "rounded-lg bg-purple-600 px-3 py-2 text-white disabled:opacity-50";
  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto max-w-4xl space-y-5 px-4 pb-16 pt-24">
    <Link href="/admin" className="text-purple-400">{tr("Back to admin", "العودة للإدارة")}</Link>
    <h1 className="text-3xl font-bold">{tr("Orders, returns and payouts", "الطلبات والإرجاع ومستحقات البائعين")}</h1>
    <p className="text-sm text-muted-foreground">{tr("Record a payout only after transferring funds externally. Amounts include shipping and use USD.", "سجل المستحقات بعد تحويلها خارج المنصة. المبالغ تشمل الشحن بالدولار.")}</p>
    <button onClick={() => void load().catch(() => setMessage(tr("Refresh failed.", "تعذر التحديث.")))} className="text-purple-400">{tr("Refresh", "تحديث")}</button>
    {message && <p role="status">{message}</p>}
    {orders.map(o => <article key={o.id} className="space-y-3 rounded-xl border border-border p-4">
      <p className="break-all text-xs">{o.id}</p><p>{o.paymentStatus} · ${((o.totalCents || 0) / 100).toFixed(2)}</p>
      {o.paymentStatus === "cod_due" && Object.values(o.parts || {}).length > 0 &&
        Object.values(o.parts).every((p: any) => p.status === "delivered") && <div className="flex flex-wrap gap-2">
          <input value={references[o.id] || ""} onChange={e => setReferences({ ...references, [o.id]: e.target.value })} maxLength={150}
            placeholder={tr("Collection reference", "مرجع التحصيل")} className="rounded border border-border bg-background px-3 py-2" />
          <button disabled={busy || !references[o.id]?.trim()} className={button} onClick={() => void recordCollection(o.id)}>{tr("Record cash collection", "تسجيل التحصيل النقدي")}</button>
        </div>}
      {Object.entries(o.parts || {}).map(([sellerId, part]: [string, any]) => {
        const key = o.id + ":" + sellerId;
        return <section key={sellerId} className="space-y-2 rounded-lg border border-border p-3">
          <p className="break-all text-sm">{sellerId} · {part.status} · ${(part.amountCents / 100).toFixed(2)}</p>
          {part.returnStatus && <p>{tr("Return", "الإرجاع")} · {part.returnStatus} · {part.returnReason}</p>}
          {["requested", "refunding"].includes(part.returnStatus) && <div className="flex gap-2">
            {o.paymentStatus === "paid" && <button disabled={busy} className={button} onClick={() => void decide(o.id, sellerId, "refund")}>{tr("Refund", "رد المبلغ")}</button>}
            {o.paymentStatus === "cod_collected" && <><input value={references[key] || ""} onChange={e => setReferences({ ...references, [key]: e.target.value })}
              placeholder={tr("Refund reference", "مرجع الاسترداد")} className="rounded border border-border bg-background px-3" maxLength={150} />
              <button disabled={busy || !references[key]?.trim()} className={button} onClick={() => void decide(o.id, sellerId, "record_cod_refund")}>{tr("Record cash refund", "تسجيل الاسترداد النقدي")}</button></>}
            {part.returnStatus === "requested" && <button disabled={busy} className={button} onClick={() => void decide(o.id, sellerId, "deny")}>{tr("Deny", "رفض")}</button>}
          </div>}
          {part.payoutStatus && <p>{tr("Payout status", "حالة المستحقات")} · {part.payoutStatus} · {part.transferId || part.payoutReference}</p>}
          {o.paymentStatus === "paid" && (payoutEligible(part) || part.payoutStatus === "transferring") &&
            <ConnectControls id={o.id} sellerId={sellerId} retry={part.payoutStatus === "transferring"} ar={ar}
              onChange={() => { void load().catch(() => setMessage(tr("Refresh failed.", "تعذر التحديث."))); }} />}
          {["paid", "cod_collected"].includes(o.paymentStatus) && payoutEligible(part) && <div className="flex flex-wrap gap-2">
            <input value={references[key] || ""} onChange={e => setReferences({ ...references, [key]: e.target.value })} maxLength={150}
              placeholder={tr("Transfer reference", "مرجع التحويل")} className="rounded border border-border bg-background px-3 py-2" />
            <button disabled={busy || !references[key]?.trim()} className={button} onClick={() => void decide(o.id, sellerId, "record_payout")}>{tr("Record payout", "تسجيل التحويل")}</button>
          </div>}
        </section>;
      })}
    </article>)}
  </main>;
}
