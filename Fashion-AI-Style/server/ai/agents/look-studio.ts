import { generateStructuredText } from "../providers/text-provider";
import type { AgentMemory, ClosetItem, LookPiece, SavedLook } from "../memory/agent-memory";

const SYSTEM = `You are the Look Studio Agent of GenFashion AI.
The user picked pieces from their digital closet. Build one complete, wearable look and style it.
Use only the supplied pieces. Do not invent pieces, brands, prices or sizes.
Write the title, balance and notes in the language of the request (Arabic or English).
Return JSON: {"title":"short look name, max 5 words","occasion":"one occasion",
"balance":"one sentence about color and proportion balance",
"stylingNotes":["three short practical styling tips"],
"missing":["categories that would make this look stronger, max 2"],
"roles":[{"id":"piece id from input","role":"one short role, e.g. base layer"}]}`;

const ORDER = ["Dresses", "Tops", "Bottoms", "Outerwear", "Footwear", "Bags", "Accessories", "Sportswear", "Other"];

/** Stable short product code, for example PD-168. The same item always gets the same code. */
export function pieceCode(item: { id: string }) {
  const seed = `${item.id}`;
  let hash = 7;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 9973;
  return `PD-${100 + (hash % 900)}`;
}

function toPiece(item: ClosetItem, role: string): LookPiece {
  return { id: item.id, code: pieceCode(item), name: item.name, category: item.category,
    colors: item.colors.slice(0, 3), image: item.image || null, role };
}

function autoPick(closet: ClosetItem[], limit: number) {
  const picked: ClosetItem[] = [];
  const seen = new Set<string>();
  for (const category of ["Dresses", "Tops", "Bottoms", "Outerwear", "Footwear", "Bags", "Accessories"]) {
    const item = closet.find(i => i.category === category && !seen.has(i.id));
    if (item && picked.length < limit) { seen.add(item.id); picked.push(item); }
  }
  for (const item of [...closet].sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category))) {
    if (picked.length >= limit) break;
    if (!seen.has(item.id)) { seen.add(item.id); picked.push(item); }
  }
  return picked;
}

export async function composeLook(memory: AgentMemory, input: {
  itemIds?: string[]; request?: string; city?: string;
}): Promise<SavedLook> {
  const requested = (input.itemIds || []).map(id => memory.closet.find(i => i.id === id))
    .filter((i): i is ClosetItem => Boolean(i));
  const chosen = (requested.length ? requested : autoPick(memory.closet, 5)).slice(0, 6);
  const title = input.request?.trim() ? input.request.trim().slice(0, 40) : "Studio look";
  const base: SavedLook = {
    id: `look_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title,
    occasion: input.request?.trim() ? input.request.trim().slice(0, 40) : "Everyday",
    pieces: chosen.map((item, index) => toPiece(item, index === 0 ? "focus piece" : "supporting piece")),
    stylingNotes: [],
    balance: "",
    missing: [],
    createdAt: Date.now(),
  };
  if (!chosen.length) {
    return { ...base, title: "Empty closet", balance: "Upload a few pieces to your closet first.",
      stylingNotes: ["Add one top, one bottom and one pair of shoes."], missing: ["Tops", "Bottoms", "Footwear"] };
  }

  const fallback = (): SavedLook => {
    const by = (category: string) => chosen.find(i => i.category === category);
    const notes = [
      by("Outerwear") ? "Keep the outer layer open so the line stays long." : "Tuck the top in to show the waist.",
      chosen[0]?.colors.length ? `Repeat ${chosen[0].colors[0]} once more, in shoes or a bag.` : "Keep to two colors at most.",
      by("Footwear") ? "Match the shoe tone to the bottom for a longer leg line." : "Add one simple shoe in a neutral tone.",
    ];
    const missing = ["Bottoms", "Footwear", "Tops"].filter(c => !chosen.some(i => i.category === c)).slice(0, 2);
    return { ...base, balance: "Two color groups with one clear focus piece.", stylingNotes: notes, missing };
  };

  try {
    const generated = await generateStructuredText(SYSTEM, {
      request: input.request || "Build a look from these pieces",
      language: /[\u0600-\u06ff]/.test(input.request || "") ? "Arabic" : "English",
      city: input.city || null,
      style: memory.styleDna || null,
      bodyType: memory.bodyType, sizes: memory.sizes, colors: memory.favoriteColors,
      pieces: chosen.map(item => ({ id: item.id, name: item.name, category: item.category,
        colors: item.colors, style: item.style, material: item.material ?? null })),
    }, 700);
    if (!generated) return fallback();
    const roles = new Map<string, string>();
    if (Array.isArray(generated.roles)) {
      for (const entry of generated.roles as unknown[]) {
        if (entry && typeof entry === "object") {
          const raw = entry as Record<string, unknown>;
          if (typeof raw.id === "string" && typeof raw.role === "string") roles.set(raw.id, raw.role.slice(0, 40));
        }
      }
    }
    const strings = (value: unknown, max: number) => Array.isArray(value)
      ? value.filter((v): v is string => typeof v === "string" && v.trim().length > 0)
        .slice(0, max).map(v => v.trim().slice(0, 160)) : [];
    const stylingNotes = strings(generated.stylingNotes, 4);
    return {
      ...base,
      title: typeof generated.title === "string" && generated.title.trim() ? generated.title.trim().slice(0, 60) : base.title,
      occasion: typeof generated.occasion === "string" && generated.occasion.trim()
        ? generated.occasion.trim().slice(0, 60) : base.occasion,
      balance: typeof generated.balance === "string" ? generated.balance.trim().slice(0, 240) : "",
      stylingNotes: stylingNotes.length ? stylingNotes : fallback().stylingNotes,
      missing: strings(generated.missing, 2),
      pieces: chosen.map((item, index) => toPiece(item, roles.get(item.id) || (index === 0 ? "focus piece" : "supporting piece"))),
    };
  } catch {
    return fallback();
  }
}
