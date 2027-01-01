import type { ExperienceProfile } from "../../../shared/style-discovery";
import { fashionTools } from "../tools/tool-registry";
import type { CatalogMatch } from "../tools/catalog-search";
import type { StyleSignals } from "./style-intelligence";

export async function recommendProducts(profile: ExperienceProfile, signals: StyleSignals, message: string) {
  // Style signals and explicit request budget are applied by the catalog tool before anything is returned.
  const budgetUsd = signals.budgetCurrency === "USD" ? signals.budgetAmount : null;
  const products = await fashionTools.search_catalog(profile, message, budgetUsd, 6);
  const reason = (p: CatalogMatch) => p.reasons.map(x => ({ style: "fits your preferred style", color: "works with your colors",
    category: "matches your clothing preferences", fit: "matches your fit preference", occasion: "fits the requested occasion",
    budget: "within your stated budget", feedback: "similar to items you liked", brand: "from a preferred brand" } as Record<string, string>)[x] || x);
  return { products: products.map(p => ({ ...p, reason: reason(p).slice(0, 3) })),
    budgetApplied: budgetUsd !== null, priceCurrency: "USD" as const };
}
