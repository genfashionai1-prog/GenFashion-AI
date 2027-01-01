import { useState } from "react";
import { Link } from "wouter";
import { ArrowUpRight, Bookmark, LabPageHead, LabShell, useLabCopy } from "@/components/lab/LabShell";
import { resolveLabLang, type LabLang } from "@/lib/lab-i18n";
import { labStore, type LabPalette } from "@/lib/lab-store";

type Look = {
  id: string;
  style: number;
  image: string;
  palette: LabPalette[];
  text: Record<LabLang, { title: string; tip: string }>;
};

const looks: Look[] = [
  {
    id: "quiet-tailoring", style: 1, image: "https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=900&q=80",
    palette: [
      { name: "Camel", hex: "#C99A6B" }, { name: "Chalk", hex: "#F2EFE9" }, { name: "Espresso", hex: "#3B2A21" }, { name: "Ink", hex: "#15151A" },
    ],
    text: {
      en: { title: "Quiet Tailoring", tip: "One long coat, one soft knit. Keep the palette between camel and ink." },
      fr: { title: "Tailoring sobre", tip: "Un manteau long, une maille douce. Gardez la palette entre camel et encre." },
      ar: { title: "قصّة هادئة", tip: "معطف طويل وقطعة صوف ناعمة. أبقِ اللوحة بين الكاميل والحبري." },
    },
  },
  {
    id: "city-utility", style: 2, image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80",
    palette: [
      { name: "Slate", hex: "#6B7280" }, { name: "Bone", hex: "#EDE9DF" }, { name: "Cobalt", hex: "#3D50E0" }, { name: "Black", hex: "#0E0E12" },
    ],
    text: {
      en: { title: "City Utility", tip: "Loose hoodie, straight trousers, one technical detail. Add one bright accent only." },
      fr: { title: "Utile urbain", tip: "Sweat ample, pantalon droit, un détail technique. Un seul accent vif." },
      ar: { title: "عملي حضري", tip: "هودي واسع وبنطال مستقيم وتفصيل تقني واحد. لمسة زاهية واحدة فقط." },
    },
  },
  {
    id: "after-dark", style: 3, image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
    palette: [
      { name: "Ink", hex: "#12121A" }, { name: "Wine", hex: "#6E1F35" }, { name: "Silver", hex: "#C9CDD6" }, { name: "Ivory", hex: "#F7F3EA" },
    ],
    text: {
      en: { title: "After Dark", tip: "Dark base, sharp shoulder, metallic accent. Let the silhouette do the talking." },
      fr: { title: "Après la nuit", tip: "Base sombre, épaules nettes, accent métallique. Laissez la silhouette parler." },
      ar: { title: "بعد الغروب", tip: "قاعدة داكنة وكتفان محددان ولمسة معدنية. اجعل القصّة هي المتحدثة." },
    },
  },
  {
    id: "soft-monochrome", style: 0, image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&q=80",
    palette: [
      { name: "Chalk", hex: "#F4F4F2" }, { name: "Stone", hex: "#B9B4AB" }, { name: "Graphite", hex: "#4B4A48" }, { name: "Ink", hex: "#15151A" },
    ],
    text: {
      en: { title: "Soft Monochrome", tip: "Three neutral tones, different textures. Mix matte and smooth fabrics." },
      fr: { title: "Monochrome doux", tip: "Trois tons neutres, des matières différentes. Mêlez mat et lisse." },
      ar: { title: "أحادي هادئ", tip: "ثلاث درجات محايدة بخامات مختلفة. امزج المطفي والناعم." },
    },
  },
  {
    id: "heritage-layers", style: 1, image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
    palette: [
      { name: "Olive", hex: "#6F7752" }, { name: "Sand", hex: "#D8C7A8" }, { name: "Navy", hex: "#1E2A52" }, { name: "Rust", hex: "#A9552F" },
    ],
    text: {
      en: { title: "Heritage Layers", tip: "Workwear jacket over a knit. Repeat one warm tone in shoes and bag." },
      fr: { title: "Couches héritage", tip: "Veste workwear sur une maille. Répétez un ton chaud aux chaussures et au sac." },
      ar: { title: "طبقات كلاسيكية", tip: "سترة عملية فوق قطعة صوف. كرّر درجة دافئة واحدة في الحذاء والحقيبة." },
    },
  },
  {
    id: "concrete-lines", style: 2, image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    palette: [
      { name: "White", hex: "#FFFFFF" }, { name: "Cement", hex: "#9CA3AF" }, { name: "Denim", hex: "#33415C" }, { name: "Ochre", hex: "#C28B2C" },
    ],
    text: {
      en: { title: "Concrete Lines", tip: "Boxy tee, wide denim, one ochre accessory. Iron the tee for a clean line." },
      fr: { title: "Lignes urbaines", tip: "T-shirt boxy, jean large, un accessoire ocre. Repassez le tee pour une ligne nette." },
      ar: { title: "خطوط إسمنتية", tip: "تيشيرت مستقيم وجينز واسع وإكسسوار بلون المغرة. اكْوِ التيشيرت لخط نظيف." },
    },
  },
];

export default function LabDiscover() {
  const { t, language } = useLabCopy();
  const lang = resolveLabLang(language);
  const [filter, setFilter] = useState<number | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const visible = filter === null ? looks : looks.filter((look) => look.style === filter);

  function save(look: Look) {
    const copy = look.text[lang] || look.text.en;
    labStore.addLook({ title: copy.title, concept: copy.tip, palette: look.palette, pieces: [], tips: [copy.tip] });
    setSavedIds((prev) => (prev.includes(look.id) ? prev : [...prev, look.id]));
  }

  return (
    <LabShell active="discover">
      <LabPageHead kicker={t.discover.kicker} title={t.discover.title} lead={t.discover.lead} />

      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" className="lab-chip" data-active={filter === null} aria-pressed={filter === null} onClick={() => setFilter(null)}>
          {t.discover.all}
        </button>
        {t.discover.styles.map((style, index) => (
          <button key={style} type="button" className="lab-chip" data-active={filter === index} aria-pressed={filter === index} onClick={() => setFilter(index)}>
            {style}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((look) => {
          const copy = look.text[lang] || look.text.en;
          const saved = savedIds.includes(look.id);
          return (
            <article key={look.id} className="lab-panel flex flex-col overflow-hidden">
              <div className="relative aspect-[4/5] overflow-hidden bg-[var(--lab-panel-2)]">
                <img
                  src={look.image}
                  alt={copy.title}
                  loading="lazy"
                  onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
                  className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                />
                <span className="lab-mono absolute start-3 top-3 rounded-full border lab-hairline bg-black/60 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-white">
                  {t.discover.styles[look.style]}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="text-lg font-bold tracking-tight">{copy.title}</h2>
                <p className="lab-muted mt-2 text-sm leading-6">
                  <span className="lab-mono me-1.5 text-[10px] uppercase tracking-[0.16em] lab-accent">{t.discover.tipLabel}</span>
                  {copy.tip}
                </p>
                <div className="mt-4 flex overflow-hidden rounded-lg border lab-hairline">
                  {look.palette.map((color) => (
                    <span key={color.hex} className="h-7 flex-1" style={{ background: color.hex }} title={`${color.name} ${color.hex}`} />
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t lab-hairline pt-4">
                  <Link href="/generate" className="lab-btn lab-btn-ghost !px-3 !py-1.5 text-xs">
                    {t.discover.openGenerate}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link href="/marketplace" className="lab-btn lab-btn-ghost !px-3 !py-1.5 text-xs">
                    {t.discover.openMarketplace}
                  </Link>
                  <button
                    type="button"
                    onClick={() => save(look)}
                    disabled={saved}
                    className={"lab-btn ms-auto !px-3 !py-1.5 text-xs " + (saved ? "lab-btn-ghost" : "lab-btn-primary")}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {saved ? t.discover.saved : t.discover.saveLook}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </LabShell>
  );
}
