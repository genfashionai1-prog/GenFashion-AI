import { useEffect, useState } from "react";
import { Link } from "wouter";
import { authFetch } from "@/lib/auth-fetch";
import { useTheme } from "@/hooks/useTheme";

type Store = { sellerId: string; name: string; description: string; verificationStatus: string; reviewNote: string; revision: number;
  businessType?: string; contactEmail?: string };
export default function SellerVerification() {
  const ar = useTheme().language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [stores, setStores] = useState<Store[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    const r = await authFetch("/api/admin/seller-verifications");
    if (!r.ok) throw Error();
    setStores((await r.json()).stores);
  }
  useEffect(() => { void load().catch(() => setNotice(tr("Could not load review queue.", "تعذر تحميل قائمة المراجعة."))); }, []);
  async function review(uid: string, status: "approved" | "rejected") {
    if (busy) return;
    const note = (notes[uid] || "").trim();
    if (status === "rejected" && !note) { setNotice(tr("Enter a rejection reason.", "أدخل سبب الرفض.")); return; }
    setBusy(true); setNotice("");
    try {
      const r = await authFetch("/api/admin/seller-verifications/" + encodeURIComponent(uid), { method: "PATCH",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, note, revision: stores.find(s => s.sellerId === uid)?.revision ?? 0 }) });
      if (!r.ok) throw Error();
      await load(); setNotice(tr("Review saved.", "تم حفظ المراجعة."));
    } catch { setNotice(tr("Could not save review.", "تعذر حفظ المراجعة.")); }
    finally { setBusy(false); }
  }
  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto max-w-4xl space-y-5 px-4 pb-16 pt-24">
    <Link href="/admin" className="text-purple-400">{tr("Admin dashboard", "لوحة الإدارة")}</Link>
    <h1 className="text-3xl font-bold">{tr("Seller verification", "اعتماد البائعين")}</h1>
    {notice && <p role="status">{notice}</p>}
    <button disabled={busy} onClick={() => void load().catch(() => setNotice(tr("Reload failed.", "تعذرت إعادة التحميل.")))} className="text-purple-400 underline">{tr("Reload queue", "تحديث القائمة")}</button>
    {stores.map(s => <article key={s.sellerId} className="space-y-3 rounded-2xl border border-border p-5">
      <h2 className="text-xl font-bold">{s.name}</h2><p>{s.description}</p>
      {s.businessType && <p>{tr("Business type", "نوع النشاط")} · {s.businessType}</p>}
      {s.contactEmail && <p>{tr("Contact", "التواصل")} · {s.contactEmail}</p>}
      <p className="text-sm">{s.verificationStatus} · {s.reviewNote}</p>
      <textarea aria-label={tr("Review note", "ملاحظة المراجعة")} maxLength={500} value={notes[s.sellerId] || ""}
        onChange={e => setNotes(n => ({ ...n, [s.sellerId]: e.target.value }))} className="w-full rounded-lg border border-border bg-background p-2" />
      <div className="flex gap-3"><button disabled={busy} className="rounded-lg bg-purple-600 px-4 py-2 text-white" onClick={() => void review(s.sellerId, "approved")}>{tr("Approve", "اعتماد")}</button>
        <button disabled={busy} className="rounded-lg border border-red-500/40 px-4 py-2 text-red-500" onClick={() => void review(s.sellerId, "rejected")}>{tr("Reject", "رفض")}</button></div>
    </article>)}
  </main>;
}
