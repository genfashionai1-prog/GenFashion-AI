import { useEffect, useState } from "react";
import { useSearch } from "wouter";
import { authFetch } from "@/lib/auth-fetch";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { Check, Loader2, Save, Sparkles } from "lucide-react";

const garments = ["Jacket", "Coat", "Shirt", "T-shirt", "Trousers", "Dress", "Skirt", "Sweater", "Bag"];
const materials = ["Premium cotton", "Wool blend", "Denim", "Linen", "Recycled nylon", "Leather", "Silk", "Knit"];
const colors: Record<string, string> = { Beige: "#c7ad8c", Black: "#27252a", White: "#e8e5df", Brown: "#795744", Navy: "#303d58", Olive: "#687052", Burgundy: "#753e4c", Gray: "#85868b", Lavender: "#998bb0", Yellow: "#e2b839" };
const fits = ["Relaxed", "Oversized", "Tailored", "Regular", "Cropped", "Wide-leg", "Slim"];
const details = ["Minimal seams", "Utility pockets", "Metal hardware", "Contrast stitching", "Layered panels", "Adjustable hem", "Pleats", "Embroidery"];
type Concept = { title: string; description: string; imageUrl?: string; garment: string; material: string; color: string; fit: string; details: string[] };

function conceptArtwork(concept: Concept) {
  const fill = colors[concept.color] || colors.Beige;
  const shape = concept.garment === "Trousers" || concept.garment === "Skirt"
    ? `<path d="M100 78h120l-9 61-10 102h-43l-5-92-6 92h-43l-2-102z"/>`
    : concept.garment === "Bag"
      ? `<path d="M112 100h96l18 122H94z"/><path d="M130 103V80a30 30 0 0 1 60 0v23" fill="none" stroke="${fill}" stroke-width="12"/>`
      : `<path d="m128 61 25-16h14l25 16 47 31-22 43-25-17v112H128V118l-25 17-22-43z"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#231a2d"/><stop offset="1" stop-color="#101014"/></linearGradient><linearGradient id="shine" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs><rect width="320" height="320" rx="24" fill="url(#bg)"/><circle cx="260" cy="60" r="72" fill="#9c48ef" opacity=".13"/><path d="M67 267h186" stroke="#fff" stroke-opacity=".18"/><g fill="${fill}" stroke="#fff" stroke-opacity=".18" stroke-width="2">${shape}<path d="M116 101v108M204 101v108" fill="none" stroke="url(#shine)" stroke-width="3"/></g><text x="24" y="295" fill="#ddd1eb" font-family="Arial" font-size="11" letter-spacing="2">GENFASHION · CONCEPT STUDY</text></svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

export default function GenerateDesign() {
  const { firebaseUser } = useAuth();
  const ar = useTheme().language === "arabic", tr = (en: string, arabic: string) => ar ? arabic : en;
  const search = useSearch();
  const designId = new URLSearchParams(search).get("designId") || "";
  const [prompt, setPrompt] = useState(() => (new URLSearchParams(search).get("prompt") || "").slice(0, 600));
  const [garment, setGarment] = useState("Jacket"), [material, setMaterial] = useState("Premium cotton");
  const [color, setColor] = useState("Beige"), [fit, setFit] = useState("Relaxed");
  const [selectedDetails, setSelectedDetails] = useState<string[]>(["Minimal seams"]);
  const [referenceImage, setReferenceImage] = useState<{ mimeType: "image/jpeg" | "image/png" | "image/webp"; data: string; name: string } | null>(null);
  const [concepts, setConcepts] = useState<Concept[]>([]), [loading, setLoading] = useState(false);
  const [generationMode, setGenerationMode] = useState<"template" | "ai" | "">("");
  const [imagesGenerated, setImagesGenerated] = useState(false);
  const [saving, setSaving] = useState(""), [saved, setSaved] = useState<string[]>([]), [error, setError] = useState("");
  const [editingId, setEditingId] = useState("");
  useEffect(() => {
    if (!designId || !firebaseUser) return;
    let active = true;
    void authFetch("/api/designs/" + encodeURIComponent(designId)).then(async r => {
      if (!r.ok) throw Error();
      return r.json();
    }).then(d => {
      if (!active) return;
      const meta = d.metadata || {};
      setEditingId(d.id); setPrompt(meta.requestPrompt || d.prompt || "");
      if (meta.garment) setGarment(meta.garment);
      if (meta.material) setMaterial(meta.material);
      if (meta.color && colors[meta.color]) setColor(meta.color);
      if (meta.fit) setFit(meta.fit);
      if (Array.isArray(meta.details)) setSelectedDetails(meta.details);
      setConcepts([{ title: d.title, description: d.prompt, imageUrl: d.imageUrl, garment: meta.garment || "Jacket", material: meta.material || "Premium cotton",
        color: meta.color || "Beige", fit: meta.fit || "Relaxed", details: Array.isArray(meta.details) ? meta.details : [] }]);
    }).catch(() => { if (active) setError(tr("Could not reopen this concept.", "تعذر فتح هذا التصور.")); });
    return () => { active = false; };
  }, [designId, firebaseUser, ar]);
  const toggleDetail = (value: string) => setSelectedDetails(current => current.includes(value) ? current.filter(x => x !== value) : [...current, value]);
  async function generate(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError(""); setConcepts([]); setGenerationMode(""); setSaved([]);
    try {
      const request: RequestInit = { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, garment, material, color, fit, details: selectedDetails,
          ...(referenceImage ? { referenceImage: { mimeType: referenceImage.mimeType, data: referenceImage.data } } : {}) }) };
      const r = firebaseUser ? await authFetch("/api/generate", request) : await fetch("/api/generate", request);
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(data.message || tr("Generation failed. Try again.", "تعذر إنشاء التصورات. حاول مجدداً."));
      setConcepts(data.concepts || []); setGenerationMode(data.mode || "template"); setImagesGenerated(data.imageGeneration === true);
    } catch (err) { setError(err instanceof Error ? err.message : tr("Generation failed.", "تعذر إنشاء التصورات.")); }
    finally { setLoading(false); }
  }
  async function save(concept: Concept) {
    if (!firebaseUser) return;
    setSaving(concept.title); setError("");
    try {
      const metadata = { garment: concept.garment, material: concept.material, color: concept.color, fit: concept.fit, details: concept.details, requestPrompt: prompt };
      const r = editingId
        ? await authFetch("/api/designs/" + encodeURIComponent(editingId), { method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: concept.title, prompt: prompt.trim() || concept.description, imageUrl: concept.imageUrl || conceptArtwork(concept), metadata }) })
        : await authFetch("/api/designs/save", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: firebaseUser.uid, title: concept.title, prompt: concept.description,
            imageUrl: concept.imageUrl || conceptArtwork(concept), kind: "concept", metadata }) });
      if (!r.ok) throw Error();
      setSaved(current => [...current, concept.title]);
    } catch { setError(tr("Could not save this concept.", "تعذر حفظ هذا التصور.")); }
    finally { setSaving(""); }
  }
  const selectClass = "mt-2 w-full rounded-xl border border-white/10 bg-[#17151b] px-3 py-3 text-sm text-white outline-none focus:border-purple-500";
  return <main dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-[#0b0a0e] px-4 py-10 text-white">
    <div className="mx-auto max-w-6xl space-y-8">
        <header className="max-w-3xl"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.22em] text-purple-300"><Sparkles className="h-4 w-4"/> AI FASHION DESIGNER</p>
        {editingId && <p className="mt-2 text-xs font-semibold text-emerald-300">{tr("Editing a saved studio concept", "تعديل تصور محفوظ في الاستوديو")}</p>}
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{tr("Imagine your next piece.", "تخيّل قطعتك القادمة.")}</h1>
        <p className="mt-3 text-zinc-400">{tr("Turn a direction and a few design choices into three distinct creative concepts.", "حوّل وصفك واختياراتك إلى ثلاثة تصورات إبداعية مختلفة.")}</p></header>
      <form onSubmit={generate} className="grid gap-6 rounded-3xl border border-white/10 bg-[#131217] p-5 sm:p-7 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-5"><label className="block text-sm font-semibold">{tr("Your design direction", "وصف التصميم")}
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)} maxLength={1200} rows={5} placeholder={tr("A modern oversized beige jacket with minimalist details and a relaxed silhouette…", "سترة بيج عصرية واسعة بتفاصيل بسيطة وقصّة مريحة…")}
            className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-6 outline-none placeholder:text-zinc-600 focus:border-purple-500" /></label>
          <div className="grid grid-cols-2 gap-4">
            <label className="text-sm font-semibold">{tr("Piece", "القطعة")}<select className={selectClass} value={garment} onChange={e => setGarment(e.target.value)}>{garments.map(x => <option key={x}>{x}</option>)}</select></label>
            <label className="text-sm font-semibold">{tr("Material", "الخامة")}<select className={selectClass} value={material} onChange={e => setMaterial(e.target.value)}>{materials.map(x => <option key={x}>{x}</option>)}</select></label>
            <label className="text-sm font-semibold">{tr("Silhouette", "القصّة")}<select className={selectClass} value={fit} onChange={e => setFit(e.target.value)}>{fits.map(x => <option key={x}>{x}</option>)}</select></label>
            <label className="text-sm font-semibold">{tr("Color", "اللون")}<select className={selectClass} value={color} onChange={e => setColor(e.target.value)}>{Object.keys(colors).map(x => <option key={x}>{x}</option>)}</select></label>
          </div>
          <label className="block rounded-xl border border-dashed border-white/15 bg-black/10 p-3 text-sm"><span className="font-semibold">{tr("Optional visual reference", "صورة مرجعية اختيارية")}</span>
            <span className="mt-1 block text-xs text-zinc-500">{tr("JPEG, PNG or WebP · up to 4 MB. Sent only for this AI generation, never saved to your library.", "JPEG أو PNG أو WebP · حتى 4 ميغابايت. تُرسل لهذا التوليد فقط ولا تُحفظ في مكتبتك.")}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-3 block w-full text-xs text-zinc-400" onChange={e => {
              const file = e.target.files?.[0]; if (!file) { setReferenceImage(null); return; }
              if (file.size > 4 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError(tr("Choose a JPEG, PNG or WebP image under 4 MB.", "اختر صورة JPEG أو PNG أو WebP لا تتجاوز 4 ميغابايت.")); e.target.value = ""; return; }
              const reader = new FileReader(); reader.onload = () => setReferenceImage({ mimeType: file.type as "image/jpeg" | "image/png" | "image/webp", data: String(reader.result).split(",")[1] || "", name: file.name }); reader.onerror = () => setError(tr("Could not read this image.", "تعذرت قراءة الصورة.")); reader.readAsDataURL(file);
            }}/>
            {referenceImage && <span className="mt-2 block text-xs text-purple-200">{referenceImage.name}<button type="button" className="ms-3 underline" onClick={() => setReferenceImage(null)}>{tr("Remove", "إزالة")}</button></span>}
          </label>
          <fieldset><legend className="text-sm font-semibold">{tr("Details", "التفاصيل")}</legend><div className="mt-2 flex flex-wrap gap-2">{details.map(item => <button type="button" key={item} aria-pressed={selectedDetails.includes(item)} onClick={() => toggleDetail(item)} className={`rounded-full border px-3 py-2 text-xs transition ${selectedDetails.includes(item) ? "border-purple-400 bg-purple-500/15 text-purple-200" : "border-white/10 text-zinc-400 hover:border-white/30"}`}>{item}</button>)}</div></fieldset>
          <button disabled={loading} className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-3 font-semibold disabled:opacity-60">{loading ? <Loader2 className="me-2 h-4 w-4 animate-spin"/> : <Sparkles className="me-2 h-4 w-4"/>}{tr("Generate 3 concepts", "أنشئ 3 تصورات")}</button>
        </div>
        <aside className="flex min-h-56 flex-col justify-between rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_top_right,_rgba(139,62,205,.22),_transparent_55%),#0c0b0f] p-6">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-purple-300">CONCEPT STUDIO</p><h2 className="mt-3 text-2xl font-bold">{tr("Creative exploration,\nwithout the factory spec.", "استكشاف إبداعي،\nدون مخططات تصنيع.")}</h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-zinc-400">{tr("Explore proportion, palette, material and finish. Each result is an early visual direction for inspiration and iteration.", "استكشف النسب والألوان والخامات والتشطيبات. كل نتيجة اتجاه بصري أولي للإلهام والتطوير.")}</p></div>
          <div className="mt-8 flex flex-wrap gap-2 text-xs text-zinc-300">{[garment, material, fit, color].map(x => <span key={x} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">{x}</span>)}</div>
        </aside>
      </form>
      {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      {loading && <p className="text-sm text-purple-200">{tr("Building three creative directions…", "جارٍ إعداد ثلاثة اتجاهات إبداعية…")}</p>}
      {!!concepts.length && <section className="space-y-4"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-purple-300">YOUR CONCEPTS</p><h2 className="mt-1 text-2xl font-bold">{tr("Choose a direction to keep exploring", "اختر اتجاهاً لمواصلة تطويره")}</h2></div>
        {generationMode === "template" && <p className="rounded-xl border border-amber-400/20 bg-amber-300/5 p-3 text-xs leading-5 text-amber-100/80">{tr("Preview mode: concepts are composed from your choices. Add AGNES_API_KEY on the server to enable AI-generated creative directions and images.", "وضع المعاينة: تُركّب التصورات من اختياراتك. أضف OPENAI_API_KEY على الخادم لتفعيل الاتجاهات الإبداعية المولّدة بالنموذج.")}</p>}
        {generationMode === "ai" && !imagesGenerated && <p className="rounded-xl border border-amber-400/20 bg-amber-300/5 p-3 text-xs leading-5 text-amber-100/80">{tr("Creative directions were generated. Image generation was unavailable, so the cards show concept sketches instead.", "تم إنشاء الاتجاهات الإبداعية. تعذر توليد الصور، لذا تعرض البطاقات رسومات تخطيطية للتصورات.")}</p>}
        <div className="grid gap-4 md:grid-cols-3">{concepts.map(c => <article key={c.title} className="overflow-hidden rounded-2xl border border-white/10 bg-[#141318]">
          <img src={c.imageUrl || conceptArtwork(c)} alt={`${c.color} ${c.garment} concept illustration`} className="aspect-square w-full object-cover" />
          <div className="space-y-3 p-4"><div><p className="text-xs font-bold uppercase tracking-widest text-purple-300">{c.title}</p><h3 className="mt-2 font-semibold">{c.color} {c.garment}</h3></div><p className="text-sm leading-6 text-zinc-400">{c.description}</p>
            <div className="flex flex-wrap gap-1.5">{[c.material, c.fit, ...c.details].map((v, i) => <span key={`${v}-${i}`} className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300">{v}</span>)}</div>
            <button onClick={() => void save(c)} disabled={!firebaseUser || saving === c.title || saved.includes(c.title)} className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2.5 text-sm hover:bg-white/5 disabled:opacity-50">
              {saved.includes(c.title) ? <><Check className="h-4 w-4"/>{tr("Saved to wardrobe", "حُفظ في خزانتي")}</> : saving === c.title ? <Loader2 className="h-4 w-4 animate-spin"/> : <><Save className="h-4 w-4"/>{tr("Save concept", "احفظ التصور")}</>}</button>
          </div></article>)}</div>
        {!firebaseUser && <p className="text-sm text-zinc-400">{tr("Sign in to save concepts to your wardrobe.", "سجّل الدخول لحفظ التصورات في خزانتك.")}</p>}
      </section>}
      <p className="border-t border-white/10 pt-4 text-xs leading-5 text-zinc-500">{tr("Concepts are creative references only. They are not technical patterns, measurements, material specifications, or manufacturing-ready files.", "هذه التصورات مراجع إبداعية فقط، وليست باترونات تقنية أو قياسات أو مواصفات خامات أو ملفات جاهزة للتصنيع.")}</p>
    </div>
  </main>;
}
