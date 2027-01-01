import { generateVisionJson } from "../providers/text-provider";
import type { AgentMemory } from "../memory/agent-memory";

const SYSTEM = `You are the Closet Agent of GenFashion AI. Look at one photo of a clothing item.
Describe only what is visible. Do not guess brand or price.
Return JSON: {"name":"short item name","category":"Tops|Bottoms|Outerwear|Footwear|Accessories|Dresses|Bags|Sportswear|Other",
"colors":["main colors"],"style":"one style name or null","material":"fabric if visible, else null"}`;

export async function analyzeClosetPhoto(imageDataUrl: string, memory: AgentMemory) {
  const result = await generateVisionJson(SYSTEM,
    `Classify this clothing item for a digital closet. User style: ${memory.styleDna?.primaryStyle || "unknown"}.`,
    imageDataUrl, 500);
  if (!result) return null;
  const categories = ["Tops", "Bottoms", "Outerwear", "Footwear", "Accessories", "Dresses", "Bags", "Sportswear", "Other"];
  return {
    name: typeof result.name === "string" ? result.name.slice(0, 80) : "Closet item",
    category: categories.includes(String(result.category)) ? String(result.category) : "Other",
    colors: Array.isArray(result.colors) ? (result.colors as unknown[]).filter((c): c is string => typeof c === "string")
      .map(c => c.slice(0, 30)).slice(0, 5) : [],
    style: typeof result.style === "string" ? result.style.slice(0, 40) : null,
    material: typeof result.material === "string" ? result.material.slice(0, 40) : null,
  };
}

export function closetAdvice(memory: AgentMemory) {
  const by = (category: string) => memory.closet.filter(i => i.category === category);
  const pick = (category: string) => by(category)[0]?.name || null;
  const top = pick("Tops") || pick("Dresses"), bottom = pick("Bottoms"), shoes = pick("Footwear");
  if (!top) return null;
  return { pieces: [top, bottom, shoes, pick("Outerwear"), pick("Accessories")].filter(Boolean) as string[],
    missing: [!bottom ? "Bottoms" : null, !shoes ? "Footwear" : null].filter(Boolean) as string[] };
}
