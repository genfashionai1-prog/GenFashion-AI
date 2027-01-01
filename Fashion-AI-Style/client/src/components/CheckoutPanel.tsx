import { useState, type FormEvent } from "react";
import { authFetch } from "@/lib/auth-fetch";
import { SHIPPING_CENTS, RETURN_DAYS } from "@shared/commerce";

type Item = { id: number; size: string; quantity: number };
type Row = Item & { product?: { sellerId?: string; price: number } };

export default function CheckoutPanel({ items, rows, ar }: { items: Item[]; rows: Row[]; ar: boolean }) {
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "card">("cod");
  const [shipping, setShipping] = useState({ name: "", address: "", city: "", postalCode: "", country: "", phone: "" });
  const sellers = new Set(rows.map(r => r.product?.sellerId).filter(Boolean));
  const unavailable = rows.some(r => !r.product?.sellerId);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || unavailable) return;
    setBusy(true); setError("");
    try {
      const { phone, ...address } = shipping;
      const data = { items, paymentMethod, shipping: { ...address, country: shipping.country.toUpperCase(), ...(phone.trim() ? { phone: phone.trim() } : {}) } };
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(data)));
      const signature = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
      const storageKey = "genfashion.checkout." + signature;
      let requestId = sessionStorage.getItem(storageKey);
      if (!requestId) { requestId = crypto.randomUUID(); sessionStorage.setItem(storageKey, requestId); }
      const r = await authFetch("/api/commerce/checkout", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, requestId }) });
      if (!r.ok) {
        if (r.status === 409) sessionStorage.removeItem(storageKey);
        throw Error(r.status === 503 ? tr("Payment is currently unavailable.", "الدفع غير متاح حالياً.") :
          tr("Checkout could not be started. Check your items and details.", "تعذر بدء الدفع. تحقق من المنتجات والبيانات."));
      }
      const result = await r.json();
      if (result.cashOnDelivery) {
        sessionStorage.setItem("genfashion.checkout.order." + result.id, storageKey);
        window.location.assign("/orders?checkout=cod&order=" + encodeURIComponent(result.id));
        return;
      }
      const url = new URL(result.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") throw Error();
      sessionStorage.setItem("genfashion.checkout.order." + result.id, storageKey);
      window.location.assign(url.href);
    } catch (e) { setError(e instanceof Error ? e.message : tr("Checkout failed.", "تعذر إتمام الدفع.")); }
    finally { setBusy(false); }
  }
  const field = "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white";
  return <section className="space-y-3">
    {unavailable && <p className="text-sm text-amber-300">{tr("Editorial previews cannot be purchased. Remove them to continue.", "المنتجات الاستعراضية غير قابلة للشراء. احذفها للمتابعة.")}</p>}
    {!open ? <button disabled={unavailable || !items.length} onClick={() => setOpen(true)} className="w-full rounded-lg bg-purple-600 px-4 py-3 font-semibold disabled:opacity-50">
      {tr("Continue to checkout", "المتابعة لإتمام الشراء")}</button> :
      <form onSubmit={submit} className="space-y-3 rounded-xl border border-white/10 p-3">
        <h3 className="font-bold">{tr("Shipping details", "بيانات الشحن")}</h3>
        {(["name", "address", "city", "postalCode", "country"] as const).map((key, index) =>
          <label key={key} className="block text-sm">{tr(["Recipient name", "Street address", "City", "Postal code", "Country code (e.g. MA)"][index],
            ["اسم المستلم", "العنوان", "المدينة", "الرمز البريدي", "رمز الدولة مثل MA"][index])}
            <input className={field} required minLength={key === "address" ? 5 : 2} maxLength={key === "country" ? 2 : key === "postalCode" ? 20 : key === "address" ? 200 : 100}
              pattern={key === "country" ? "[A-Za-z]{2}" : undefined} value={shipping[key]}
              onChange={e => setShipping({ ...shipping, [key]: e.target.value })} /></label>)}
        <p className="text-sm text-zinc-300">{tr("Shipping", "الشحن")} · ${(sellers.size * SHIPPING_CENTS / 100).toFixed(2)} · {tr("Per store", "لكل متجر")}</p>
        <label className="block text-sm">{tr("Phone number", "رقم الهاتف")}
          <input className={field} type="tel" required={paymentMethod === "cod"} minLength={7} maxLength={30} value={shipping.phone}
            onChange={e => setShipping({ ...shipping, phone: e.target.value })} /></label>
        <fieldset className="space-y-2"><legend className="font-semibold">{tr("Payment method", "طريقة الدفع")}</legend>
          {(["cod", "card"] as const).map(method => <label key={method} className="flex items-center gap-2 text-sm">
            <input type="radio" name="payment" checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} />
            {method === "cod" ? tr("Cash on delivery", "الدفع عند الاستلام") : tr("Card via Stripe", "البطاقة عبر Stripe")}</label>)}</fieldset>
        <p className="text-xs text-zinc-400">{tr("Return window", "مدة الإرجاع")} · {RETURN_DAYS} {tr("days after delivery", "يوماً بعد التسليم")}</p>
        {error && <p role="alert" className="text-red-300">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-purple-600 px-4 py-3 font-semibold disabled:opacity-50">{busy ? tr("Processing…", "جار المعالجة…") :
          paymentMethod === "cod" ? tr("Place cash-on-delivery order", "تأكيد طلب الدفع عند الاستلام") : tr("Pay with Stripe", "الدفع عبر Stripe")}</button>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-zinc-300">{tr("Back to bag", "العودة للسلة")}</button>
      </form>}
  </section>;
}
