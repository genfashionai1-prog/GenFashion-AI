import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
// Local line icons keep this page independent of the incomplete icon type declarations.
function icon(path: string) {
  return function MarketIcon({ className }: { className?: string }) {
    return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;
  };
}
const Search = icon("M21 21l-4.5-4.5M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z");
const Sparkles = icon("M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z");
const Star = icon("M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z");
const Heart = icon("M20.8 8.6c0 4.1-5.3 8.6-8.8 11.1C8.5 17.2 3.2 12.7 3.2 8.6c0-5.3 6.4-7 8.8-2.6 2.4-4.4 8.8-2.7 8.8 2.6Z");
const ShoppingBag = icon("M4 8h16l1 13H3L4 8ZM8 9V6a4 4 0 0 1 8 0v3");
const SlidersHorizontal = icon("M3 6h18M3 12h18M3 18h18M8 3v6M16 9v6M10 15v6");
const ArrowUpDown = icon("M8 20V4l-4 4M8 4l4 4M16 4v16l-4-4M16 20l4-4");
const ImageOff = icon("M3 3l18 18M4 8v11h13M8 4h12v12M5 15l4-4 3 3");
const Minus = icon("M5 12h14");
const Plus = icon("M5 12h14M12 5v14");
const Trash2 = icon("M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v8M14 10v8");
const RefreshCw = icon("M20 7v5h-5M4 17v-5h5M5 9a8 8 0 0 1 14-3l1 6M4 12l1 6a8 8 0 0 0 14-3");
const Check = icon("M4 12l5 5L20 6");
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { useTheme } from "@/hooks/useTheme";
import { useToast } from "@/hooks/use-toast";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { authFetch } from "@/lib/auth-fetch";
import CheckoutPanel from "@/components/CheckoutPanel";
import { Link } from "wouter";
import { CATEGORIES, AUDIENCES, productCategory } from "@shared/style-discovery";
import { useAuth } from "@/hooks/useAuth";

interface Product {
  audience?: string;
  fit?: string; material?: string; occasions?: string[]; shippingInfo?: string; returnPolicy?: string;
  sellerId?: string; category?: string; stock?: number; variantStock?: Record<string, number>;
  id: number; name: string; brand: string; style: string; price: number;
  originalPrice?: number; image?: string; colors?: string[]; sizes?: string[];
  description?: string; rating?: number; reviewsCount?: number; isPro?: boolean; featured?: boolean;
}
interface BagItem { id: number; size: string; quantity: number }
interface StyleProfile { primaryStyle?: string; styleMix?: Record<string, number> }
const BAG_KEY = "genfashion.market.bag.v1";
const SAVED_KEY = "wishlist";

function readStorage<T>(key: string, fallback: T): T {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; }
  catch { return fallback; }
}
function writeStorage(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage may be unavailable. */ }
}
function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}
function matchesDNA(style: string, profile: StyleProfile | null) {
  if (!profile) return false;
  const keys = [profile.primaryStyle || "", ...Object.entries(profile.styleMix || {})
    .sort((a, b) => b[1] - a[1]).slice(0, 2).map(([key]) => key)];
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
  const target = normalize(style);
  return keys.some(key => {
    const k = normalize(key);
    return k.length >= 4 && (target.includes(k) || k.includes(target) ||
      ["minimal", "street", "classic", "casual", "elegant", "vintage", "boho", "techwear"].some(
        token => k.includes(token) && target.includes(token)
      ));
  });
}
function ProductImage({ product, className = "" }: { product: Product; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [product.image]);
  if (!failed && product.image) return <img src={product.image} alt={product.name} loading="lazy"
    onError={() => setFailed(true)} className={"h-full w-full object-cover " + className} />;

  const name = product.name.toLowerCase();
  const kind = /shoe|loaf|sneaker|boot/.test(name) ? "shoe" : /pant|trouser|cargo|jean/.test(name) ? "pants"
    : /bag|tote/.test(name) ? "bag" : /dress|kimono/.test(name) ? "dress" : "top";
  const tones = ["#796782", "#857765", "#596977", "#765957", "#607366"];
  const tone = tones[Math.abs(product.id) % tones.length];
  const gradient = "market-preview-" + product.id;
  return <div className={"relative flex h-full w-full items-center justify-center overflow-hidden bg-zinc-800 " + className}
    role="img" aria-label={product.name + " — illustration preview"}>
    <svg viewBox="0 0 240 300" className="h-full w-full" aria-hidden="true">
      <defs><linearGradient id={gradient} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#36313c" /><stop offset="1" stopColor="#19191e" /></linearGradient></defs>
      <rect width="240" height="300" fill={"url(#" + gradient + ")"} />
      <path d="M0 0h65l175 215v40Z" fill="#ffffff" opacity=".035" />
      <ellipse cx="120" cy="266" rx="76" ry="9" fill="#000" opacity=".24" />
      <g fill={tone} stroke="#ffffff" strokeOpacity=".16" strokeWidth="1.5" strokeLinejoin="round">
        {kind === "top" && <><path d="M99 54 73 65 44 90 24 176 47 183 73 122 69 241 Q120 253 171 241 L167 122 193 183 216 176 196 90 167 65 141 54 120 77Z" />
          <path d="M99 54 87 80 108 108 120 77 132 108 153 80 141 54 M120 78v167" fill="none" /></>}
        {kind === "pants" && <><path d="M75 42h90l9 70-8 142h-37l-9-127-9 127H74L66 112Z" /><path d="M75 60h90M120 60v67M80 70l18 20M160 70l-18 20" fill="none" /></>}
        {kind === "shoe" && <><path d="M38 147q22-5 41-35l32 19 26 22 49 10q19 5 22 24l-4 13H35q-8-24 3-53Z" /><path d="M33 190h174M83 117l28 23 21-4M106 140l-12 15" fill="none" /></>}
        {kind === "bag" && <><path d="M74 127q-2-68 46-68t46 68" fill="none" stroke={tone} strokeWidth="12" /><path d="M53 120q67-13 134 0l13 112q-80 21-160 0Z" /><path d="M47 139q73 19 146 0" fill="none" /><rect x="110" y="143" width="20" height="13" rx="3" fill="#b8a279" /></>}
        {kind === "dress" && <><path d="M98 42q22 20 44 0l17 21-13 50 9 30 43 103q-78 25-156 0l43-103 9-30-13-50Z" /><path d="M94 113q26 10 52 0M120 123v130M94 145l-19 99M146 145l19 99" fill="none" /></>}
      </g>
    </svg>
    <span className="absolute bottom-3 rounded-full bg-black/40 px-3 py-1 text-[10px] text-zinc-300">Illustration preview</span>
  </div>;
}
export default function Marketplace() {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuth();
  const { data: matches } = useQuery<{ personalized: boolean; items: { sourceId: string; reasons: string[] }[] }>({
    queryKey: ["marketMatches", firebaseUser?.uid], enabled: !!firebaseUser,
    queryFn: async () => {
      const r = await authFetch("/api/discover?kind=product");
      if (!r.ok) throw Error("Matching unavailable");
      return r.json();
    },
  });
  const { language } = useTheme();
  const ar = language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const { toast } = useToast();
  const [style, setStyle] = useState("All");
  const [category, setCategory] = useState("All");
  const [audience, setAudience] = useState("All");
  const [sizeFilter, setSizeFilter] = useState("All");
  const [colorFilter, setColorFilter] = useState("All");
  const [stockOnly, setStockOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [sort, setSort] = useState("featured");
  const [dnaOnly, setDnaOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [size, setSize] = useState("");
  const [bagOpen, setBagOpen] = useState(false);
  const [dnaHelp, setDnaHelp] = useState(false);
  const [profile, setProfile] = useState<StyleProfile | null>(null);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [bag, setBag] = useState<BagItem[]>([]);

  useEffect(() => {
    const saved = readStorage<unknown>(SAVED_KEY, []);
    const stored = readStorage<unknown>(BAG_KEY, []);
    if (Array.isArray(saved)) setWishlist(saved.filter((id): id is number => Number.isInteger(id)));
    if (Array.isArray(stored)) setBag(stored.filter((x): x is BagItem =>
      x && Number.isInteger(x.id) && typeof x.size === "string" &&
      Number.isInteger(x.quantity) && x.quantity > 0 && x.quantity <= 99));
    let active = true;
    let generation = 0;
    const loadGuest = () => {
      const guest = readStorage<{ styleDNA?: StyleProfile } | null>("guest_styleDNA", null);
      setProfile(guest?.styleDNA?.primaryStyle ? guest.styleDNA : null);
    };
    const unsubscribe = onAuthStateChanged(auth, async user => {
      const current = ++generation;
      if (!user) { if (active) loadGuest(); return; }
      try {
        const response = await authFetch("/api/me/experience/quiz-result");
        const dna = response.ok ? (await response.json()).result as StyleProfile | undefined : undefined;
        if (active && generation === current) setProfile(dna?.primaryStyle ? dna : null);
      } catch { if (active && generation === current) setProfile(null); }
    });
    const sync = (event: StorageEvent) => {
      if (event.key === SAVED_KEY) {
        const v = readStorage<unknown>(SAVED_KEY, []);
        if (Array.isArray(v)) setWishlist(v.filter((id): id is number => Number.isInteger(id)));
      }
      if (event.key === BAG_KEY) {
        const v = readStorage<unknown>(BAG_KEY, []);
        if (Array.isArray(v)) setBag(v.filter((x): x is BagItem => x && Number.isInteger(x.id) &&
          typeof x.size === "string" && Number.isInteger(x.quantity) && x.quantity > 0 && x.quantity <= 99));
      }
    };
    window.addEventListener("storage", sync);
    return () => { active = false; unsubscribe(); window.removeEventListener("storage", sync); };
  }, []);

  const { data, isLoading, error, refetch } = useQuery<{ success: boolean; products: Product[] }>({
    queryKey: ["marketplaceProducts"],
    queryFn: async () => {
      const response = await fetch("/api/marketplace/products");
      if (!response.ok) throw new Error("Failed to fetch products");
      const payload = await response.json();
      if (!Array.isArray(payload.products)) throw new Error("Invalid catalog");
      return payload;
    },
  });
  const products = useMemo(() => (data?.products || []).filter(p =>
    typeof p.name === "string" && typeof p.brand === "string" && typeof p.style === "string" &&
    Number.isFinite(p.price) && p.price >= 0), [data]);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("product");
    const product = products.find(p => String(p.id) === id);
    if (product) { setSize(product.sizes?.length ? "" : "One size"); setSelected(product); }
  }, [products]);
  const styles = useMemo(() => ["All", ...Array.from(new Set(products.map(p => p.style)))], [products]);
  const sizes = useMemo(() => Array.from(new Set(products.flatMap(p => p.sizes?.length ? p.sizes : ["One size"]))), [products]);
  const colors = useMemo(() => Array.from(new Set(products.flatMap(p => p.colors || []))).sort(), [products]);
  const recommended = useMemo(() => matches?.personalized ? matches.items
    .filter(m => m.reasons.length > 0)
    .map(m => ({ product: products.find(p => String(p.id) === m.sourceId), reasons: m.reasons }))
    .filter((m): m is { product: Product; reasons: string[] } => !!m.product && m.product.stock !== 0)
    .slice(0, 4) : products.filter(p => p.featured && p.stock !== 0).slice(0, 4)
      .map(product => ({ product, reasons: ["featured"] })), [matches, products]);
  const ceiling = Math.max(100, Math.ceil(Math.max(0, ...products.map(p => p.price)) / 10) * 10);
  const priceLimit = maxPrice ?? ceiling;
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const result = products.filter(p =>
      (style === "All" || p.style === style) && (category === "All" || (p.category || productCategory(p.name)) === category) &&
      (audience === "All" || p.audience === audience || p.audience === "Unisex") && p.price <= priceLimit &&
      (sizeFilter === "All" || (p.sizes?.length ? p.sizes.includes(sizeFilter) : sizeFilter === "One size")) &&
      (colorFilter === "All" || p.colors?.includes(colorFilter)) && (!stockOnly || (p.stock !== undefined && p.stock > 0)) &&
      (!term || [p.name, p.brand, p.style, p.category, p.description, ...(p.colors || []), ...(p.sizes || [])]
        .some(v => v?.toLowerCase().includes(term))) &&
      (!savedOnly || wishlist.includes(p.id)) && (!dnaOnly || (matches?.personalized
        ? !!matches.items.find(m => m.sourceId === String(p.id) && m.reasons.includes("style"))
        : matchesDNA(p.style, profile))));
    if (sort === "price-low") result.sort((a, b) => a.price - b.price);
    if (sort === "price-high") result.sort((a, b) => b.price - a.price);
    if (sort === "name") result.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "featured") {
      const order = new Map((matches?.personalized ? matches.items : []).map((m, i) => [m.sourceId, i]));
      result.sort((a, b) => (order.get(String(a.id)) ?? 10000) - (order.get(String(b.id)) ?? 10000) || Number(!!b.featured) - Number(!!a.featured));
    }
    return result;
  }, [products, style, category, audience, sizeFilter, colorFilter, stockOnly, priceLimit, search, savedOnly, wishlist, dnaOnly, profile, sort, matches]);

  const bagRows = bag.map(item => ({ ...item, product: products.find(p => p.id === item.id) }));
  const total = bagRows.reduce((sum, row) => sum + (row.product?.price || 0) * row.quantity, 0);
  const count = bag.reduce((sum, item) => sum + item.quantity, 0);
  function updateBag(next: BagItem[]) { setBag(next); writeStorage(BAG_KEY, next); }
  function favorite(product: Product) {
    const exists = wishlist.includes(product.id);
    const next = exists ? wishlist.filter(id => id !== product.id) : [...wishlist, product.id];
    setWishlist(next); writeStorage(SAVED_KEY, next);
    toast({ title: exists ? tr("Removed from saved", "أزيل من المحفوظات") : tr("Saved to wishlist", "أضيف للمحفوظات") });
  }
  function openProduct(product: Product) { setSize(product.sizes?.length ? "" : "One size"); setSelected(product); }
  function addToBag(product: Product) {
    if (!size) return;
    const existing = bag.find(item => item.id === product.id && item.size === size);
    updateBag(existing ? bag.map(item => item === existing ? { ...item, quantity: Math.min(99, item.quantity + 1) } : item)
      : [...bag, { id: product.id, size, quantity: 1 }]);
    setSelected(null);
    toast({ title: tr("Added to bag", "أضيف إلى السلة"), description: product.name });
  }
  function changeQuantity(row: BagItem, delta: number) {
    updateBag(bag.map(item => item.id === row.id && item.size === row.size
      ? { ...item, quantity: Math.min(99, item.quantity + delta) } : item).filter(item => item.quantity > 0));
  }
  function resetFilters() { setStyle("All"); setCategory("All"); setAudience("All"); setSizeFilter("All"); setColorFilter("All"); setStockOnly(false); setSearch(""); setMaxPrice(null); setDnaOnly(false); setSavedOnly(false); setSort("featured"); }
  function toggleDNA() {
    if (!profile && !matches?.personalized && !dnaOnly) { setDnaHelp(true); return; }
    setDnaOnly(!dnaOnly); setStyle("All");
  }
  return (
    <div dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-[#09090a] pb-20 pt-20 text-white selection:bg-purple-600/40">
      <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-[#171020] via-[#0c0b10] to-[#09090a]">
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-purple-600/10 blur-[100px]" />
        <div className="container relative mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 py-12 md:flex-row md:items-center md:py-16">
          <div className="max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-md border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-purple-300">
              <Sparkles className="h-3.5 w-3.5" /> {tr("Tailored for you", "مختارات لك")}
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">{tr("Fashion Marketplace", "سوق الأزياء")}</h1>
            <p className="text-lg text-zinc-400 md:text-xl">{tr("Discover curated pieces and find your next signature look.", "اكتشف قطعاً مختارة لتنسيق إطلالتك القادمة.")}</p>
          </div>
          <div className="w-full max-w-sm space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-purple-300"><Sparkles className="h-4 w-4" /> {tr("Style Match", "مطابقة الأسلوب")}</h2>
            <p className="text-xs leading-relaxed text-zinc-400">{profile
              ? tr("Filter the collection using your saved Style DNA.", "صفّ المجموعة باستخدام بصمة أسلوبك المحفوظة.")
              : tr("Create your Style DNA to personalize this collection.", "أنشئ بصمة أسلوبك لتخصيص هذه المجموعة.")}</p>
            <Button className="w-full bg-purple-600 text-white hover:bg-purple-500" onClick={toggleDNA} aria-pressed={dnaOnly}>
              {dnaOnly ? <Check className="mr-2 h-4 w-4" /> : null}
              {dnaOnly ? tr("DNA filter on", "فلتر البصمة مفعّل") : tr("Filter by DNA", "تصفية بالبصمة")}
            </Button>
          </div>
        </div>
      </section>
      <main className="container mx-auto max-w-7xl space-y-6 px-4 pt-8">
        {!!recommended.length && <section className="space-y-3 rounded-2xl border border-purple-500/25 bg-purple-500/5 p-4">
          <h2 className="font-bold text-purple-300">{tr("Recommended for you", "مختارات موصى بها لك")}</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{recommended.map(({ product, reasons }) =>
            <button key={product.id} onClick={() => openProduct(product)} className="overflow-hidden rounded-xl border border-white/10 bg-[#151516] text-start">
              <div className="aspect-[4/3] overflow-hidden"><ProductImage product={product} /></div>
              <div className="space-y-1 p-3"><p className="text-sm font-semibold">{product.name}</p><p className="text-sm">{money(product.price)}</p>
                <p className="text-xs text-purple-300">{reasons.map(r => ({
                  style: tr("Your style", "أسلوبك"), color: tr("Favorite color", "لون مفضل"),
                  category: tr("Favorite category", "فئة مفضلة"), brand: tr("Favorite brand", "علامة مفضلة"), budget: tr("Within budget", "ضمن الميزانية"),
                  featured: tr("Featured collection", "مجموعة مختارة"),
                } as Record<string, string>)[r] || r).join(" · ")}</p></div>
            </button>)}</div>
        </section>}
        <div className="flex flex-wrap items-center gap-4">
          <select aria-label={tr("Product category", "فئة المنتج")} value={category} onChange={e => setCategory(e.target.value)} className="rounded-lg border border-white/15 bg-[#18181b] px-3 py-2 text-white">
            <option value="All">{tr("All categories", "كل الفئات")}</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select aria-label={tr("Audience", "الفئة المستهدفة")} value={audience} onChange={e => setAudience(e.target.value)} className="rounded-lg border border-white/15 bg-[#18181b] px-3 py-2 text-white">
            <option value="All">{tr("All audiences", "كل المستخدمين")}</option>{AUDIENCES.map(a => <option key={a}>{a}</option>)}
          </select>
          <Link href="/seller" className="text-purple-300">{tr("Seller Studio", "لوحة البائع")}</Link>
          <Link href="/orders" className="text-purple-300">{tr("My orders", "طلباتي")}</Link>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-b border-white/10 pb-6">
          <div className="relative min-w-[180px] flex-1 md:max-w-sm">
            <Search className="pointer-events-none absolute start-3 top-3.5 h-4 w-4 text-zinc-500" />
            <Input value={search} onChange={e => setSearch(e.target.value)} aria-label={tr("Search products", "بحث المنتجات")}
              placeholder={tr("Search products or brands...", "ابحث عن منتج أو علامة...")}
              className="h-12 rounded-xl border-white/10 bg-white/5 ps-10 text-white placeholder:text-zinc-500" />
          </div>
          <div className="flex h-12 min-w-[180px] flex-1 items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 md:max-w-xs">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-purple-400" />
            <div className="flex-1 space-y-1">
              <div className="flex justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                <span>{tr("Max price", "أقصى سعر")}</span><span className="text-purple-300">{money(priceLimit)}</span>
              </div>
              <Slider value={[priceLimit]} min={0} max={ceiling} step={1} onValueChange={v => setMaxPrice(v[0])}
                aria-label={tr("Maximum price", "أقصى سعر")}
                className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:border-0 [&_[role=slider]]:bg-purple-400 [&>span_span]:bg-purple-500" />
            </div>
          </div>
          <Button variant="outline" onClick={() => setSavedOnly(!savedOnly)} aria-pressed={savedOnly}
            className={savedOnly ? "border-purple-500 bg-purple-950 text-purple-200" : "border-white/10 bg-white/5 text-white hover:bg-white/10"}>
            <Heart className="mr-2 h-4 w-4" /> {tr("Saved", "المحفوظات")}
          </Button>
          <Button onClick={() => setBagOpen(true)} className="bg-purple-600 text-white hover:bg-purple-500">
            <ShoppingBag className="mr-2 h-4 w-4" /> {tr("Bag", "السلة")} ({count})
          </Button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2" aria-label={tr("Style filters", "أنماط الأزياء")}>
          {styles.map(s => <button key={s} type="button" aria-pressed={style === s} onClick={() => setStyle(s)}
            className={"shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-purple-400 " +
              (style === s ? "border-purple-500 bg-purple-600 text-white" : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10")}>
            {s === "All" ? tr("All", "الكل") : s}
          </button>)}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <select aria-label={tr("Size", "المقاس")} value={sizeFilter} onChange={e => setSizeFilter(e.target.value)} className="rounded-lg border border-white/15 bg-[#18181b] px-3 py-2">
            <option value="All">{tr("All sizes", "كل المقاسات")}</option>{sizes.map(s => <option key={s}>{s}</option>)}
          </select>
          <select aria-label={tr("Color", "اللون")} value={colorFilter} onChange={e => setColorFilter(e.target.value)} className="rounded-lg border border-white/15 bg-[#18181b] px-3 py-2">
            <option value="All">{tr("All colors", "كل الألوان")}</option>{colors.map(c => <option key={c}>{c}</option>)}
          </select>
          <label className="flex items-center gap-2"><input type="checkbox" checked={stockOnly} onChange={e => setStockOnly(e.target.checked)} />{tr("Confirmed stock only", "المخزون المؤكد فقط")}</label>
          <button className="text-purple-300 underline" onClick={resetFilters}>{tr("Reset filters", "مسح الفلاتر")}</button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-400" aria-live="polite">{tr("Showing", "عرض")} {filtered.length} / {products.length} {tr("products", "منتج")}</p>
          <label className="flex items-center gap-2 text-sm text-zinc-400"><ArrowUpDown className="h-4 w-4" />
            <span className="sr-only">{tr("Sort products", "ترتيب المنتجات")}</span>
            <select value={sort} onChange={e => setSort(e.target.value)} className="rounded-lg border border-white/10 bg-[#18181b] px-3 py-2 text-white">
              <option value="featured">{tr("Recommended", "مقترح")}</option>
              <option value="price-low">{tr("Price: low to high", "السعر تصاعدياً")}</option>
              <option value="price-high">{tr("Price: high to low", "السعر تنازلياً")}</option>
              <option value="name">{tr("Name", "الاسم")}</option>
            </select>
          </label>
        </div>
        {isLoading ? <div className="grid grid-cols-2 gap-5 lg:grid-cols-4" aria-label="Loading products">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[4/6] animate-pulse rounded-2xl bg-white/5" />)}
        </div> : error ? <div className="rounded-2xl border border-red-500/20 p-8 text-center">
          <p className="mb-4 text-red-300">{tr("Could not load the catalog.", "تعذر تحميل الكتالوج.")}</p>
          <Button onClick={() => refetch()}><RefreshCw className="mr-2 h-4 w-4" /> {tr("Retry", "إعادة المحاولة")}</Button>
        </div> : filtered.length === 0 ? <div className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-10 text-center">
          <Search className="mx-auto h-8 w-8 text-purple-400" />
          <h2 className="text-xl font-bold">{tr("No matching products", "لا توجد منتجات مطابقة")}</h2>
          <Button onClick={resetFilters}>{tr("Clear filters", "مسح الفلاتر")}</Button>
        </div> : <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {filtered.map(product => <article key={product.id} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151516] transition-colors hover:border-purple-500/40">
            <div className="relative aspect-[4/5] overflow-hidden bg-zinc-800">
              <button type="button" onClick={() => openProduct(product)} className="block h-full w-full text-left" aria-label={tr("View ", "عرض ") + product.name}>
                <ProductImage product={product} className="transition-transform duration-500 group-hover:scale-105" />
              </button>
              {product.featured && <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-500 to-indigo-500" />}
              {!!product.originalPrice && product.originalPrice > product.price && <span className="absolute start-2 top-2 rounded-md bg-red-600/90 px-2 py-1 text-[10px] font-bold">
                -{Math.round((1 - product.price / product.originalPrice) * 100)}%
              </span>}
              <button type="button" aria-label={tr("Toggle saved ", "حفظ أو إزالة ") + product.name} aria-pressed={wishlist.includes(product.id)}
                onClick={() => favorite(product)} className="absolute end-2 top-2 rounded-full border border-white/10 bg-black/75 p-2 text-white hover:bg-purple-700">
                <Heart className={"h-4 w-4 " + (wishlist.includes(product.id) ? "fill-pink-400 text-pink-400" : "")} />
              </button>
              {(product.rating !== undefined || product.isPro) && <div className="absolute end-2 top-12 flex flex-col items-end gap-1">
                {product.rating !== undefined && <span className="flex items-center gap-1 rounded-md bg-black/80 px-2 py-1 text-xs font-semibold"><Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />{product.rating.toFixed(1)}</span>}
                {product.isPro && <span className="rounded bg-purple-600 px-2 text-[10px] font-bold">PRO</span>}
              </div>}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3 sm:p-5">
              <div className="flex flex-wrap justify-between gap-1 text-[10px] font-bold uppercase tracking-wider">
                <span className="text-purple-400">{product.style}</span><span className="text-zinc-500">{product.brand}</span>
              </div>
              <h2 className="font-bold leading-snug text-white">{product.name}</h2>
              {!product.sellerId && <p className="text-xs text-amber-300">{tr("Editorial preview", "منتج استعراضي")}</p>}
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="text-lg font-extrabold">{money(product.price)}</span>
                {!!product.originalPrice && product.originalPrice > product.price && <span className="text-xs text-zinc-500 line-through">{money(product.originalPrice)}</span>}
              </div>
              <Button onClick={() => openProduct(product)} className="mt-auto h-10 w-full gap-2 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-white hover:border-purple-500 hover:bg-purple-600 sm:text-sm">
                <ShoppingBag className="h-4 w-4" /> {product.sellerId ? tr("Add to Cart", "أضف للسلة") : tr("View preview", "عرض التفاصيل")}
              </Button>
            </div>
          </article>)}
        </div>}
      </main>
      <Dialog open={!!selected} onOpenChange={open => { if (!open) setSelected(null); }}>
        {selected && <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl border-white/10 bg-[#111114] p-4 text-white sm:p-6">
          <DialogHeader><DialogTitle>{selected.name}</DialogTitle><DialogDescription className="text-zinc-400">{selected.brand} · {selected.style}</DialogDescription></DialogHeader>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="aspect-[4/5] overflow-hidden rounded-xl"><ProductImage product={selected} /></div>
            <div className="space-y-4">
              <p className="text-2xl font-bold">{money(selected.price)}</p>
              {selected.sellerId && <Link href={"/store/" + selected.sellerId} onClick={() => setSelected(null)} className="text-purple-300">{tr("Visit seller store", "زيارة متجر البائع")}</Link>}
              {matches?.personalized && !!matches.items.find(m => m.sourceId === String(selected.id))?.reasons.length &&
                <p className="text-xs text-purple-300">{tr("Matches your saved preferences", "يتوافق مع تفضيلاتك المحفوظة")}</p>}
              {selected.description && <p className="text-sm leading-relaxed text-zinc-400">{selected.description}</p>}
              {!!selected.colors?.length && <p className="text-sm text-zinc-300">{tr("Colors", "الألوان")} · {selected.colors.join(", ")}</p>}
              {selected.fit && <p className="text-sm text-zinc-300">{tr("Fit", "القصة")} · {selected.fit}</p>}
              {selected.material && <p className="text-sm text-zinc-300">{tr("Material", "الخامة")} · {selected.material}</p>}
              {!!selected.occasions?.length && <p className="text-sm text-zinc-300">{tr("Occasions", "المناسبات")} · {selected.occasions.join(", ")}</p>}
              {selected.shippingInfo && <p className="text-sm text-zinc-300">{tr("Shipping", "الشحن")} · {selected.shippingInfo}</p>}
              {selected.returnPolicy && <p className="text-sm text-zinc-300">{tr("Returns", "الإرجاع")} · {selected.returnPolicy}</p>}
              {!!selected.sizes?.length && <div className="space-y-2">
                <p className="text-sm font-semibold">{tr("Select size", "اختر المقاس")}</p>
                <div className="flex flex-wrap gap-2">{selected.sizes.map(s => <button key={s} type="button" aria-pressed={size === s}
                  disabled={!!selected.variantStock && !selected.variantStock[s]} onClick={() => setSize(s)} className={"rounded-lg border px-3 py-2 text-sm disabled:opacity-30 " + (size === s ? "border-purple-400 bg-purple-600" : "border-white/15 bg-white/5")}>{s}</button>)}</div>
              </div>}
              {selected.stock !== undefined && <p className="text-sm text-zinc-400">{selected.stock > 0 ? tr("In stock", "متوفر") + " · " + selected.stock : tr("Out of stock", "نفد المخزون")}</p>}
              {!selected.sellerId && <p className="text-sm text-amber-300">{tr("This preview is not available for purchase.", "هذا المنتج الاستعراضي غير متاح للشراء.")}</p>}
              <Button disabled={!size || selected.stock === 0 || !selected.sellerId} onClick={() => addToBag(selected)} className="w-full bg-purple-600 text-white hover:bg-purple-500">
                <ShoppingBag className="mr-2 h-4 w-4" /> {tr("Add to bag", "أضف للسلة")}
              </Button>
              <Button variant="outline" onClick={() => favorite(selected)} className="w-full border-white/10 bg-white/5 text-white hover:bg-white/10">
                <Heart className={"mr-2 h-4 w-4 " + (wishlist.includes(selected.id) ? "fill-pink-400 text-pink-400" : "")} />
                {tr("Save / remove", "حفظ أو إزالة")}
              </Button>
            </div>
          </div>
        </DialogContent>}
      </Dialog>
      <Dialog open={bagOpen} onOpenChange={setBagOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#111114] text-white">
          <DialogHeader><DialogTitle>{tr("Shopping bag", "سلة التسوق")}</DialogTitle>
            <DialogDescription className="text-zinc-400">{tr("Saved on this device. Prices are from the current catalog.", "محفوظة على هذا الجهاز. الأسعار من الكتالوج الحالي.")}</DialogDescription>
          </DialogHeader>
          {!bag.length ? <p className="py-6 text-center text-zinc-400">{tr("Your bag is empty.", "سلتك فارغة.")}</p> :
            <div className="space-y-3">{bagRows.map(row => <div key={row.id + ":" + row.size} className="flex items-center gap-3 border-b border-white/10 pb-3">
              {row.product && <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg"><ProductImage product={row.product} /></div>}
              <div className="min-w-0 flex-1"><p className="font-semibold">{row.product?.name || tr("Unavailable item", "منتج غير متاح")}</p>
                <p className="text-xs text-zinc-400">{row.size} {row.product ? "· " + money(row.product.price) : ""}</p>
              </div>
              <button aria-label="Decrease quantity" onClick={() => changeQuantity(row, -1)} className="rounded border border-white/10 p-1"><Minus className="h-3 w-3" /></button>
              <span className="text-sm">{row.quantity}</span>
              <button aria-label="Increase quantity" onClick={() => changeQuantity(row, 1)} className="rounded border border-white/10 p-1"><Plus className="h-3 w-3" /></button>
              <button aria-label="Remove item" onClick={() => updateBag(bag.filter(x => x.id !== row.id || x.size !== row.size))} className="text-zinc-400 hover:text-red-400"><Trash2 className="h-4 w-4" /></button>
            </div>)}</div>}
          <div className="flex justify-between font-bold"><span>{tr("Subtotal", "المجموع")}</span><span>{money(total)}</span></div>
          {bag.length > 0 && (auth.currentUser ? <CheckoutPanel items={bag} rows={bagRows} ar={ar} />
            : <Link href={"/signin?next=" + encodeURIComponent("/marketplace")} className="text-purple-400">{tr("Sign in to order", "سجل الدخول للطلب")}</Link>)}
          <Button onClick={() => setBagOpen(false)} className="bg-purple-600 text-white hover:bg-purple-500">{tr("Continue browsing", "متابعة التصفح")}</Button>
        </DialogContent>
      </Dialog>
      <Dialog open={dnaHelp} onOpenChange={setDnaHelp}>
        <DialogContent className="border-white/10 bg-[#111114] text-white">
          <DialogHeader><DialogTitle>{tr("Create your Style DNA", "أنشئ بصمة أسلوبك")}</DialogTitle>
            <DialogDescription className="text-zinc-400">{tr("Complete the style quiz to enable personalized filtering.", "أكمل اختبار الأسلوب لتفعيل التصفية الشخصية.")}</DialogDescription>
          </DialogHeader>
          <Button onClick={() => { window.location.href = "/quiz"; }} className="bg-purple-600 text-white hover:bg-purple-500">{tr("Take the quiz", "ابدأ الاختبار")}</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}



