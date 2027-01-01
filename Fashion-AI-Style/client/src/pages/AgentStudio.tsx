import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { authFetch } from "@/lib/auth-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Activity, AlertCircle, Bot, Brain, Check, CheckCircle2, ChevronDown, ChevronUp, Clock, Copy, Download,
  FolderHeart, Loader2, Menu, MessageSquare, Pencil, Plus, Radar, RotateCcw, Save, Search, Send, Shirt,
  SlidersHorizontal, Sparkles, Square, ThumbsDown, ThumbsUp, Trash2, Upload, User, Wand2, X, Zap } from "lucide-react";

type Step = { agent: string; status: "ok" | "skipped" | "failed"; detail: string; ms: number };
type Outfit = { title: string; top: string; bottom: string; shoes: string; accessories: string; reason: string; alternatives?: string[] };
type Product = { id: string; name: string; price: number; currency: string; image: string | null; reason: string[] };
type Trends = { season: string; colors: string[]; trends: string[]; forYou: string[]; skip: string[]; note: string };
type MemorySummary = { favoriteColors: string[]; favoriteBrands: string[]; budget: number | null; currency: string | null;
  bodyType: string | null; sizes: string[]; skinTone: string | null };
type Reply = {
  intent?: string;
  answer: { message: string; explanation?: string; suggestions?: string[] }; steps: Step[]; outfits: Outfit[]; products: Product[];
  learned?: string[]; memory?: MemorySummary;
  trends: Trends | null; styleDna: { primaryStyle: string; summary: string; colors: string[] } | null;
  context: { provider: string; memoryItems: number }; warnings: string[]; tookMs: number;
};
type Msg = { id: number; role: "user" | "assistant"; content: string; reply?: Reply; aborted?: boolean };
type ClosetItem = { id: string; name: string; category: string; colors: string[]; style: string | null; image?: string | null };
type LookPiece = { id: string; code: string; name: string; category: string; colors: string[]; image: string | null; role: string };
type SavedLook = { id: string; title: string; occasion: string; pieces: LookPiece[]; stylingNotes: string[]; balance: string;
  missing: string[]; createdAt: number };
type Session = { id: string; title: string; messages: Msg[]; updatedAt: number };
type PanelTab = "closet" | "lookbook" | "tryon" | "memory";

const fileToDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(new Error("Could not read the image"));
  reader.readAsDataURL(file);
});

async function readJson(response: Response) {
  const text = await response.text().catch(() => "");
  try { return JSON.parse(text) as Record<string, any>; }
  catch {
    if (/<!doctype html/i.test(text) || /<html/i.test(text)) throw new Error("api-not-loaded");
    throw new Error("invalid-response");
  }
}

const pickMemory = (m: any): MemorySummary => ({
  favoriteColors: Array.isArray(m?.favoriteColors) ? m.favoriteColors : [],
  favoriteBrands: Array.isArray(m?.favoriteBrands) ? m.favoriteBrands : [],
  budget: typeof m?.budget === "number" ? m.budget : null,
  currency: typeof m?.currency === "string" ? m.currency : null,
  bodyType: typeof m?.bodyType === "string" ? m.bodyType : null,
  sizes: Array.isArray(m?.sizes) ? m.sizes : [],
  skinTone: typeof m?.skinTone === "string" ? m.skinTone : null,
});

const EMPTY_MEMORY_SUMMARY: MemorySummary = { favoriteColors: [], favoriteBrands: [], budget: null, currency: null,
  bodyType: null, sizes: [], skinTone: null };

function inlineBold(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4
      ? <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
      : <span key={i}>{part}</span>);
}

function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  return <div className="space-y-1.5">{lines.map((line, i) => {
    if (!line.trim()) return <div key={i} className="h-1"/>;
    const bullet = /^\s*(?:[-•*]|\d+[.)])\s+/.test(line);
    const clean = line.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, "");
    return <p key={i} className={bullet ? "flex gap-2" : undefined}>
      {bullet && <span aria-hidden="true" className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-purple-400"/>}
      <span>{inlineBold(clean)}</span>
    </p>;
  })}</div>;
}

export default function AgentStudio() {
  const { firebaseUser } = useAuth(), ar = useTheme().language === "arabic";
  const { toast } = useToast();
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [sessions, setSessions] = useState<Session[]>([]), [activeId, setActiveId] = useState<string | null>(null);
  const [sessionQuery, setSessionQuery] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null), [renameValue, setRenameValue] = useState("");
  const [input, setInput] = useState(""), [city, setCity] = useState("");
  const [loading, setLoading] = useState(false), [error, setError] = useState("");
  const [streamingId, setStreamingId] = useState<number | null>(null);
  const [lastPrompt, setLastPrompt] = useState(""), [provider, setProvider] = useState("");
  const [lastTook, setLastTook] = useState<number | null>(null);
  const [memorySummary, setMemorySummary] = useState<MemorySummary>(EMPTY_MEMORY_SUMMARY);
  const [feedback, setFeedback] = useState<Record<number, "like" | "dislike">>({});
  const [feedbackBusy, setFeedbackBusy] = useState<number | null>(null);
  const [openSteps, setOpenSteps] = useState<Record<number, boolean>>({});
  const [closet, setCloset] = useState<ClosetItem[]>([]), [closetBusy, setClosetBusy] = useState(false);
  const [lookbook, setLookbook] = useState<SavedLook[]>([]);
  const [photo, setPhoto] = useState(""), [tryOn, setTryOn] = useState({ item: "", color: "", size: "" });
  const [tryOnImage, setTryOnImage] = useState(""), [tryOnBusy, setTryOnBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [tab, setTab] = useState<PanelTab>("closet");
  const [sideOpen, setSideOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false), [picked, setPicked] = useState<string[]>([]);
  const [lookRequest, setLookRequest] = useState(""), [look, setLook] = useState<SavedLook | null>(null);
  const [lookBusy, setLookBusy] = useState(false), [lookSaveBusy, setLookSaveBusy] = useState(false);
  const [memColors, setMemColors] = useState<string[]>([]), [memColorInput, setMemColorInput] = useState("");
  const [memBudget, setMemBudget] = useState(""), [memCurrency, setMemCurrency] = useState<"MAD" | "USD">("MAD");
  const [memBodyType, setMemBodyType] = useState(""), [memSizes, setMemSizes] = useState<string[]>([]);
  const [memSizeInput, setMemSizeInput] = useState(""), [memSkinTone, setMemSkinTone] = useState("");
  const [memBusy, setMemBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const loadedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const uid = firebaseUser?.uid || "";
  const storeKey = `gf-agent-sessions:${uid}`;

  const active = sessions.find(s => s.id === activeId) || null;
  const messages = active?.messages || [];

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length, loading, activeId]);
  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!uid) return;
    loadedRef.current = false;
    try {
      const raw = localStorage.getItem(storeKey);
      const list: Session[] = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list) && list.length) {
        setSessions(list.slice(0, 20));
        setActiveId(list[0].id);
      }
    } catch { /* Start with a clean list. */ }
    loadedRef.current = true;
  }, [storeKey]);

  useEffect(() => {
    if (!uid || !loadedRef.current) return;
    try { localStorage.setItem(storeKey, JSON.stringify(sessions.slice(0, 20))); } catch { /* Storage is full or blocked. */ }
  }, [sessions, storeKey]);

  useEffect(() => {
    setMemColors(memorySummary.favoriteColors);
    setMemBudget(memorySummary.budget !== null ? String(memorySummary.budget) : "");
    setMemCurrency(memorySummary.currency === "USD" ? "USD" : "MAD");
    setMemBodyType(memorySummary.bodyType || "");
    setMemSizes(memorySummary.sizes);
    setMemSkinTone(memorySummary.skinTone || "");
  }, [memorySummary]);

  const providerLabel = provider === "agnes" ? "Agnes AI" : provider === "openai" ? "OpenAI"
    : provider === "template" ? tr("Template mode", "وضع القوالب") : "…";

  useEffect(() => {
    if (!firebaseUser) return;
    authFetch("/api/ai/agents/status").then(r => r.json()).then(d => setProvider(d.provider || "")).catch(() => {});
    authFetch("/api/ai/agents/closet").then(r => r.json()).then(d => setCloset(d.closet || [])).catch(() => {});
    authFetch("/api/ai/agents/lookbook").then(r => r.json()).then(d => setLookbook(d.lookbook || [])).catch(() => {});
    authFetch("/api/ai/agents/memory").then(r => r.json()).then(d => { if (d.memory) setMemorySummary(pickMemory(d.memory)); }).catch(() => {});
  }, [firebaseUser]);

  const errorText = (code: string) => code === "api-not-loaded"
    ? tr("The server does not have the agent routes yet. Restart the server, then try again.",
      "الخادم لا يحتوي مسارات الوكلاء بعد. أعد تشغيل الخادم ثم حاول مرة أخرى.")
    : code === "invalid-response"
      ? tr("The server sent an unexpected reply. Try again.", "أرسل الخادم رداً غير متوقع. حاول مرة أخرى.")
      : code;

  const relTime = (ts: number) => {
    const minutes = Math.floor((Date.now() - ts) / 60000);
    if (minutes < 1) return tr("Just now", "الآن");
    if (minutes < 60) return ar ? `قبل ${minutes} د` : `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return ar ? `قبل ${hours} س` : `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return ar ? `قبل ${days} يوم` : `${days}d ago`;
    return new Date(ts).toLocaleDateString(ar ? "ar-MA" : "en-GB", { day: "numeric", month: "short" });
  };

  function newSession() {
    setActiveId(null);
    setInput(""); setError(""); setSideOpen(false);
    inputRef.current?.focus();
  }

  function deleteSession(id: string) {
    setSessions(prev => prev.filter(s => s.id !== id));
    if (activeId === id) setActiveId(null);
    if (renamingId === id) setRenamingId(null);
  }

  function commitRename(id: string) {
    const next = renameValue.trim().slice(0, 60);
    if (next) setSessions(prev => prev.map(s => s.id === id ? { ...s, title: next } : s));
    setRenamingId(null);
  }

  async function ask(content: string) {
    if (!content.trim() || !firebaseUser || loading) return;
    const text = content.trim();
    const history = messages.slice(-8).map(m => ({ role: m.role, content: m.content }));
    const userMsg: Msg = { id: Date.now(), role: "user", content: text };
    let sid = activeId;
    if (!sid) {
      sid = `s_${Date.now()}`;
      setActiveId(sid);
      setSessions(prev => [{ id: sid!, title: text.slice(0, 44), messages: [userMsg], updatedAt: Date.now() }, ...prev]);
    } else {
      setSessions(prev => prev.map(s => s.id === sid ? { ...s, title: s.messages.length ? s.title : text.slice(0, 44),
        messages: [...s.messages, userMsg], updatedAt: Date.now() } : s));
    }
    setInput(""); setLastPrompt(text); setLoading(true); setError("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    const payload = JSON.stringify({ message: text, history, ...(city.trim() ? { city: city.trim() } : {}) });
    const controller = new AbortController();
    abortRef.current = controller;
    let streamId: number | null = null;
    let partial = "";
    const commit = (message: string, reply?: Reply, replaceId?: number) => {
      const assistantMsg: Msg = { id: replaceId ?? Date.now() + 1, role: "assistant", content: message, reply };
      setSessions(prev => prev.map(s => s.id === sid ? { ...s,
        messages: replaceId && s.messages.some(m => m.id === replaceId)
          ? s.messages.map(m => m.id === replaceId ? assistantMsg : m) : [...s.messages, assistantMsg],
        updatedAt: Date.now() } : s).sort((a, b) => b.updatedAt - a.updatedAt));
    };
    const settleStopped = () => {
      if (streamId === null) return;
      const id = streamId;
      if (!partial.trim()) {
        setSessions(prev => prev.map(s => s.id === sid ? { ...s, messages: s.messages.filter(m => m.id !== id) } : s));
        return;
      }
      setSessions(prev => prev.map(s => s.id === sid ? { ...s,
        messages: s.messages.map(m => m.id === id ? { ...m, content: partial.trim(), aborted: true } : m),
        updatedAt: Date.now() } : s));
    };
    try {
      const r = await authFetch("/api/ai/agents/chat/stream", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: payload, signal: controller.signal });
      const type = r.headers.get("content-type") || "";
      if (r.ok && r.body && type.includes("text/event-stream")) {
        streamId = Date.now() + 1;
        setStreamingId(streamId);
        let finished = false;
        const apply = (event: string, data: string) => {
          let json: any;
          try { json = JSON.parse(data); } catch { return; }
          if (event === "delta" && typeof json.text === "string") {
            partial += json.text;
            setSessions(prev => prev.map(s => s.id === sid ? { ...s,
              messages: s.messages.some(m => m.id === streamId)
                ? s.messages.map(m => m.id === streamId ? { ...m, content: partial } : m)
                : [...s.messages, { id: streamId!, role: "assistant", content: partial }], updatedAt: Date.now() } : s));
          } else if (event === "done") {
            finished = true;
            const reply = json as Reply;
            const message = typeof reply.answer?.message === "string" && reply.answer.message.trim()
              ? reply.answer.message.trim() : partial.trim();
            if (!message) throw new Error(tr("The agent team sent an empty answer. Try again.", "أرسل فريق الوكلاء رداً فارغاً. حاول مرة أخرى."));
            commit(message, reply, streamId ?? undefined);
            streamId = null;
            if (reply.memory) setMemorySummary(pickMemory(reply.memory));
            if (typeof reply.tookMs === "number") setLastTook(reply.tookMs);
          } else if (event === "error") {
            throw new Error(typeof json.error === "string" ? json.error : tr("The agent team is unavailable.", "فريق الوكلاء غير متاح."));
          }
        };
        const reader = r.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let cut = buffer.indexOf("\n\n");
          while (cut >= 0) {
            const chunk = buffer.slice(0, cut);
            buffer = buffer.slice(cut + 2);
            let event = "message", data = "";
            for (const line of chunk.split("\n")) {
              const trimmed = line.trim();
              if (trimmed.startsWith("event:")) event = trimmed.slice(6).trim();
              else if (trimmed.startsWith("data:")) data += trimmed.slice(5).trim();
            }
            if (data) apply(event, data);
            cut = buffer.indexOf("\n\n");
          }
        }
        if (controller.signal.aborted) settleStopped();
        else if (!finished && !partial.trim()) throw new Error(tr("The agent team sent an empty answer. Try again.", "أرسل فريق الوكلاء رداً فارغاً. حاول مرة أخرى."));
      } else {
        // Older server or a proxy without streaming: use the standard reply.
        const plain = r.ok && type.includes("json") ? r
          : await authFetch("/api/ai/agents/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload });
        const data = await readJson(plain);
        if (!plain.ok) throw new Error(typeof data.error === "string" ? data.error : tr("The agent team is unavailable.", "فريق الوكلاء غير متاح."));
        const message = typeof data.answer?.message === "string" ? data.answer.message.trim() : "";
        if (!message) throw new Error(tr("The agent team sent an empty answer. Try again.", "أرسل فريق الوكلاء رداً فارغاً. حاول مرة أخرى."));
        commit(message, data as Reply);
        if ((data as Reply).memory) setMemorySummary(pickMemory((data as Reply).memory));
        if (typeof (data as Reply).tookMs === "number") setLastTook((data as Reply).tookMs);
      }
    } catch (err) {
      if (controller.signal.aborted || (err instanceof Error && err.name === "AbortError")) {
        settleStopped();
      } else {
        setError(errorText(err instanceof Error ? err.message : tr("Request failed.", "فشل الطلب.")));
      }
    } finally {
      abortRef.current = null;
      setLoading(false); setStreamingId(null);
    }
  }

  function stopGeneration() { abortRef.current?.abort(); }

  function send(e?: React.FormEvent) {
    e?.preventDefault();
    ask(input);
  }

  function onComposerKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!loading && input.trim()) ask(input);
    }
  }

  function resizeComposer(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }

  async function copyMessage(id: number, content: string) {
    try { await navigator.clipboard.writeText(content); setCopiedId(id); setTimeout(() => setCopiedId(null), 1500); }
    catch { setError(tr("Could not copy.", "لم يتم النسخ.")); }
  }

  async function uploadCloset(file?: File) {
    if (!file || !firebaseUser) return;
    setClosetBusy(true); setError("");
    try {
      const image = await fileToDataUrl(file);
      const r = await authFetch("/api/ai/agents/closet", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }) });
      const data = await readJson(r);
      if (!r.ok) throw new Error(typeof data.error === "string" ? data.error : tr("Upload failed.", "فشل الرفع."));
      setCloset(prev => [data.item, ...prev]);
      toast({ title: tr("Added to your closet", "أُضيفت إلى خزانتك"), description: data.item?.name });
    } catch (err) { setError(errorText(err instanceof Error ? err.message : tr("Upload failed.", "فشل الرفع."))); }
    finally { setClosetBusy(false); }
  }

  async function removeClosetItem(id: string) {
    try {
      const r = await authFetch(`/api/ai/agents/closet/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error(tr("Could not remove this item.", "لم يتم حذف القطعة."));
      setCloset(prev => prev.filter(item => item.id !== id));
      setPicked(prev => prev.filter(p => p !== id));
    } catch (err) { setError(err instanceof Error ? err.message : tr("Could not remove this item.", "لم يتم حذف القطعة.")); }
  }

  async function runTryOn() {
    if (!photo || !tryOn.item.trim() || tryOnBusy) return;
    setTryOnBusy(true); setError(""); setTryOnImage("");
    try {
      const r = await authFetch("/api/ai/agents/try-on", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: photo, item: tryOn.item.trim(), color: tryOn.color || undefined, size: tryOn.size || undefined }) });
      const data = await readJson(r);
      if (!r.ok) throw new Error(typeof data.error === "string" ? data.error : tr("Try-On failed.", "فشلت تجربة الملابس."));
      if (typeof data.image !== "string") throw new Error(tr("Try-On returned no image.", "لم تُرجع التجربة صورة."));
      setTryOnImage(data.image);
      toast({ title: tr("Try-on ready", "التجربة جاهزة"), description: tr("Scroll down in the panel to view it.", "مرّر للأسفل في اللوحة لعرضها.") });
    } catch (err) { setError(errorText(err instanceof Error ? err.message : tr("Try-On failed.", "فشلت تجربة الملابس."))); }
    finally { setTryOnBusy(false); }
  }

  function togglePicked(id: string) {
    setPicked(prev => prev.includes(id) ? prev.filter(p => p !== id) : prev.length >= 6 ? prev : [...prev, id]);
  }

  async function createLook() {
    if (lookBusy) return;
    setLookBusy(true); setError("");
    try {
      const r = await authFetch("/api/ai/agents/look-studio", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(picked.length ? { itemIds: picked } : {}), ...(lookRequest.trim() ? { request: lookRequest.trim() } : {}),
          ...(city.trim() ? { city: city.trim() } : {}) }) });
      const data = await readJson(r);
      if (!r.ok) throw new Error(typeof data.error === "string" ? data.error : tr("Look Studio is unavailable.", "استوديو الإطلالات غير متاح."));
      if (!data.look?.id) throw new Error(tr("Look Studio returned no look.", "لم يُرجع استوديو الإطلالات أي إطلالة."));
      setLook(data.look as SavedLook);
    } catch (err) { setError(errorText(err instanceof Error ? err.message : tr("Look Studio failed.", "فشل استوديو الإطلالات."))); }
    finally { setLookBusy(false); }
  }

  async function saveLookToBook() {
    if (!look || lookSaveBusy) return;
    setLookSaveBusy(true); setError("");
    try {
      const r = await authFetch("/api/ai/agents/lookbook", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ look }) });
      const data = await readJson(r);
      if (!r.ok) throw new Error(typeof data.error === "string" ? data.error : tr("Could not save this look.", "لم يتم حفظ الإطلالة."));
      setLookbook(prev => [data.look as SavedLook, ...prev.filter(l => l.id !== data.look.id)]);
      toast({ title: tr("Saved to lookbook", "حُفظت في الإطلالات"), description: (data.look as SavedLook).title });
    } catch (err) { setError(errorText(err instanceof Error ? err.message : tr("Could not save this look.", "لم يتم حفظ الإطلالة."))); }
    finally { setLookSaveBusy(false); }
  }

  async function deleteLook(id: string) {
    try {
      const r = await authFetch(`/api/ai/agents/lookbook/${id}`, { method: "DELETE" });
      const data = await readJson(r);
      if (!r.ok) throw new Error(tr("Could not remove this look.", "لم يتم حذف الإطلالة."));
      setLookbook(data.lookbook || []);
    } catch (err) { setError(err instanceof Error ? err.message : tr("Could not remove this look.", "لم يتم حذف الإطلالة.")); }
  }

  async function sendFeedback(msg: Msg, verdict: "like" | "dislike") {
    if (feedbackBusy === msg.id) return;
    setFeedbackBusy(msg.id);
    try {
      const outfit = msg.reply?.outfits?.[0];
      const summary = (outfit ? `${outfit.title}: ${outfit.top} + ${outfit.bottom}` : msg.content).trim().slice(0, 280) || "look";
      const r = await authFetch("/api/ai/agents/feedback", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verdict, summary: summary.length >= 3 ? summary : `${summary} look` }) });
      const data = await readJson(r);
      if (!r.ok) throw new Error(typeof data.error === "string" ? data.error : tr("Could not save feedback.", "لم يُحفظ التقييم."));
      setFeedback(prev => ({ ...prev, [msg.id]: verdict }));
      toast({ title: verdict === "like" ? tr("Noted: you liked this", "حُفظ: أعجبك هذا") : tr("Noted: this missed the mark", "حُفظ: لم يعجبك هذا"),
        description: tr("Layla uses it in the next answers.", "ستستخدمه ليلى في الردود القادمة.") });
    } catch (err) { setError(errorText(err instanceof Error ? err.message : tr("Request failed.", "فشل الطلب."))); }
    finally { setFeedbackBusy(null); }
  }

  async function saveMemory() {
    if (memBusy) return;
    const budgetNum = memBudget.trim() === "" ? null : Number(memBudget.trim());
    if (budgetNum !== null && (!Number.isFinite(budgetNum) || budgetNum <= 0)) {
      setError(tr("Enter a valid budget.", "أدخل ميزانية صحيحة."));
      return;
    }
    setMemBusy(true); setError("");
    try {
      const r = await authFetch("/api/ai/agents/memory", { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ favoriteColors: memColors.slice(0, 12), budget: budgetNum,
          currency: budgetNum === null ? null : memCurrency, bodyType: memBodyType.trim() || null,
          sizes: memSizes.slice(0, 20), skinTone: memSkinTone.trim() || null }) });
      const data = await readJson(r);
      if (!r.ok) throw new Error(typeof data.error === "string" ? data.error : tr("Could not save preferences.", "لم تُحفظ التفضيلات."));
      setMemorySummary(pickMemory(data.memory));
      toast({ title: tr("Preferences saved", "حُفظت التفضيلات"), description: tr("Layla uses them in the next answers.", "تستخدمها ليلى في الردود القادمة.") });
    } catch (err) { setError(errorText(err instanceof Error ? err.message : tr("Could not save preferences.", "لم تُحفظ التفضيلات."))); }
    finally { setMemBusy(false); }
  }

  function addMemColor() {
    const value = memColorInput.trim().slice(0, 30);
    if (!value) return;
    if (!memColors.some(c => c.toLowerCase() === value.toLowerCase()) && memColors.length < 12) setMemColors(prev => [...prev, value]);
    setMemColorInput("");
  }

  function addMemSize() {
    const value = memSizeInput.trim().toUpperCase().slice(0, 20);
    if (!value) return;
    if (!memSizes.includes(value) && memSizes.length < 20) setMemSizes(prev => [...prev, value]);
    setMemSizeInput("");
  }

  function tryOnOutfit(o: Outfit) {
    setTryOn({ item: [o.top, o.bottom].filter(Boolean).join(", ").slice(0, 150), color: "", size: memorySummary.sizes[0] || tryOn.size });
    setTab("tryon");
  }

  function tryOnLook(target: SavedLook) {
    const names = target.pieces.map(p => p.name).join(", ").slice(0, 150);
    setTryOn({ item: names || target.title.slice(0, 150), color: target.pieces[0]?.colors[0] || "", size: tryOn.size });
    setStudioOpen(false); setTab("tryon");
  }

  if (!firebaseUser) return <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 text-center">
    <p className="text-muted-foreground">{tr("Sign in to meet your agent team.", "سجّل الدخول للقاء فريق الوكلاء.")}</p>
    <Link href="/signin" className="text-primary hover:underline">{tr("Sign in", "تسجيل الدخول")}</Link></div>;

  const lastAssistant = [...messages].reverse().find(m => m.role === "assistant");
  const suggestions = (lastAssistant?.reply?.answer?.suggestions || []).filter(s => typeof s === "string" && s.trim()).slice(0, 3);
  const tabs: { key: PanelTab; en: string; ar: string; icon: typeof Shirt }[] = [
    { key: "closet", en: "Closet", ar: "الخزانة", icon: Shirt },
    { key: "lookbook", en: "Looks", ar: "الإطلالات", icon: FolderHeart },
    { key: "tryon", en: "Try-On", ar: "التجربة", icon: Wand2 },
    { key: "memory", en: "Memory", ar: "الذاكرة", icon: Brain },
  ];
  const memoryChips = [
    ...memorySummary.favoriteColors,
    ...(memorySummary.budget !== null ? [`${memorySummary.budget} ${memorySummary.currency || "MAD"}`] : []),
    ...(memorySummary.bodyType ? [memorySummary.bodyType] : []),
    ...memorySummary.sizes.map(s => `${tr("Size", "مقاس")} ${s}`),
    ...(memorySummary.skinTone ? [memorySummary.skinTone] : []),
  ];
  const visibleSessions = sessions.filter(s => !sessionQuery.trim() || s.title.toLowerCase().includes(sessionQuery.trim().toLowerCase()));
  const stats = [
    { label: tr("Closet pieces", "قطع الخزانة"), value: String(closet.length) },
    { label: tr("Saved looks", "إطلالات محفوظة"), value: String(lookbook.length) },
    { label: tr("Preferences", "تفضيلات"), value: String(memoryChips.length) },
    { label: tr("Last answer", "آخر رد"), value: lastTook !== null ? `${(lastTook / 1000).toFixed(1)}s` : "—" },
  ];
  const quickPrompts = [
    { icon: Shirt, titleEn: "Work look", titleAr: "إطلالة عمل", en: "Work outfit for tomorrow, budget 500 MAD, Casablanca", ar: "إطلالة عمل غداً بميزانية 500 درهم في الدار البيضاء" },
    { icon: Radar, titleEn: "Season trends", titleAr: "ترند الموسم", en: "What is trending this season?", ar: "ما ترند هذا الموسم؟" },
    { icon: FolderHeart, titleEn: "From my closet", titleAr: "من خزانتي", en: "Build me a casual Friday look from my closet", ar: "جهّز لي إطلالة يومية من خزانتي" },
    { icon: Sparkles, titleEn: "Today's look", titleAr: "إطلالة اليوم", en: "What should I wear today?", ar: "ماذا ألبس اليوم؟" },
  ];

  const pieceGrid = (pieces: LookPiece[], size: "sm" | "md") => <div className={`grid ${size === "sm" ? "grid-cols-3" : "grid-cols-2"} gap-2`}>
    {pieces.map(p => <div key={p.id} className="overflow-hidden rounded-xl border border-border bg-background/70">
      {p.image ? <img src={p.image} alt={p.name} className="h-24 w-full object-cover"/> :
        <div className="grid h-24 place-items-center bg-muted/40 text-muted-foreground"><Shirt className="h-6 w-6"/></div>}
      <div className="space-y-0.5 p-1.5">
        <p className="text-[10px] font-bold tracking-wide text-purple-600 dark:text-purple-400">{p.code}</p>
        <p className="line-clamp-1 text-[11px] font-medium">{p.name}</p>
        <p className="line-clamp-1 text-[10px] text-muted-foreground">{p.category}{p.colors.length ? ` · ${p.colors.join(", ")}` : ""}</p>
        <p className="line-clamp-1 text-[10px] text-muted-foreground">{p.role}</p>
      </div></div>)}
  </div>;

  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto max-w-[1500px] px-3 py-4 text-foreground sm:px-5 lg:py-6">
    {/* Studio header */}
    <header className="relative mb-4 overflow-hidden rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-600/15 via-card/85 to-background p-4 sm:p-5">
      <div aria-hidden="true" className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full bg-purple-500/20 blur-3xl"/>
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.2em] text-purple-600 dark:text-purple-300">
            <Sparkles className="h-3.5 w-3.5"/> {tr("GenFashion AI · Agent Studio", "GenFashion AI · استوديو الوكلاء")}</p>
          <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold sm:text-3xl">
            <Bot className="h-7 w-7 text-purple-600 dark:text-purple-400"/>{tr("Agent Studio", "استوديو الوكلاء")}</h1>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground sm:text-sm">
            {tr("Meet Layla and her agent team: Style DNA, outfits, closet, look studio, trends, shopping, try-on and advice in one place.",
              "تعرّف على ليلى وفريق وكلائها: بصمة الأسلوب والإطلالات والخزانة واستوديو الإطلالات والترند والتسوق والتجربة والنصيحة في مكان واحد.")}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1.5 border-emerald-400/40 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60"/><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400"/></span>
              {tr("Online", "متصل")}</Badge>
            <Badge variant="outline" className="gap-1.5 border-purple-400/40 text-[11px] text-purple-600 dark:text-purple-300">
              <Zap className="h-3 w-3"/>{providerLabel}</Badge>
            <Badge variant="outline" className="gap-1.5 border-border text-[11px] text-muted-foreground">
              <Brain className="h-3 w-3"/>{tr("9 agents working together", "9 وكلاء يعملون معاً")}</Badge>
          </div>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:items-end">
          <Button onClick={newSession} className="gap-2 bg-purple-600 hover:bg-purple-500">
            <Plus className="h-4 w-4"/>{tr("New session", "جلسة جديدة")}</Button>
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {stats.map(s => <div key={s.label} className="rounded-xl border border-border/60 bg-background/60 px-2.5 py-2 text-center">
              <p className="text-sm font-bold text-purple-700 dark:text-purple-200">{s.value}</p>
              <p className="text-[10px] leading-tight text-muted-foreground">{s.label}</p></div>)}
          </div>
        </div>
      </div>
    </header>

    <div className="grid gap-4 lg:grid-cols-[268px_minmax(0,1fr)_352px]">
      {/* Mobile overlay */}
      {sideOpen && <button type="button" aria-label={tr("Close sessions", "أغلق الجلسات")} onClick={() => setSideOpen(false)}
        className="fixed inset-0 z-40 bg-black/60 lg:hidden"/>}

      {/* Sessions sidebar */}
      <aside className={`${sideOpen ? "fixed inset-y-0 start-0 z-50 block w-[286px] overflow-y-auto border-e border-border/60 bg-card p-3 shadow-2xl"
        : "hidden"} lg:static lg:z-auto lg:block lg:w-auto lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}>
        <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-semibold"><Clock className="h-4 w-4 text-purple-600 dark:text-purple-400"/>{tr("Sessions", "الجلسات")}</p>
            <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setSideOpen(false)} aria-label={tr("Close", "إغلاق")}><X className="h-4 w-4"/></Button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"/>
            <Input value={sessionQuery} onChange={e => setSessionQuery(e.target.value)} placeholder={tr("Search sessions…", "ابحث في الجلسات…")}
              className="h-8 bg-background ps-8 text-xs"/>
          </div>
          <div className="max-h-80 space-y-1 overflow-y-auto lg:max-h-[430px]">
            {visibleSessions.map(s => <div key={s.id} className={`group flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs transition ${s.id === activeId
              ? "border-purple-400/30 bg-purple-500/15 text-purple-700 dark:text-purple-100" : "border-transparent text-muted-foreground hover:bg-muted/50"}`}>
              {renamingId === s.id ? <Input autoFocus value={renameValue} onChange={e => setRenameValue(e.target.value)}
                onBlur={() => commitRename(s.id)} onKeyDown={e => { if (e.key === "Enter") commitRename(s.id); if (e.key === "Escape") setRenamingId(null); }}
                maxLength={60} className="h-7 flex-1 bg-background px-2 text-xs"/> : <>
                <button type="button" onClick={() => { setActiveId(s.id); setSideOpen(false); setError(""); }}
                  className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-start">
                  <span className="flex w-full items-center gap-2"><MessageSquare className="h-3.5 w-3.5 shrink-0"/><span className="line-clamp-1">{s.title}</span></span>
                  <span className="ps-5 text-[10px] opacity-70">{relTime(s.updatedAt)} · {s.messages.length} {tr("messages", "رسائل")}</span>
                </button>
                <button type="button" aria-label={tr("Rename session", "أعد تسمية الجلسة")} title={tr("Rename", "إعادة تسمية")}
                  onClick={() => { setRenamingId(s.id); setRenameValue(s.title); }}
                  className="opacity-0 transition group-hover:opacity-100 hover:text-purple-600 dark:hover:text-purple-300 focus:opacity-100"><Pencil className="h-3 w-3"/></button>
                <button type="button" onClick={() => deleteSession(s.id)} aria-label={tr("Delete session", "احذف الجلسة")}
                  className="opacity-0 transition group-hover:opacity-100 hover:text-red-400 focus:opacity-100"><X className="h-3 w-3"/></button>
              </>}
            </div>)}
            {!visibleSessions.length && <p className="px-2 py-3 text-[11px] text-muted-foreground">
              {sessions.length ? tr("No session matches your search.", "لا توجد جلسة تطابق البحث.") : tr("No sessions yet. Start a new one.", "لا توجد جلسات بعد. ابدأ جلسة جديدة.")}</p>}
          </div>

          <div className="space-y-2 rounded-xl border border-border/60 bg-background/50 p-2.5">
            <p className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><Brain className="h-3 w-3 text-purple-600 dark:text-purple-400"/>{tr("Layla remembers", "ليلى تتذكر")}</span>
              <span className="text-[10px] opacity-70">{memoryChips.length}</span></p>
            {memoryChips.length ? <div className="flex flex-wrap gap-1">{memoryChips.map((c, i) =>
              <span key={i} className="rounded-full border border-purple-400/20 bg-purple-500/10 px-2 py-0.5 text-[10px] text-purple-700 dark:text-purple-100">{c}</span>)}</div>
              : <p className="text-[10px] text-muted-foreground">{tr("Tell Layla your budget, favorite colors or size, and she will remember.",
                "قل لليلى ميزانيتك أو ألوانك المفضلة أو مقاسك وستتذكرها.")}</p>}
            <button type="button" onClick={() => { setTab("memory"); setSideOpen(false); }}
              className="flex items-center gap-1 text-[10px] font-medium text-purple-600 dark:text-purple-300 hover:underline">
              <SlidersHorizontal className="h-3 w-3"/>{tr("Edit preferences", "عدّل التفضيلات")}</button>
          </div>

          <div className="space-y-1 px-1">
            <p className="text-[11px] font-medium text-muted-foreground">{tr("The team", "الفريق")}</p>
            <p className="text-[10px] leading-relaxed text-muted-foreground">{tr("Style DNA · Outfit · Closet · Look Studio · Trend · Shopping · Try-On · Advisor · Admin",
              "بصمة الأسلوب · الإطلالة · الخزانة · استوديو الإطلالات · الترند · التسوق · التجربة · المستشار · الإدارة")}</p>
          </div>
        </div>
      </aside>

      {/* Chat */}
      <section className="flex min-h-[620px] flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/70 lg:h-[calc(100vh-232px)] lg:min-h-[560px]">
        <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5 sm:px-4">
          <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setSideOpen(true)} aria-label={tr("Sessions", "الجلسات")}><Menu className="h-4 w-4"/></Button>
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white shadow-sm"><Sparkles className="h-4 w-4"/></div>
            <div className="min-w-0 flex-1">
              <h2 className="line-clamp-1 text-sm font-semibold">{active?.title || tr("New conversation with Layla", "محادثة جديدة مع ليلى")}</h2>
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className={`inline-block h-1.5 w-1.5 rounded-full ${loading ? "animate-pulse bg-emerald-400" : "bg-emerald-400"}`}/>
                {loading ? tr("The team is working…", "الفريق يعمل…") : tr("Style DNA, outfits, closet, trends and shopping work together.", "بصمة الأسلوب والإطلالات والخزانة والترند والتسوق تعمل معاً.")}</p>
            </div>
          </div>
          {!!messages.length && <Button variant="ghost" size="sm" onClick={() => { setSessions(prev => prev.map(s => s.id === activeId ? { ...s, messages: [] } : s)); setError(""); }}
            className="gap-1 text-xs text-muted-foreground" title={tr("Clear chat", "امسح المحادثة")}><Trash2 className="h-3.5 w-3.5"/><span className="hidden sm:inline">{tr("Clear", "مسح")}</span></Button>}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-3 sm:p-5">
          {!messages.length && <div className="mx-auto flex max-w-xl flex-col items-center gap-4 py-8 text-center sm:py-12">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-purple-500/20 to-fuchsia-500/10 ring-1 ring-purple-400/30">
              <Sparkles className="h-7 w-7 text-purple-600 dark:text-purple-400"/></div>
            <div>
              <h3 className="text-lg font-semibold">{tr("How can Layla help today?", "كيف تساعدك ليلى اليوم؟")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{tr("Describe your day, occasion, city and budget. For example: job interview tomorrow in Casablanca, budget 500 MAD.",
                "صف يومك والمناسبة والمدينة والميزانية. مثال: مقابلة عمل غداً في الدار البيضاء، ميزانيتي 500 درهم.")}</p>
            </div>
            <div className="grid w-full gap-2 pt-2 sm:grid-cols-2">
              {quickPrompts.map(q => <button key={q.titleEn} type="button" onClick={() => ask(tr(q.en, q.ar))}
                className="group flex items-start gap-3 rounded-xl border border-border/70 bg-background/50 p-3 text-start transition hover:border-purple-400/50 hover:bg-purple-500/5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-300"><q.icon className="h-4 w-4"/></span>
                <span className="min-w-0"><span className="block text-xs font-semibold">{tr(q.titleEn, q.titleAr)}</span>
                  <span className="mt-0.5 line-clamp-2 block text-[11px] text-muted-foreground">{tr(q.en, q.ar)}</span></span>
              </button>)}
            </div>
          </div>}

          {messages.map(msg => {
            const isUser = msg.role === "user";
            const reply = msg.reply;
            const steps = reply?.steps || [];
            const okSteps = steps.filter(s => s.status === "ok").length;
            const maxMs = Math.max(1, ...steps.map(s => s.ms));
            return <div key={msg.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
              <div className={`flex max-w-full gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}>
                <div className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${isUser ? "bg-primary text-primary-foreground"
                  : "bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white"}`}>{isUser ? <User className="h-4 w-4"/> : <Sparkles className="h-4 w-4"/>}</div>
                <div className={`min-w-0 max-w-[min(720px,calc(100vw-84px))] space-y-2.5 ${isUser ? "items-end" : ""}`}>
                  <div className="group relative">
                    <div className={`whitespace-pre-wrap rounded-2xl p-3.5 text-sm leading-6 sm:p-4 ${isUser ? "rounded-ee-md bg-primary text-primary-foreground"
                      : "rounded-es-md border border-border/60 bg-muted/70"}`}>
                      {isUser ? msg.content : <RichText text={msg.content}/>}
                      {!isUser && streamingId === msg.id && <span aria-hidden="true" className="ms-0.5 inline-block h-4 w-1.5 animate-pulse bg-purple-400 align-middle"/>}
                      {msg.aborted && <span className="mt-2 block text-[10px] text-amber-600 dark:text-amber-400">{tr("Stopped. The answer may be incomplete.", "توقف الرد. قد يكون غير مكتمل.")}</span>}
                    </div>
                    <button type="button" onClick={() => copyMessage(msg.id, msg.content)} aria-label={tr("Copy message", "انسخ الرسالة")}
                      title={tr("Copy", "انسخ")}
                      className="absolute -top-2 end-2 rounded-full border border-border bg-background/90 p-1 text-muted-foreground opacity-0 shadow-sm transition group-hover:opacity-100 focus:opacity-100">
                      {copiedId === msg.id ? <Check className="h-3 w-3 text-emerald-400"/> : <Copy className="h-3 w-3"/>}</button>
                  </div>

                  {!!reply?.outfits?.length && <div className="space-y-2">{reply.outfits.slice(0, 2).map((o, i) =>
                    <div key={i} className="rounded-xl border border-border bg-background/60 p-3 text-xs">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 font-semibold"><Shirt className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400"/>{i === 0 ? tr("Main look", "الإطلالة الأساسية") : tr("Second option", "الخيار الثاني")} · {o.title}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-muted-foreground">
                        <p><span className="text-foreground">{tr("Top", "أعلى")}:</span> {o.top}</p>
                        <p><span className="text-foreground">{tr("Bottom", "أسفل")}:</span> {o.bottom}</p>
                        <p><span className="text-foreground">{tr("Shoes", "حذاء")}:</span> {o.shoes}</p>
                        <p><span className="text-foreground">{tr("Accessories", "إكسسوارات")}:</span> {o.accessories}</p>
                      </div>
                      {o.reason && <p className="mt-1.5 border-t border-border/60 pt-1.5 text-muted-foreground">{o.reason}</p>}
                      <Button size="sm" variant="outline" onClick={() => tryOnOutfit(o)} className="mt-2 h-7 gap-1 text-[11px]"><Wand2 className="h-3 w-3"/>{tr("Try on", "جرّب")}</Button>
                    </div>)}</div>}

                  {!!reply?.answer?.explanation && <p className="flex items-start gap-1.5 px-1 text-[11px] text-muted-foreground">
                    <BookIcon/>{reply.answer.explanation}</p>}

                  {!!reply?.learned?.length && <div className="flex flex-wrap items-center gap-1.5">{reply.learned.map((l, i) =>
                    <span key={i} className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-700 dark:text-emerald-300">
                      {tr("Remembered", "تذكرت")}: {l}</span>)}</div>}

                  {!!steps.length && <div className="overflow-hidden rounded-xl border border-border/60 bg-background/50">
                    <button type="button" onClick={() => setOpenSteps(prev => ({ ...prev, [msg.id]: !prev[msg.id] }))}
                      aria-expanded={!!openSteps[msg.id]}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-[11px] text-muted-foreground transition hover:text-foreground">
                      <span className="flex items-center gap-1.5"><Activity className="h-3 w-3 text-purple-600 dark:text-purple-400"/>{tr("Agent run", "سير الوكلاء")}
                        · {okSteps}/{steps.length} {tr("done", "ناجح")}{reply?.tookMs ? ` · ${(reply.tookMs / 1000).toFixed(1)}s` : ""}</span>
                      {openSteps[msg.id] ? <ChevronUp className="h-3.5 w-3.5"/> : <ChevronDown className="h-3.5 w-3.5"/>}
                    </button>
                    {openSteps[msg.id] && <div className="space-y-2 border-t border-border/60 p-3">
                      {steps.map((s, i) => <div key={i} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="flex items-center gap-1.5">
                            {s.status === "failed" ? <AlertCircle className="h-3 w-3 text-red-400"/> : <CheckCircle2 className="h-3 w-3 text-emerald-400"/>}
                            <span className="font-medium text-foreground/90">{s.agent}</span></span>
                          <span className="shrink-0 tabular-nums text-muted-foreground">{s.ms} ms</span>
                        </div>
                        <div className="h-1 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${s.status === "failed" ? "bg-red-400/70" : "bg-purple-400/70"}`}
                          style={{ width: `${Math.max(6, Math.min(100, (s.ms / maxMs) * 100))}%` }}/></div>
                        {s.status === "failed" && s.detail && <p className="text-[10px] text-red-700 dark:text-red-300">{s.detail}</p>}
                      </div>)}
                      {reply?.context?.provider && <p className="border-t border-border/60 pt-2 text-[10px] text-muted-foreground">
                        {tr("Provider", "المزود")}: {reply.context.provider} · {tr("memory items", "عناصر في الذاكرة")}: {reply.context.memoryItems}</p>}
                    </div>}
                  </div>}

                  {reply?.trends && <div className="rounded-xl border border-border bg-background/60 p-3 text-xs">
                    <p className="mb-1.5 flex items-center gap-1.5 font-semibold"><Radar className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400"/>{reply.trends.season}</p>
                    {!!reply.trends.forYou.length && <p><span className="text-foreground">{tr("Fits you", "يناسبك")}:</span> {reply.trends.forYou.join(" · ")}</p>}
                    {!!reply.trends.skip.length && <p className="text-muted-foreground">{tr("Skip", "تجاهل")}: {reply.trends.skip.join(" · ")}</p>}
                  </div>}

                  {!!reply?.products?.length && <div className="grid gap-2 sm:grid-cols-2">{reply.products.slice(0, 4).map(p =>
                    <article key={p.id} className="flex items-center gap-2.5 rounded-xl border border-border bg-background/70 p-2">
                      {p.image ? <img src={p.image} alt={p.name} className="h-16 w-12 rounded-lg object-cover"/> :
                        <div className="grid h-16 w-12 place-items-center rounded-lg bg-muted/40 text-muted-foreground"><Shirt className="h-4 w-4"/></div>}
                      <div className="min-w-0"><p className="line-clamp-2 text-xs font-semibold">{p.name}</p>
                        <p className="mt-1 text-xs font-bold text-purple-700 dark:text-purple-200">{p.price.toFixed(2)} {p.currency}</p></div>
                    </article>)}</div>}

                  {!!reply?.warnings?.includes("catalog_currency_usd") && <p className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                    <AlertCircle className="h-3 w-3"/>{tr("Catalog prices are in USD, not MAD.", "أسعار الكتالوج بالدولار، لا بالدرهم.")}</p>}

                  {!isUser && !!msg.content.trim() && streamingId !== msg.id && <div className="flex items-center gap-1.5">
                    <button type="button" disabled={feedbackBusy === msg.id} onClick={() => sendFeedback(msg, "like")}
                      aria-label={tr("This answer helped me", "أفادني هذا الرد")} title={tr("Helpful", "مفيد")}
                      className={`rounded-full border p-1.5 transition disabled:opacity-50 ${feedback[msg.id] === "like"
                        ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "border-border text-muted-foreground hover:border-emerald-400/40 hover:text-emerald-600 dark:hover:text-emerald-300"}`}>
                      <ThumbsUp className="h-3.5 w-3.5"/></button>
                    <button type="button" disabled={feedbackBusy === msg.id} onClick={() => sendFeedback(msg, "dislike")}
                      aria-label={tr("This answer did not help me", "لم يفدني هذا الرد")} title={tr("Not helpful", "غير مفيد")}
                      className={`rounded-full border p-1.5 transition disabled:opacity-50 ${feedback[msg.id] === "dislike"
                        ? "border-red-400/60 bg-red-500/15 text-red-700 dark:text-red-300" : "border-border text-muted-foreground hover:border-red-400/40 hover:text-red-600 dark:hover:text-red-300"}`}>
                      <ThumbsDown className="h-3.5 w-3.5"/></button>
                    <button type="button" onClick={() => copyMessage(msg.id, msg.content)} aria-label={tr("Copy answer", "انسخ الرد")} title={tr("Copy", "انسخ")}
                      className="rounded-full border border-border p-1.5 text-muted-foreground transition hover:text-foreground">
                      {copiedId === msg.id ? <Check className="h-3.5 w-3.5 text-emerald-400"/> : <Copy className="h-3.5 w-3.5"/>}</button>
                  </div>}
                </div>
              </div>
            </div>;
          })}

          {loading && streamingId === null && <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white"><Loader2 className="h-4 w-4 animate-spin"/></div>
            <div className="space-y-1"><p className="text-xs font-medium text-foreground/90">{tr("Orchestrator is calling the agents…", "المنسق يستدعي الوكلاء…")}</p>
              <p className="text-[11px]">{tr("Style DNA · Outfit · Trend · Shopping", "بصمة الأسلوب · الإطلالة · الترند · التسوق")}</p></div>
          </div>}
          <div ref={endRef}/>
        </div>

        <div className="border-t border-border/60 bg-background/30 p-3 sm:p-4">
          {!!suggestions.length && !loading && <div className="mb-2 flex flex-wrap gap-1.5">{suggestions.map(s =>
            <button key={s} type="button" onClick={() => ask(s)}
              className="rounded-full border border-purple-400/30 bg-purple-500/5 px-2.5 py-1 text-[11px] text-purple-700 dark:text-purple-200 transition hover:bg-purple-500/15">{s}</button>)}</div>}
          <form onSubmit={send} className="rounded-2xl border border-border/70 bg-background/70 p-2 focus-within:border-purple-400/50 focus-within:ring-1 focus-within:ring-purple-400/30">
            <Textarea ref={inputRef} value={input} onChange={e => { setInput(e.target.value); resizeComposer(e.currentTarget); }} onKeyDown={onComposerKey}
              rows={1} maxLength={1200} disabled={loading}
              placeholder={tr("Describe the occasion, weather, budget or ask a style question…", "صف المناسبة والطقس والميزانية أو اسأل عن الأسلوب…")}
              className="min-h-[40px] resize-none border-0 bg-transparent px-2 py-1.5 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"/>
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="hidden items-center gap-1 ps-1 text-[10px] text-muted-foreground sm:flex"><span className="rounded border border-border px-1">Enter</span>{tr("to send", "للإرسال")} · <span className="rounded border border-border px-1">Shift+Enter</span>{tr("new line", "سطر جديد")}</span>
                <Input value={city} onChange={e => setCity(e.target.value)} maxLength={80} placeholder={tr("City for weather (optional)", "مدينة الطقس (اختياري)")}
                  aria-label={tr("City for weather", "مدينة الطقس")} className="h-7 max-w-48 bg-background text-xs"/>
              </div>
              {loading ? <Button type="button" onClick={stopGeneration} variant="outline" size="sm" className="h-8 gap-1.5 text-xs" aria-label={tr("Stop generating", "أوقف الإنشاء")}>
                <Square className="h-3 w-3"/>{tr("Stop", "إيقاف")}</Button>
                : <Button type="submit" disabled={!input.trim()} className="h-8 gap-1.5 bg-purple-600 px-3 text-xs hover:bg-purple-500" aria-label={tr("Send", "أرسل")}>
                <Send className="h-3.5 w-3.5"/>{tr("Send", "أرسل")}</Button>}
            </div>
          </form>
          {error && <div role="alert" className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="h-3.5 w-3.5 shrink-0"/><span className="min-w-0 flex-1">{error}</span>
            {!!lastPrompt && <button type="button" onClick={() => ask(lastPrompt)} className="flex items-center gap-1 font-medium underline hover:no-underline">
              <RotateCcw className="h-3 w-3"/>{tr("Retry", "أعد المحاولة")}</button>}
            <button type="button" onClick={() => setError("")} aria-label={tr("Dismiss", "إغلاق")}><X className="h-3 w-3"/></button>
          </div>}
        </div>
      </section>

      {/* Studio panel */}
      <aside className="space-y-4">
        <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/70">
          <div className="border-b border-border/60 p-3">
            <div className="flex gap-1 rounded-xl bg-muted/40 p-1">
              {tabs.map(t => <button key={t.key} type="button" onClick={() => setTab(t.key)}
                aria-pressed={tab === t.key}
                className={`flex flex-1 items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition ${tab === t.key
                  ? "bg-background text-purple-600 dark:text-purple-300 shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                <t.icon className="h-3.5 w-3.5"/><span className="hidden sm:inline lg:hidden xl:inline">{tr(t.en, t.ar)}</span></button>)}
            </div>
          </div>
          <div className="space-y-3 p-3">
            {tab === "closet" && <>
              <label className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground transition hover:border-purple-400/50 hover:bg-purple-500/5 ${closetBusy ? "pointer-events-none opacity-70" : ""}`}>
                {closetBusy ? <Loader2 className="h-5 w-5 animate-spin text-purple-600 dark:text-purple-400"/> : <Upload className="h-5 w-5 text-purple-600 dark:text-purple-400"/>}
                <span className="text-xs font-medium">{closetBusy ? tr("Classifying your piece…", "جارٍ تصنيف القطعة…") : tr("Upload a clothing photo", "ارفع صورة قطعة ملابس")}</span>
                <span className="text-[10px]">{tr("The Closet Agent names it, finds its color and category.", "وكيل الخزانة يحدد اسمها ولونها وفئتها.")}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={closetBusy}
                  onChange={e => { const el = e.currentTarget; const f = el.files?.[0]; el.value = ""; if (f) uploadCloset(f); }}/>
              </label>
              <Button onClick={() => { setStudioOpen(true); setLook(null); }} disabled={!closet.length}
                className="w-full gap-2 bg-purple-600 hover:bg-purple-500"><Wand2 className="h-4 w-4"/>{tr("Open Look Studio", "افتح استوديو الإطلالات")}</Button>
              {!!closet.length && <p className="flex items-center justify-between text-[10px] text-muted-foreground">
                <span>{tr("Your closet", "خزانتك")}</span><span>{closet.length} {tr("pieces", "قطعة")}</span></p>}
              <div className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto">{closet.slice(0, 12).map(item =>
                <div key={item.id} className="group relative overflow-hidden rounded-lg border border-border bg-background/60">
                  {item.image ? <img src={item.image} alt={item.name} className="h-20 w-full object-cover"/> :
                    <div className="grid h-20 place-items-center bg-muted/40 text-muted-foreground"><Shirt className="h-5 w-5"/></div>}
                  <p className="line-clamp-1 p-1.5 text-[10px] text-muted-foreground">{item.name}</p>
                  <button type="button" onClick={() => removeClosetItem(item.id)} aria-label={tr("Remove item", "احذف القطعة")}
                    className="absolute end-1 top-1 rounded-full bg-background/90 p-0.5 text-muted-foreground opacity-0 shadow-sm transition group-hover:opacity-100 hover:text-red-400 focus:opacity-100">
                    <X className="h-3 w-3"/></button></div>)}
              </div>
              {!closet.length && <p className="rounded-xl bg-muted/30 p-3 text-center text-[11px] text-muted-foreground">{tr("No items yet. Add your first piece above.", "لا توجد قطع بعد. أضف أول قطعة من الأعلى.")}</p>}
            </>}

            {tab === "lookbook" && <>
              {!lookbook.length && <p className="rounded-xl bg-muted/30 p-3 text-center text-[11px] text-muted-foreground">{tr("No saved looks yet. Create one in Look Studio.", "لا توجد إطلالات محفوظة بعد. أنشئ واحدة في استوديو الإطلالات.")}</p>}
              <div className="max-h-[420px] space-y-3 overflow-y-auto">{lookbook.map(l =>
                <div key={l.id} className="rounded-xl border border-border bg-background/60 p-2.5">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0"><p className="line-clamp-1 text-xs font-semibold">{l.title}</p>
                      <p className="text-[10px] text-muted-foreground">{l.occasion} · {l.pieces.length} {tr("pieces", "قطع")} · {relTime(l.createdAt)}</p></div>
                    <button type="button" onClick={() => deleteLook(l.id)} aria-label={tr("Remove look", "احذف الإطلالة")} className="text-muted-foreground hover:text-red-400"><X className="h-3.5 w-3.5"/></button>
                  </div>
                  {pieceGrid(l.pieces, "sm")}
                  <div className="mt-2 flex gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => { setLook(l); setPicked(l.pieces.map(p => p.id)); setStudioOpen(true); }}
                      className="h-7 flex-1 text-[11px]">{tr("Open", "افتح")}</Button>
                    <Button size="sm" variant="outline" onClick={() => tryOnLook(l)} className="h-7 flex-1 gap-1 text-[11px]"><Wand2 className="h-3 w-3"/>{tr("Try on", "جرّب")}</Button>
                  </div>
                </div>)}</div>
            </>}

            {tab === "tryon" && <>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground transition hover:border-purple-400/50 hover:bg-purple-500/5">
                {photo && <img src={photo} alt="" className="h-7 w-7 rounded-full object-cover"/>}
                <Upload className="h-4 w-4 text-purple-600 dark:text-purple-400"/>{photo ? tr("Photo ready · change", "الصورة جاهزة · غيّر") : tr("Upload your photo", "ارفع صورتك")}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
                  onChange={async e => { const el = e.currentTarget; const f = el.files?.[0]; if (!f) return; const dataUrl = await fileToDataUrl(f); el.value = ""; setPhoto(dataUrl); setTryOnImage(""); }}/>
              </label>
              <Input value={tryOn.item} onChange={e => setTryOn({ ...tryOn, item: e.target.value })} maxLength={160}
                placeholder={tr("Garment, e.g. beige blazer", "القطعة، مثال: بليزر بيج")} className="bg-background text-xs"/>
              <div className="flex gap-2">
                <Input value={tryOn.color} onChange={e => setTryOn({ ...tryOn, color: e.target.value })} maxLength={40} placeholder={tr("Color", "اللون")} className="bg-background text-xs"/>
                <Input value={tryOn.size} onChange={e => setTryOn({ ...tryOn, size: e.target.value })} maxLength={20} placeholder={tr("Size", "المقاس")} className="bg-background text-xs"/>
              </div>
              <Button onClick={runTryOn} disabled={tryOnBusy || !photo || !tryOn.item.trim()} className="w-full gap-2 bg-purple-600 hover:bg-purple-500">
                {tryOnBusy ? <Loader2 className="h-4 w-4 animate-spin"/> : <Wand2 className="h-4 w-4"/>}{tryOnBusy ? tr("Rendering your look…", "جارٍ إنشاء التجربة…") : tr("Generate try-on", "أنشئ التجربة")}</Button>
              {tryOnImage && <div className="space-y-2">
                <img src={tryOnImage} alt={tr("Virtual try-on result", "نتيجة تجربة الملابس")} className="w-full rounded-xl border border-border object-cover"/>
                <a href={tryOnImage} download="genfashion-tryon.png" className="inline-flex items-center gap-1.5 text-[11px] font-medium text-purple-600 dark:text-purple-300 hover:underline">
                  <Download className="h-3.5 w-3.5"/>{tr("Download image", "حمّل الصورة")}</a>
              </div>}
              <p className="text-[10px] leading-relaxed text-muted-foreground">{tr("Your photo is sent to the AI provider to render this image. Do not upload photos of other people.",
                "تُرسل صورتك إلى مزود الذكاء الاصطناعي لإنشاء الصورة. لا ترفع صور أشخاص آخرين.")}</p>
            </>}

            {tab === "memory" && <>
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground"><Brain className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400"/>{tr("Layla's memory", "ذاكرة ليلى")}</p>
                <p className="text-[10px] leading-relaxed text-muted-foreground">{tr("Edit what Layla remembers about you. Changes apply to the next answers.",
                  "عدّل ما تتذكره ليلى عنك. تُطبَّق التغييرات على الردود القادمة.")}</p>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium">{tr("Favorite colors", "الألوان المفضلة")}</p>
                <div className="flex flex-wrap gap-1">{memColors.map(c =>
                  <span key={c} className="flex items-center gap-1 rounded-full border border-purple-400/30 bg-purple-500/10 px-2 py-0.5 text-[10px] text-purple-700 dark:text-purple-100">
                    {c}<button type="button" onClick={() => setMemColors(prev => prev.filter(x => x !== c))} aria-label={`${tr("Remove", "احذف")} ${c}`}><X className="h-2.5 w-2.5"/></button></span>)}
                  {!memColors.length && <span className="text-[10px] text-muted-foreground">{tr("None yet.", "لا شيء بعد.")}</span>}</div>
                <div className="flex gap-1.5">
                  <Input value={memColorInput} onChange={e => setMemColorInput(e.target.value)} maxLength={30}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addMemColor(); } }}
                    placeholder={tr("Add a color, e.g. Navy", "أضف لوناً، مثال: كحلي")} className="h-8 bg-background text-xs"/>
                  <Button type="button" variant="outline" size="sm" onClick={addMemColor} className="h-8 px-2.5" aria-label={tr("Add color", "أضف لوناً")}><Plus className="h-3.5 w-3.5"/></Button>
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium">{tr("Budget", "الميزانية")}</p>
                <div className="flex gap-1.5">
                  <Input value={memBudget} onChange={e => setMemBudget(e.target.value.replace(/[^\d.]/g, ""))} maxLength={9} inputMode="decimal"
                    placeholder={tr("No limit", "بلا حد")} className="h-8 flex-1 bg-background text-xs"/>
                  <select value={memCurrency} onChange={e => setMemCurrency(e.target.value === "USD" ? "USD" : "MAD")}
                    aria-label={tr("Currency", "العملة")} className="h-8 rounded-md border border-input bg-background px-2 text-xs">
                    <option value="MAD">MAD</option><option value="USD">USD</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium">{tr("Sizes", "المقاسات")}</p>
                <div className="flex flex-wrap gap-1">{memSizes.map(s =>
                  <span key={s} className="flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px]">
                    {s}<button type="button" onClick={() => setMemSizes(prev => prev.filter(x => x !== s))} aria-label={`${tr("Remove", "احذف")} ${s}`}><X className="h-2.5 w-2.5"/></button></span>)}
                  {!memSizes.length && <span className="text-[10px] text-muted-foreground">{tr("None yet.", "لا شيء بعد.")}</span>}</div>
                <div className="flex gap-1.5">
                  <Input value={memSizeInput} onChange={e => setMemSizeInput(e.target.value)} maxLength={20}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addMemSize(); } }}
                    placeholder={tr("Add a size, e.g. M", "أضف مقاساً، مثال: M")} className="h-8 bg-background text-xs"/>
                  <Button type="button" variant="outline" size="sm" onClick={addMemSize} className="h-8 px-2.5" aria-label={tr("Add size", "أضف مقاساً")}><Plus className="h-3.5 w-3.5"/></Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5"><p className="text-[11px] font-medium">{tr("Body type", "نوع الجسم")}</p>
                  <Input value={memBodyType} onChange={e => setMemBodyType(e.target.value)} maxLength={60} placeholder={tr("e.g. athletic", "مثال: رياضي")} className="h-8 bg-background text-xs"/></div>
                <div className="space-y-1.5"><p className="text-[11px] font-medium">{tr("Skin tone", "لون البشرة")}</p>
                  <Input value={memSkinTone} onChange={e => setMemSkinTone(e.target.value)} maxLength={40} placeholder={tr("e.g. olive", "مثال: قمحي")} className="h-8 bg-background text-xs"/></div>
              </div>
              <Button onClick={saveMemory} disabled={memBusy} className="w-full gap-2 bg-purple-600 hover:bg-purple-500">
                {memBusy ? <Loader2 className="h-4 w-4 animate-spin"/> : <Save className="h-4 w-4"/>}{tr("Save preferences", "احفظ التفضيلات")}</Button>
            </>}
          </div>
        </div>
      </aside>
    </div>

    {/* Look Studio sheet */}
    {studioOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={tr("Look Studio", "استوديو الإطلالات")}>
      <div dir={ar ? "rtl" : "ltr"} className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-border bg-card sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-border/60 p-4">
          <div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-purple-600 dark:text-purple-400"><Wand2 className="h-3.5 w-3.5"/>LOOK STUDIO</p>
            <h2 className="mt-1 text-lg font-semibold">{tr("Build a look from your closet", "أنشئ إطلالة من خزانتك")}</h2></div>
          <Button variant="ghost" size="sm" onClick={() => setStudioOpen(false)} aria-label={tr("Close", "إغلاق")}><X className="h-4 w-4"/></Button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div>
            <p className="mb-1.5 flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>{tr("Pick up to 6 pieces. Leave empty and the agent picks for you.", "اختر حتى 6 قطع. اتركه فارغاً ليختار الوكيل عنك.")}</span>
              <span className="shrink-0 tabular-nums">{picked.length}/6</span></p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{closet.slice(0, 24).map(item => {
              const on = picked.includes(item.id);
              return <button key={item.id} type="button" onClick={() => togglePicked(item.id)} aria-pressed={on}
                className={`relative overflow-hidden rounded-xl border text-start transition ${on ? "border-purple-400 ring-2 ring-purple-400/40" : "border-border hover:border-purple-400/40"}`}>
                {item.image ? <img src={item.image} alt={item.name} className="h-20 w-full object-cover"/> :
                  <div className="grid h-20 place-items-center bg-muted/40 text-muted-foreground"><Shirt className="h-5 w-5"/></div>}
                <p className="line-clamp-1 p-1.5 text-[10px] text-muted-foreground">{item.name}</p>
                {on && <span className="absolute start-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-purple-500 text-white"><Check className="h-3 w-3"/></span>}
              </button>; })}</div>
          </div>
          <div className="flex gap-2">
            <Input value={lookRequest} onChange={e => setLookRequest(e.target.value)} maxLength={120}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); createLook(); } }}
              placeholder={tr("Occasion, e.g. dinner with friends", "المناسبة، مثال: عشاء مع أصدقاء")} className="flex-1 bg-background text-sm"/>
            <Button onClick={createLook} disabled={lookBusy} className="gap-2 bg-purple-600 hover:bg-purple-500">
              {lookBusy ? <Loader2 className="h-4 w-4 animate-spin"/> : <Sparkles className="h-4 w-4"/>}{tr("Create look", "أنشئ الإطلالة")}</Button>
          </div>
          {look && <div className="space-y-3 rounded-2xl border border-purple-400/30 bg-purple-500/5 p-3">
            <div className="flex items-start justify-between gap-2">
              <div><p className="text-sm font-semibold">{look.title}</p>
                <p className="text-[11px] text-muted-foreground">{look.occasion} · {look.pieces.map(p => p.code).join(" · ")}</p></div>
              <Badge variant="outline" className="border-purple-400/40 text-[10px] text-purple-600 dark:text-purple-300">{look.pieces.length} {tr("pieces", "قطع")}</Badge>
            </div>
            {pieceGrid(look.pieces, "md")}
            {look.balance && <p className="text-xs text-muted-foreground">{look.balance}</p>}
            {!!look.stylingNotes.length && <ul className="space-y-1 text-xs">{look.stylingNotes.map((n, i) =>
              <li key={i} className="flex gap-1.5"><span className="text-purple-600 dark:text-purple-400">•</span><span>{n}</span></li>)}</ul>}
            {!!look.missing.length && <p className="text-[11px] text-amber-600 dark:text-amber-400">{tr("Adds strength", "يزيدها قوة")}: {look.missing.join(" · ")}</p>}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={saveLookToBook} disabled={lookSaveBusy} className="gap-1.5 text-xs">
                {lookSaveBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <Save className="h-3.5 w-3.5"/>}{tr("Save to lookbook", "احفظ في الإطلالات")}</Button>
              <Button size="sm" variant="outline" onClick={() => tryOnLook(look)} className="gap-1.5 text-xs"><Wand2 className="h-3.5 w-3.5"/>{tr("Try on this look", "جرّب هذه الإطلالة")}</Button>
            </div>
          </div>}
          {error && <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="h-3.5 w-3.5 shrink-0"/><span>{error}</span></div>}
        </div>
      </div>
    </div>}
  </main>;
}

function BookIcon() {
  return <span aria-hidden="true" className="mt-0.5 inline-block h-3 w-3 shrink-0 rounded-full border border-purple-400/50 text-[8px] font-bold leading-[10px] text-purple-600 dark:text-purple-400">i</span>;
}
