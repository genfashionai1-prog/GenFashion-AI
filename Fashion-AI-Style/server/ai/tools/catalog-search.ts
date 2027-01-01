import { canonicalStyle, productCategory, rankDiscovery, type Candidate, type ExperienceProfile } from "../../../shared/style-discovery";
import { liveProducts } from "../../marketplace-service";
import { marketplaceCatalog } from "../../marketplace-catalog";

export type CatalogMatch = { id: string; name: string; brand: string; price: number; currency: "USD"; image: string | null;
  style: string | null; category: string; sizes: string[]; available: boolean; purchasable: boolean; reasons: string[] };

function mapCandidate(product: any, purchasable: boolean): Candidate & { product: any } {
  return { key: `product:${product.id}`, kind: "product", sourceId: String(product.id), title: String(product.name || "Fashion item"),
    style: canonicalStyle(String(product.style || "")), colors: Array.isArray(product.colors) ? product.colors : [],
    category: String(product.category || productCategory(String(product.name || ""))), brand: String(product.brand || ""),
    price: Number(product.price) || 0, image: typeof product.image === "string" ? product.image : null,
    sizes: Array.isArray(product.sizes) ? product.sizes : [], available: product.stock === undefined || product.stock > 0,
    featured: product.featured === true, fit: product.fit, occasions: product.occasions,
    product: { ...product, purchasable } };
}

export async function searchCatalog(profile: ExperienceProfile, query: string, budgetUsd: number | null, limit = 6) {
  const candidates: Array<Candidate & { product: any }> = marketplaceCatalog.map(p => mapCandidate(p, false));
  try {
    for (const p of await liveProducts()) {
      if (p.stock <= 0) continue;
      candidates.push(mapCandidate(p, true));
    }
  } catch { /* Editorial preview items remain available if Firestore is unavailable. */ }
  const requested = query.toLowerCase().trim();
  const searchTerms = requested.split(/[^a-z0-9]+/).filter(x => x.length > 2);
  const available = candidates.filter(c => c.available);
  const lexical = available.filter(c => searchTerms.some(term =>
    [c.title, c.style, c.brand, c.category, ...(c.colors || [])].some(value => value?.toLowerCase().includes(term))));
  const searchable = searchTerms.length && lexical.length ? lexical : available;
  const rankingProfile = budgetUsd !== null
    ? { ...profile, personalization: true, minPrice: null, maxPrice: profile.personalization && profile.maxPrice !== null
      ? Math.min(profile.maxPrice, budgetUsd) : budgetUsd }
    : profile;
  return rankDiscovery(searchable, rankingProfile, Math.min(12, limit)).map(result => {
    const c = result as typeof result & { product: any };
    return { id: String(c.product.id), name: c.product.name, brand: c.product.brand || "GenFashion Marketplace",
      price: Number(c.product.price) || 0, currency: "USD" as const, image: c.product.image || null,
      style: c.style, category: c.category, sizes: c.sizes || [], available: c.available !== false,
      purchasable: c.product.purchasable === true, reasons: c.reasons };
  });
}
