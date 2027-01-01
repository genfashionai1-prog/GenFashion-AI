import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { authFetch } from "@/lib/auth-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, Send, Loader2, Bot, User, ShoppingBag } from "lucide-react";

type Product = { id: string; name: string; brand: string; price: number; currency: string; image: string | null; style: string | null;
  category: string; available: boolean; purchasable: boolean; reason: string[] };
type Message = { id: number; role: "user" | "assistant"; content: string; products?: Product[]; explanation?: string; warnings?: string[] };
export default function StylistChat() {
  const { firebaseUser } = useAuth(), ar = useTheme().language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [messages, setMessages] = useState<Message[]>([]), [input, setInput] = useState("");
  const [loading, setLoading] = useState(false), [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !firebaseUser || loading) return;
    const content = input.trim(), history = messages.slice(-8).map(m => ({ role: m.role, content: m.content }));
    setMessages(prev => [...prev, { id: Date.now(), role: "user", content }]);
    setInput(""); setLoading(true); setError("");
    try {
      const r = await authFetch("/api/ai/concierge", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content, history }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(data.error || tr("The stylist is unavailable right now.", "المساعد غير متاح حالياً."));
      setMessages(prev => [...prev, { id: Date.now() + 1, role: "assistant", content: data.answer?.message || "",
        products: data.products || [], explanation: data.answer?.explanation, warnings: data.warnings || [] }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : tr("Could not reach the fashion assistant.", "تعذر الاتصال بمساعد الموضة."));
    } finally { setLoading(false); }
  }
  if (!firebaseUser) return <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 text-center"><p className="text-muted-foreground">{tr("Sign in to talk to your AI Stylist.", "سجّل الدخول للتحدث مع منسق الأزياء.")}</p><Link href="/signin" className="text-primary hover:underline">{tr("Sign in", "تسجيل الدخول")}</Link></div>;

  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto flex h-[calc(100vh-90px)] max-w-5xl flex-col px-4 py-6 text-foreground">
    <header className="mb-5"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-purple-400"><Sparkles className="h-4 w-4"/> CENTRAL AI CORE</p><h1 className="mt-2 flex items-center gap-2 text-3xl font-bold"><Bot className="h-7 w-7 text-purple-500"/>{tr("AI Fashion Stylist", "منسق الأزياء الذكي")}</h1><p className="mt-1 text-sm text-muted-foreground">{tr("Style DNA, outfit guidance and real marketplace matches in one conversation.", "Style DNA وتنسيق الإطلالات ومنتجات السوق في محادثة واحدة.")}</p></header>
    <Card className="flex min-h-0 flex-1 flex-col overflow-hidden border-border/60 bg-card/70 shadow-sm"><CardContent className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
      {!messages.length && <div className="mx-auto flex min-h-64 max-w-xl flex-col items-center justify-center gap-3 text-center"><Sparkles className="h-10 w-10 text-purple-400"/><h2 className="text-lg font-semibold">{tr("What would you like to wear?", "ماذا تود أن ترتدي؟")}</h2><p className="text-sm text-muted-foreground">{tr("Try: “A polished work look under $150” or ask for colors that work with your style.", "جرّب: «إطلالة عمل أنيقة بأقل من 150 دولاراً» أو اسأل عن ألوان تناسب أسلوبك.")}</p></div>}
      {messages.map(msg => <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}><div className={`flex max-w-full gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
        <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-purple-500/10 text-purple-500"}`}>{msg.role === "user" ? <User className="h-4 w-4"/> : <Bot className="h-4 w-4"/>}</div>
        <div className="min-w-0 max-w-[min(760px,calc(100vw-90px))] space-y-3"><p className={`whitespace-pre-wrap rounded-2xl p-4 text-sm leading-6 ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{msg.content}</p>
          {msg.explanation && <p className="px-1 text-xs text-muted-foreground">{msg.explanation}</p>}
          {!!msg.products?.length && <div className="grid gap-2 sm:grid-cols-2">{msg.products.map(p => <article key={p.id} className="flex gap-3 rounded-xl border border-border bg-background/70 p-2.5">
            {p.image && <img src={p.image} alt={p.name} className="h-20 w-16 rounded-lg object-cover"/>}<div className="min-w-0 flex-1"><p className="line-clamp-1 text-sm font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{p.brand} · {p.category}</p><p className="mt-1 text-sm font-bold">{p.price.toFixed(2)} {p.currency}</p><p className="mt-1 line-clamp-1 text-[11px] text-purple-400">{p.reason.join(" · ")}</p>
              <Link href={`/marketplace?q=${encodeURIComponent(p.name)}`} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary"><ShoppingBag className="h-3 w-3"/>{p.purchasable ? tr("View product", "عرض المنتج") : tr("Explore similar", "استكشف منتجات مشابهة")}</Link></div></article>)}</div>}
          {msg.warnings?.includes("catalog_currency_usd") && <p className="rounded-lg border border-amber-400/20 bg-amber-300/5 p-2 text-xs text-amber-200">{tr("Catalog prices are currently USD. MAD budget matching needs a verified currency policy.", "أسعار الكتالوج بالدولار حالياً. مطابقة ميزانية الدرهم تحتاج إلى سياسة عملة موثوقة.")}</p>}
        </div></div></div>)}
      {loading && <div className="flex items-center gap-3 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>{tr("Coordinating style and catalog agents…", "جارٍ تنسيق وكلاء الأسلوب والكتالوج…")}</div>}
      <div ref={messagesEndRef}/>
    </CardContent><div className="border-t border-border/60 p-3 sm:p-4"><form onSubmit={handleSend} className="flex gap-2"><Input value={input} onChange={e => setInput(e.target.value)} maxLength={1200} placeholder={tr("Describe a look, occasion, color or budget…", "صف إطلالة أو مناسبة أو لوناً أو ميزانية…")} disabled={loading} className="flex-1 bg-background"/><Button type="submit" disabled={loading || !input.trim()} className="bg-primary"><Send className="h-4 w-4"/></Button></form>{error && <p role="alert" className="mt-2 text-xs text-red-400">{error}</p>}</div></Card>
  </main>;
}
