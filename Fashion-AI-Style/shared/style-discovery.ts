export const STYLES = ["Minimalist", "Streetwear", "Classic Preppy", "Casual", "Executive", "Bold", "Techwear", "Vintage", "Avant-Garde", "Bohemian", "Luxury", "Dark Academia", "Y2K"] as const;
export const COLORS = ["Black", "White", "Gray", "Beige", "Brown", "Blue", "Green", "Red", "Pink", "Purple", "Yellow", "Orange"] as const;
export const CATEGORIES = ["Outerwear", "Tops", "Bottoms", "Footwear", "Accessories", "Dresses", "Bags", "Sportswear", "Clothing", "Other"] as const;
export const AUDIENCES = ["Men", "Women", "Unisex"] as const;
export type StyleName = typeof STYLES[number];
export const OCCASIONS = ["Daily Wear", "Work", "University", "Sports", "Special Occasions", "Travel"] as const;
export const FITS = ["Slim", "Regular", "Relaxed", "Oversized", "Tailored"] as const;
export type ExperienceProfile = {
  displayName: string; bio: string; publicProfile: boolean; personalization: boolean; includeSocial: boolean;
  styles: string[]; colors: string[]; categories: string[]; brands: string[]; excludedStyles: string[]; maxPrice: number | null;
  occasions: string[]; fits: string[]; sizes: string[]; minPrice: number | null;
  useBehavior: boolean; preferredProducts: string[];
};
export const DEFAULT_PROFILE: ExperienceProfile = {
  displayName: "", bio: "", publicProfile: false, personalization: false, includeSocial: true,
  styles: [], colors: [], categories: [], brands: [], excludedStyles: [], maxPrice: null,
  occasions: [], fits: [], sizes: [], minPrice: null, useBehavior: false, preferredProducts: [],
};
export function canonicalStyle(value: string): string | null {
  const s = value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const exact = STYLES.find(x => x.toLowerCase().replace(/[^a-z0-9]/g, "") === s);
  if (exact) return exact;
  const aliases: [RegExp, string][] = [
    [/darkacademia/, "Dark Academia"], [/avantgarde/, "Avant-Garde"], [/street|urban/, "Streetwear"],
    [/minimal|clean/, "Minimalist"], [/classic|preppy|elegant/, "Classic Preppy"],
    [/executive|professional|business|tailored/, "Executive"], [/casual|comfort|relaxed/, "Casual"],
    [/techwear|gorpcore/, "Techwear"], [/vintage|retro/, "Vintage"], [/boho/, "Bohemian"],
    [/luxury|luxurious/, "Luxury"], [/bold|trendsetter/, "Bold"], [/y2k/, "Y2K"],
  ];
  return aliases.find(([pattern]) => pattern.test(s))?.[1] || null;
}
export function productCategory(name: string): string {
  const n = name.toLowerCase();
  if (/shoe|loafer|sneaker|boot|heel|sandal/.test(n)) return "Footwear";
  if (/bag|tote/.test(n)) return "Bags";
  if (/sunglass|glasses|watch|belt|scarf|hat/.test(n)) return "Accessories";
  if (/sportswear|activewear|gym wear|tracksuit/.test(n)) return "Sportswear";
  if (/dress|gown|skirt/.test(n)) return "Dresses";
  if (/pant|trouser|jean|cargo|legging|short|chino/.test(n)) return "Bottoms";
  if (/coat|jacket|blazer|shell|windbreaker|hoodie/.test(n)) return "Outerwear";
  if (/shirt|tee|sweater|vest|knit|top|cardigan/.test(n)) return "Tops";
  return "Other";
}
export type Candidate = {
  key: string; kind: "product" | "post"; style: string | null; colors: string[]; category: string;
  brand?: string; price?: number; featured?: boolean; createdAt?: number; title: string; image?: string | null;
  sourceId: string; author?: string;
  available?: boolean; sizes?: string[]; fit?: string; occasions?: string[];
};
export type RankedCandidate = Candidate & { score: number; reasons: string[] };
// Relative share of the declared style weights, used only for the DNA display.
export function styleMix(styles: string[]): { style: string; share: number }[] {
  const unique = Array.from(new Set(styles)).filter(s => (STYLES as readonly string[]).includes(s));
  const weights = unique.map((_, i) => 50 - Math.min(10, i * 2));
  const total = weights.reduce((a, b) => a + b, 0);
  return unique.map((style, i) => ({ style, share: weights[i] / total }));
}
export function canonicalColor(value: string): string {
  const color = value.trim().toLowerCase();
  const aliases: Record<string, string> = {
    charcoal: "gray", grey: "gray", silver: "gray", sand: "beige", cream: "beige",
    camel: "beige", ivory: "white", navy: "blue", denim: "blue", olive: "green",
    burgundy: "red", maroon: "red", lavender: "purple", tan: "brown",
  };
  return aliases[color] || color;
}
export function rankDiscovery(items: Candidate[], profile: ExperienceProfile | null, limit = 24): RankedCandidate[] {
  const p = profile?.personalization ? profile : null;
  const norm = (x: string) => x.trim().toLowerCase();
  const contains = (list: string[], v?: string | null) => !!v && list.some(x => norm(x) === norm(v));
  const ranked: RankedCandidate[] = items.filter(x =>
    (x.kind !== "product" || x.available !== false) &&
    (!profile || profile.includeSocial || x.kind !== "post") &&
    (!p || !contains(p.excludedStyles, x.style)) &&
    (!p || p.maxPrice === null || x.kind !== "product" || (x.price !== undefined && x.price <= p.maxPrice)) &&
    (!p || p.minPrice == null || x.kind !== "product" || (x.price !== undefined && x.price >= p.minPrice))
  ).map(x => {
    const reasons: string[] = []; let score = x.featured ? 3 : 0;
    if (p) {
      if (contains(p.styles, x.style)) { score += 50 - Math.min(10, p.styles.findIndex(v => norm(v) === norm(x.style!)) * 2); reasons.push("style"); }
      if (x.colors.some(c => p.colors.some(v => canonicalColor(v) === canonicalColor(c)))) { score += 15; reasons.push("color"); }
      if (contains(p.categories, x.category)) { score += 15; reasons.push("category"); }
      if (contains(p.brands, x.brand)) { score += 10; reasons.push("brand"); }
      if (x.kind === "product" && contains(p.fits || [], x.fit)) { score += 8; reasons.push("fit"); }
      if (x.kind === "product" && x.occasions?.some(o => contains(p.occasions || [], o))) { score += 8; reasons.push("occasion"); }
      if (p.useBehavior && x.kind === "product" && (p.preferredProducts || []).includes(x.sourceId)) { score += 4; reasons.push("feedback"); }
      if (p.maxPrice !== null && x.kind === "product" && x.price !== undefined && x.price <= p.maxPrice) { score += 5; reasons.push("budget"); }
    }
    return { ...x, score, reasons };
  }).sort((a, b) => b.score - a.score || (b.createdAt || 0) - (a.createdAt || 0) || a.key.localeCompare(b.key));
  const result: RankedCandidate[] = [];
  while (ranked.length && result.length < limit) {
    const last = result[result.length - 1];
    let index = 0;
    if (last) {
      const alternate = ranked.findIndex(x => x.kind !== last.kind && x.score >= ranked[0].score - 12);
      if (alternate > 0) index = alternate;
    }
    result.push(ranked.splice(index, 1)[0]);
  }
  return result;
}

