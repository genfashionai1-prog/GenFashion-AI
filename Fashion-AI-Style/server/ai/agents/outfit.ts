import { generateStructuredText } from "../providers/text-provider";
import type { AgentMemory } from "../memory/agent-memory";
import type { CatalogMatch } from "../tools/catalog-search";
import type { StyleSignals } from "./style-intelligence";

export type Outfit = { title: string; top: string; bottom: string; shoes: string; accessories: string; reason: string;

  alternatives?: string[] };

const SYSTEM = `You are the Outfit Generator Agent of GenFashion AI.
Build complete, wearable outfits. Use the user's Style DNA, body type, sizes, budget and the stated occasion and weather.
Prefer pieces from the supplied catalog when they fit. Never invent a price or stock level.
If the user dislikes an outfit, propose a clear alternative direction.
Return JSON: {"outfits":[{"title":"","top":"","bottom":"","shoes":"","accessories":"","reason":"","alternatives":[""]}],
"stylingNotes":"one short tip"}. Give exactly 2 outfits.`;

export async function generateOutfits(memory: AgentMemory, request: string, signals: StyleSignals,
  products: CatalogMatch[], weather?: { summary: string; temperature: number | null } | null) {
  const fallback = (): Outfit[] => [{
    title: `${signals.occasion || "Everyday"} look`,
    top: memory.closet.find(i => i.category === "Tops")?.name || "Plain cotton shirt",
    bottom: memory.closet.find(i => i.category === "Bottoms")?.name || "Tailored trousers",
    shoes: memory.closet.find(i => i.category === "Footwear")?.name || "Clean leather shoes",
    accessories: memory.closet.find(i => i.category === "Accessories")?.name || "Minimal watch",
    reason: "A simple, balanced look that follows your colors and fit.",
  }];
  try {
    const generated = await generateStructuredText(SYSTEM, {
      request, style: memory.styleDna || signals, weather: weather || null,
      memory: { bodyType: memory.bodyType, sizes: memory.sizes, budget: memory.budget, currency: memory.currency,
        liked: memory.likedOutfits.slice(-3), disliked: memory.dislikedOutfits.slice(-3) },
      closet: memory.closet.slice(0, 20).map(i => ({ name: i.name, category: i.category, colors: i.colors, style: i.style })),
      catalog: products.slice(0, 6).map(p => ({ name: p.name, category: p.category, price: p.price, currency: p.currency, style: p.style })),
    }, 900);
    const outfits = Array.isArray(generated?.outfits) ? generated!.outfits : [];
    const clean = outfits.filter((o: any) => o && typeof o === "object").slice(0, 2).map((o: any) => ({
      title: String(o.title || "Look").slice(0, 80),
      top: String(o.top || "").slice(0, 160), bottom: String(o.bottom || "").slice(0, 160),
      shoes: String(o.shoes || "").slice(0, 160), accessories: String(o.accessories || "").slice(0, 160),
      reason: String(o.reason || "").slice(0, 400),
      alternatives: Array.isArray(o.alternatives) ? o.alternatives.filter((a: unknown) => typeof a === "string").slice(0, 3) : [],
    })).filter(o => o.top && o.bottom);
    return { outfits: clean.length ? clean : fallback(),
      stylingNotes: typeof generated?.stylingNotes === "string" ? generated.stylingNotes.slice(0, 300) : "" };
  } catch {
    return { outfits: fallback(), stylingNotes: "" };
  }
}
