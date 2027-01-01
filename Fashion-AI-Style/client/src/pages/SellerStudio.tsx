import { useEffect, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { authFetch } from "@/lib/auth-fetch";
import { STYLES, CATEGORIES, FITS, OCCASIONS, AUDIENCES } from "@shared/style-discovery";
import { useTheme } from "@/hooks/useTheme";

export default function SellerStudio() {
  const { firebaseUser, loading } = useAuth();
  const ar = useTheme().language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [store, setStore] = useState<{ name: string; description: string; verificationStatus?: string; reviewNote?: string } | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [storeDetails, setStoreDetails] = useState({ logo: "", cover: "", contactEmail: "", businessType: "" });
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [editingVersion, setEditingVersion] = useState(0);
  const [variantStock, setVariantStock] = useState<Record<string, number>>({});
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!photo) { setPreview(""); return; }
    const url = URL.createObjectURL(photo); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const [product, setProduct] = useState({ name: "", description: "", style: "Minimalist", category: "Tops", price: "", stock: "", image: "", sizes: "S, M, L", colors: "",
    fit: "Regular", audience: "Unisex", occasions: [] as string[], material: "", shippingInfo: "", returnPolicy: "" });
  async function load() {
    const r = await authFetch("/api/seller/store");
    if (!r.ok) throw Error();
    const data = await r.json();
    setStore(data.store); setName(data.store?.name || ""); setDescription(data.store?.description || "");
    setStoreDetails({ logo: data.store?.logo || "", cover: data.store?.cover || "", contactEmail: data.store?.contactEmail || "", businessType: data.store?.businessType || "" });
    setProducts(data.products); setOrders(data.orders); setReady(true);
  }
  useEffect(() => {
    if (!firebaseUser) return;
    void load().catch(() => setMessage(tr("Could not load store.", "تعذر تحميل المتجر.")));
  }, [firebaseUser?.uid]);
  async function send(url: string, method: string, body: unknown) {
    setBusy(true); setMessage("");
    try {
      const r = await authFetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw Error();
      await load(); setMessage(tr("Saved successfully.", "تم الحفظ بنجاح."));
      return true;
    } catch { setMessage(tr("Operation failed. Check the fields and try again.", "تعذرت العملية. تحقق من الحقول وحاول مجدداً.")); return false; }
    finally { setBusy(false); }
  }
  const field = "w-full rounded-lg border border-border bg-background px-3 py-2";
  const button = "rounded-lg bg-purple-600 px-4 py-2 font-semibold text-white disabled:opacity-50";
  const split = (s: string) => s.split(",").map(x => x.trim()).filter(Boolean);
  async function publish(e: FormEvent) {
    e.preventDefault();
    let image = product.image;
    if (photo) {
      setBusy(true); setMessage("");
      try {
        const encoded = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
          reader.onerror = reject; reader.readAsDataURL(photo);
        });
        const r = await authFetch("/api/seller/product-images", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: encoded }) });
        if (!r.ok) throw Error();
        image = (await r.json()).image;
        setProduct(p => ({ ...p, image })); setPhoto(null);
      } catch { setMessage(tr("Image upload failed. Check storage access and retry.", "تعذر رفع الصورة. تحقق من صلاحية التخزين وحاول مجدداً.")); setBusy(false); return; }
      finally { setBusy(false); }
    }
    const sizes = split(product.sizes);
    const inventory = Object.fromEntries(sizes.map(s => [s, variantStock[s] || 0]));
    const ok = await send(editing === null ? "/api/seller/products" : "/api/seller/products/" + editing, editing === null ? "POST" : "PATCH",
      { ...product, image, price: Number(product.price), stock: Object.values(inventory).reduce((a, b) => a + b, 0), sizes, variantStock: inventory,
        colors: split(product.colors), ...(editing !== null ? { expectedVersion: editingVersion } : {}) });
    if (ok) { setEditing(null); setVariantStock({}); setProduct(p => ({ ...p, name: "", description: "", price: "", stock: "", image: "" })); }
  }
  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto max-w-4xl space-y-6 px-4 pb-16 pt-24">
    <h1 className="text-4xl font-bold">{tr("Seller Studio", "لوحة البائع")}</h1>
    {!loading && !firebaseUser && <Link href="/signin" className="text-purple-400">{tr("Sign in to register a store", "سجل الدخول لإنشاء متجر")}</Link>}
    {message && <p role="status" className="rounded-lg border border-purple-500/30 p-3">{message}</p>}
    {firebaseUser && !ready && <button className={button} onClick={() => void load().catch(() => setMessage(tr("Store unavailable.", "المتجر غير متاح.")))}>{tr("Load store", "تحميل المتجر")}</button>}
    {ready && firebaseUser && <>
      <form className="space-y-3 rounded-2xl border border-border p-5" onSubmit={e => { e.preventDefault(); void send("/api/seller/store", "PUT", {
        name, description, ...storeDetails, logo: storeDetails.logo || null, cover: storeDetails.cover || null, contactEmail: storeDetails.contactEmail || null }); }}>
        <h2 className="text-xl font-bold">{tr("Register or edit store", "تسجيل المتجر أو تعديله")}</h2>
        <label>{tr("Store name", "اسم المتجر")}<input className={field} required minLength={2} maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>{tr("Description", "الوصف")}<textarea className={field} maxLength={500} value={description} onChange={e => setDescription(e.target.value)} /></label>
        {(["logo", "cover", "contactEmail", "businessType"] as const).map((key, i) => <label key={key} className="block text-sm">
          {tr(["Logo HTTPS URL", "Cover HTTPS URL", "Private contact email", "Business type"][i], ["رابط الشعار HTTPS", "رابط الغلاف HTTPS", "بريد التواصل الخاص", "نوع النشاط"][i])}
          <input className={field} type={key === "contactEmail" ? "email" : key === "businessType" ? "text" : "url"}
            maxLength={key === "businessType" ? 80 : 1000} value={storeDetails[key]} onChange={e => setStoreDetails({ ...storeDetails, [key]: e.target.value })} /></label>)}
        <button disabled={busy} className={button}>{tr("Save store", "حفظ المتجر")}</button>
      </form>
      {store && <>
        <section className="space-y-3 rounded-2xl border border-border p-5">
          <h2 className="text-xl font-bold">{tr("Store overview", "ملخص المتجر")}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[[tr("Products", "المنتجات"), products.length], [tr("Orders", "الطلبات"), orders.length],
              [tr("Delivered", "المسلّمة"), orders.filter(o => o.status === "delivered").length],
              [tr("Collected sales", "المبيعات المحصلة"), "$" + (orders.filter(o => ["paid", "cod_collected"].includes(o.paymentStatus))
                .reduce((sum, o) => sum + (o.part?.amountCents || 0), 0) / 100).toFixed(2)]].map(([label, value]) =>
              <div key={label} className="rounded-xl bg-muted/40 p-3"><p className="text-sm text-muted-foreground">{label}</p><strong>{value}</strong></div>)}
          </div>
          <p className="text-sm">{tr("Out of stock", "نفد المخزون")} · {products.filter(p => p.stock === 0).length}</p>
          {orders.length > 0 && <p className="text-sm text-muted-foreground">{tr("Best sellers by units ordered", "الأكثر مبيعاً حسب عدد الوحدات")} · {
            Object.entries(orders.filter(o => ["paid", "cod_collected"].includes(o.paymentStatus)).reduce((counts: Record<string, number>, o) => {
              for (const line of o.items) counts[line.name] = (counts[line.name] || 0) + line.quantity;
              return counts;
            }, {})).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, count]) => name + " (" + count + ")").join(" · ")
          }</p>}
        </section>
        <section className="space-y-2 rounded-xl border border-purple-500/30 p-4">
          <h2 className="font-bold">{tr("Store verification", "اعتماد المتجر")}</h2>
          <p>{tr("Status", "الحالة")} · {store.verificationStatus === "approved" ? tr("Approved", "معتمد") : store.verificationStatus === "rejected" ? tr("Rejected", "مرفوض") : tr("Pending review", "بانتظار المراجعة")}</p>
          {store.reviewNote && <p className="text-sm">{store.reviewNote}</p>}
          {store.verificationStatus === "rejected" && <button disabled={busy} className={button} onClick={() => void send("/api/seller/store/submit", "POST", {})}>{tr("Resubmit for review", "إعادة الإرسال للمراجعة")}</button>}
          <p className="text-xs text-muted-foreground">{tr("Products appear publicly after store approval. Editing store details requires another review.", "تظهر المنتجات بعد اعتماد المتجر. تعديل بيانات المتجر يتطلب مراجعة جديدة.")}</p>
        </section>
        <form onSubmit={publish} className="space-y-3 rounded-2xl border border-border p-5">
          <h2 className="text-xl font-bold">{editing === null ? tr("Publish product", "نشر منتج") : tr("Edit product", "تعديل المنتج")}</h2>
          {(["name", "description", "price", "image", "sizes", "colors"] as const).map((k, i) =>
            <label key={k} className="block text-sm">{tr(["Name","Description","Price (USD)","HTTPS image URL","Sizes, comma separated","Colors, comma separated"][i], ["الاسم","الوصف","السعر بالدولار","رابط الصورة HTTPS","المقاسات مفصولة بفواصل","الألوان مفصولة بفواصل"][i])}
              <input className={field} required={k !== "colors" && !(k === "image" && photo)} type={k === "price" ? "number" : "text"} step={k === "price" ? "0.01" : "1"} value={product[k]} onChange={e => setProduct({ ...product, [k]: e.target.value })} /></label>)}
          <label className="block text-sm">{tr("Or upload a JPEG or PNG (up to 5 MB)", "أو ارفع صورة JPEG أو PNG حتى 5 ميغابايت")}
            <input type="file" accept="image/jpeg,image/png" className="block w-full py-2" onChange={e => {
              const file = e.target.files?.[0] || null;
              if (file && (!["image/jpeg", "image/png"].includes(file.type) || file.size > 5 * 1024 * 1024)) {
                setMessage(tr("Choose a JPEG or PNG under 5 MB.", "اختر صورة JPEG أو PNG أقل من 5 ميغابايت.")); e.target.value = ""; setPhoto(null); return;
              }
              setMessage(""); setPhoto(file);
            }} /></label>
          {preview && <img src={preview} alt={tr("Selected image preview", "معاينة الصورة المختارة")} className="h-32 rounded-lg object-cover" />}
          <fieldset className="space-y-2"><legend className="font-semibold">{tr("Inventory by size", "المخزون حسب المقاس")}</legend>
            {editing !== null && !products.find(p => p.id === editing)?.variantStock && <p className="text-sm text-amber-500">{tr("Enter the existing stock for each size before saving.", "أدخل المخزون الحالي لكل مقاس قبل الحفظ.")}</p>}
            {Array.from(new Set(split(product.sizes))).map(s => <label key={s} className="flex items-center gap-3">{s}
              <input type="number" min="0" max="100000" step="1" required value={variantStock[s] ?? 0}
                onChange={e => setVariantStock(v => ({ ...v, [s]: Number(e.target.value) }))} className="w-24 rounded border border-border bg-background p-2" /></label>)}
            <p className="text-xs text-muted-foreground">{tr("Total stock", "إجمالي المخزون")} · {Array.from(new Set(split(product.sizes))).reduce((n, s) => n + (variantStock[s] || 0), 0)}</p>
          </fieldset>
          <label>{tr("Style", "النمط")}<select className={field} value={product.style} onChange={e => setProduct({ ...product, style: e.target.value })}>{STYLES.map(s => <option key={s}>{s}</option>)}</select></label>
          <label>{tr("Category", "الفئة")}<select className={field} value={product.category} onChange={e => setProduct({ ...product, category: e.target.value })}>{CATEGORIES.map(s => <option key={s}>{s}</option>)}</select></label>
          <label>{tr("Fit", "القصة")}<select className={field} value={product.fit} onChange={e => setProduct({ ...product, fit: e.target.value })}>{FITS.map(s => <option key={s}>{s}</option>)}</select></label>
          <label>{tr("Audience", "الفئة المستهدفة")}<select className={field} value={product.audience} onChange={e => setProduct({ ...product, audience: e.target.value })}>{AUDIENCES.map(s => <option key={s}>{s}</option>)}</select></label>
          {(["material", "shippingInfo", "returnPolicy"] as const).map((key, i) => <label key={key} className="block text-sm">
            {tr(["Material", "Shipping information", "Return policy"][i], ["الخامة", "معلومات الشحن", "سياسة الإرجاع"][i])}
            <input className={field} maxLength={key === "material" ? 100 : 500} value={product[key]} onChange={e => setProduct({ ...product, [key]: e.target.value })} /></label>)}
          <fieldset><legend>{tr("Occasions", "المناسبات")}</legend><div className="flex flex-wrap gap-3">{OCCASIONS.map(o => <label key={o} className="flex gap-1 text-sm">
            <input type="checkbox" checked={product.occasions.includes(o)} onChange={e => setProduct({ ...product, occasions: e.target.checked
              ? [...product.occasions, o] : product.occasions.filter(v => v !== o) })} />{o}</label>)}</div></fieldset>
          <button disabled={busy} className={button}>{tr("Save product", "حفظ المنتج")}</button>
          {editing !== null && <button type="button" onClick={() => { setEditing(null); setVariantStock({}); setProduct(p => ({ ...p, name: "", description: "", price: "", stock: "", image: "" })); }}>{tr("Cancel edit", "إلغاء التعديل")}</button>}
        </form>
        <section className="space-y-3"><h2 className="text-xl font-bold">{tr("Your products", "منتجاتك")}</h2>
          {products.map(p => <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3"><span className="flex-1">{p.name} · ${p.price} · {p.stock}</span>
            <button className={button} onClick={() => { setEditing(p.id); setEditingVersion(p.inventoryVersion || 0); setVariantStock(p.variantStock || {}); setProduct({ name: p.name, description: p.description, style: p.style, category: p.category, price: String(p.price), stock: String(p.stock), image: p.image, sizes: p.sizes.join(", "), colors: (p.colors || []).join(", "),
              fit: p.fit || "Regular", audience: p.audience || "Unisex", occasions: p.occasions || [], material: p.material || "", shippingInfo: p.shippingInfo || "", returnPolicy: p.returnPolicy || "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{tr("Edit", "تعديل")}</button>
            <button disabled={busy} className={button} onClick={() => void send("/api/seller/products/" + p.id, "PATCH", { active: !p.active })}>{p.active ? tr("Hide", "إخفاء") : tr("Publish", "نشر")}</button>
            {!p.variantStock && <input aria-label="Stock" type="number" min="0" defaultValue={p.stock} className="w-20 rounded border border-border p-2" onBlur={e => { if (Number(e.target.value) !== p.stock) void send("/api/seller/products/" + p.id, "PATCH", { stock: Number(e.target.value), expectedVersion: p.inventoryVersion || 0 }); }} />}</div>)}
        </section>
        <section className="space-y-3"><h2 className="text-xl font-bold">{tr("Store orders", "طلبات المتجر")}</h2>
          {orders.map(o => <div key={o.id} className="space-y-2 rounded-xl border border-border p-3">
            <p>{o.items.map((i: any) => i.name + " × " + i.quantity).join(", ")} · {o.status}</p>
            <p>{tr("Payment", "الدفع")} · {o.paymentStatus || tr("Legacy order", "طلب سابق")}</p>
            {["paid", "cod_due", "cod_collected"].includes(o.paymentStatus) && o.shipping && <p>{[o.shipping.name, o.shipping.phone, o.shipping.address, o.shipping.city, o.shipping.postalCode, o.shipping.country].filter(Boolean).join(", ")}</p>}
            {o.part?.returnStatus && <p>{tr("Return", "الإرجاع")} · {o.part.returnStatus}</p>}
            {o.part?.payoutStatus && <p>{tr("Payout recorded", "تم تسجيل التحويل")}</p>}
            {["paid", "cod_due", "cod_collected"].includes(o.paymentStatus) && ["placed", "processing", "shipped"].includes(o.status) &&
              <button disabled={busy} className={button} onClick={() => {
                const status = o.status === "placed" ? "processing" : o.status === "processing" ? "shipped" : "delivered";
                const tracking = status === "shipped" ? window.prompt(tr("Tracking reference (optional)", "رقم التتبع اختياري")) || "" : "";
                if (status === "delivered" && !window.confirm(tr("Confirm delivery to the buyer?", "تأكيد تسليم الطلب للمشتري؟"))) return;
                void send("/api/seller/orders/" + o.id, "PATCH", { status, ...(tracking ? { tracking } : {}) });
              }}>{o.status === "placed" ? tr("Process", "تجهيز") : o.status === "processing" ? tr("Mark shipped", "تحديد كمشحون") : tr("Mark delivered", "تأكيد التسليم")}</button>}
          </div>)}
        </section>
      </>}
    </>}
  </main>;
}
