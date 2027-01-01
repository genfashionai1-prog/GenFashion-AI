import { useEffect, useState, type ReactNode } from "react";
import { useTheme } from "@/hooks/useTheme";

export default function BetaGate({ children }: { children: ReactNode }) {
  const ar = useTheme().language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [status, setStatus] = useState<{ closed: boolean; allowed: boolean } | null>(null);
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const [area, setArea] = useState("other");
  const [rating, setRating] = useState(4);
  const [message, setMessage] = useState("");
  async function load() {
    setNotice("");
    try {
      const r = await fetch("/api/beta/status", { cache: "no-store" });
      if (!r.ok) throw Error();
      setStatus(await r.json());
    } catch { setNotice(tr("Could not check access.", "تعذر التحقق من الوصول.")); }
  }
  useEffect(() => { void load(); }, []);
  async function submit(path: string, body: unknown) {
    setBusy(true); setNotice("");
    try {
      const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw Error();
      return true;
    } catch { setNotice(tr("Request failed. Check your input and try again.", "تعذر الإرسال. تحقق من البيانات وحاول مجدداً.")); return false; }
    finally { setBusy(false); }
  }
  const field = "w-full rounded-lg border border-border bg-background px-3 py-2";
  const button = "rounded-lg bg-purple-600 px-4 py-2 font-semibold text-white disabled:opacity-50";
  if (!status?.allowed) return <main dir={ar ? "rtl" : "ltr"} className="grid min-h-screen place-items-center p-4">
    <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-6">
      <h1 className="text-2xl font-bold">GenFashion AI Beta</h1>
      {status && <form className="space-y-3" onSubmit={async e => {
        e.preventDefault(); if (await submit("/api/beta/enter", { code })) { setCode(""); await load(); }
      }}><label className="block">{tr("Invitation code", "رمز الدعوة")}<input className={field} type="password" autoComplete="off" required value={code} onChange={e => setCode(e.target.value)} /></label>
        <button disabled={busy} className={button}>{tr("Enter beta", "دخول النسخة التجريبية")}</button></form>}
      {notice && <p role="alert">{notice}</p>}
      {!status && notice && <button className={button} onClick={() => void load()}>{tr("Retry", "إعادة المحاولة")}</button>}
    </div>
  </main>;
  return <>{children}{status.closed && <div dir={ar ? "rtl" : "ltr"} className="fixed bottom-4 end-4 z-40 max-w-sm">
    {feedback ? <form className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-xl" onSubmit={async e => {
      e.preventDefault(); if (await submit("/api/beta/feedback", { area, rating, message })) {
        setMessage(""); setFeedback(false); setNotice(tr("Thank you for your feedback.", "شكراً لملاحظاتك."));
      }
    }}>
      <h2 className="font-bold">{tr("Beta feedback", "ملاحظات النسخة التجريبية")}</h2>
      <select className={field} value={area} onChange={e => setArea(e.target.value)}>
        {["buyer", "seller", "recommendations", "social", "other"].map((v, i) => <option key={v} value={v}>{tr(["Shopping", "Selling", "Recommendations", "Social", "Other"][i], ["الشراء", "البيع", "التوصيات", "المجتمع", "أخرى"][i])}</option>)}
      </select>
      <label className="block">{tr("Rating (1–5)", "التقييم (1–5)")}<input className={field} type="number" min={1} max={5} value={rating} onChange={e => setRating(Number(e.target.value))} /></label>
      <textarea className={field} required minLength={5} maxLength={1000} placeholder={tr("Describe your experience. Avoid personal data.", "صف تجربتك وتجنب البيانات الشخصية.")} value={message} onChange={e => setMessage(e.target.value)} />
      <button className={button} disabled={busy}>{tr("Send", "إرسال")}</button>{" "}
      <button type="button" onClick={() => { setFeedback(false); setNotice(""); }}>{tr("Close", "إغلاق")}</button>
    </form> : <button className={button} onClick={() => { setFeedback(true); setNotice(""); }}>{tr("Give feedback", "إرسال ملاحظات")}</button>}
    {notice && <p role="status" className="rounded bg-card p-2 text-sm">{notice}</p>}
  </div>}</>;
}
