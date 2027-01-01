import { fashionTools } from "./tools/tool-registry";
import { analyzeStyleRequest } from "./agents/style-intelligence";
import { recommendProducts } from "./agents/recommendation";
import { composeStylistAnswer } from "./agents/fashion-stylist";

export type SessionTurn = { role: "user" | "assistant"; content: string };

function taskIntent(message: string): "outfit_advice" | "product_search" {
  return /product|item|buy|shop|price|available|find|recommend|منتج|قطعة|شراء|سعر|متوفر|اقترح|ابحث/.test(message.toLowerCase())
    ? "product_search" : "outfit_advice";
}

export async function orchestrateFashionRequest(uid: string, message: string, history: SessionTurn[] = []) {
  const memory = await fashionTools.get_user_style_profile(uid);
  // Keep session memory request-scoped: the client sends at most eight recent turns and nothing is persisted here.
  const recentUserContext = history.filter(turn => turn.role === "user").slice(-3).map(turn => turn.content).join(" ");
  const signals = analyzeStyleRequest(memory.profile, `${recentUserContext} ${message}`.trim());
  const recommendations = await recommendProducts(memory.profile, signals, message);
  const answer = await composeStylistAnswer({
    message, signals, products: recommendations.products, outfits: [], stylingNotes: "", weather: null, trends: null, closet: null,
    memory: { favoriteColors: memory.profile.colors, favoriteBrands: memory.profile.brands,
      budget: memory.profile.maxPrice, currency: null, bodyType: null, sizes: memory.profile.sizes,
      skinTone: null, likedOutfits: [], dislikedOutfits: [] },
    history, isGreeting: false,
  });
  const warnings: string[] = [];
  if (signals.budgetCurrency === "MAD") warnings.push("catalog_currency_usd");
  if (!recommendations.products.some(p => p.purchasable)) warnings.push("only_editorial_preview_items_available");
  return { intent: taskIntent(message), agentsUsed: ["style_intelligence", "fashion_stylist", "recommendation"],
    answer, products: recommendations.products, style: signals, context: {
      styleMemoryUsed: memory.personalizationEnabled,
      behaviorMemoryUsed: memory.behaviorEnabled && memory.behaviorNotes.length > 0,
      sessionTurnsUsed: history.length,
    }, warnings };
}
