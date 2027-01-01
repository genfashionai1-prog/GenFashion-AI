import { fashionTools } from "./tools/tool-registry";
import { analyzeStyleRequest, type StyleSignals } from "./agents/style-intelligence";
import { recommendProducts } from "./agents/recommendation";
import { composeStylistAnswer, isArabic, learnFromMessage, streamStylistAnswer, type AdvisorContext } from "./agents/fashion-stylist";
import { generateOutfits } from "./agents/outfit";
import { getTrendBrief } from "./agents/trend";
import { closetAdvice } from "./agents/closet";
import { getWeather } from "./tools/weather";
import { analyzeQuizForStyleDna, saveStyleDna } from "./agents/style-dna";
import { appendHistory, EMPTY_MEMORY, loadAgentMemory, saveAgentMemory, type AgentMemory } from "./memory/agent-memory";
import type { CatalogMatch } from "./tools/catalog-search";

export type AgentStep = { agent: string; status: "ok" | "skipped" | "failed"; detail: string; ms: number };
export type AgentTurn = { role: "user" | "assistant"; content: string };

const has = (message: string, pattern: RegExp) => pattern.test(message.toLowerCase());

function detectIntents(message: string) {
  return {
    greeting: /^\s*(hi|hey|hello|yo|salam|salut|bonjour|مرحبا|مرحبًا|سلام|أهلا|اهلا)[\s!.,،؟?]*/i.test(message) && message.trim().length <= 24,
    trend: has(message, /trend|season|what'?s new|ترند|موضة الموسم|الموسم/),
    closet: has(message, /closet|wardrobe|what.*wear|خزانة|ملابسي|ماذا ألبس|ماذا البس/),
    lookbook: has(message, /lookbook|saved looks?|my looks|إطلالاتي|الإطلالات المحفوظة|اطلالاتي/),
    style: has(message, /style dna|my style|بصمة|أسلوبي|ستايلي/),
    shopping: has(message, /buy|shop|price|budget|store|شراء|سعر|ميزانية|متجر|ابحث/),
  };
}

// Recognise a city inside the message so weather works without the optional city field.
const CITY_WORDS: [RegExp, string][] = [
  [/casablanca|الدار\s*البيضاء|كازا/i, "Casablanca"], [/rabat|الرباط/i, "Rabat"], [/marrakech|marrakesh|مراكش/i, "Marrakech"],
  [/\bfes\b|\bfez\b|فاس/i, "Fes"], [/tangier|tanger|طنجة/i, "Tangier"], [/agadir|أكادير|اكادير/i, "Agadir"],
  [/meknes|مكناس/i, "Meknes"], [/oujda|وجدة/i, "Oujda"], [/tetouan|تطوان/i, "Tetouan"],
  [/kenitra|القنيطرة/i, "Kenitra"], [/سلا/i, "Sale"], [/el\s*jadida|الجديدة/i, "El Jadida"],
  [/essaouira|الصويرة/i, "Essaouira"], [/nador|الناظور/i, "Nador"], [/laayoune|العيون/i, "Laayoune"],
  [/dakhla|الداخلة/i, "Dakhla"], [/beni\s*mellal|بني\s*ملال/i, "Beni Mellal"], [/safi|آسفي|اسفي/i, "Safi"],
  [/chefchaouen|شفشاون/i, "Chefchaouen"], [/ifrane|إفران|افرن/i, "Ifrane"],
  [/paris|باريس/i, "Paris"], [/dubai|دبي/i, "Dubai"], [/riyadh|الرياض/i, "Riyadh"], [/cairo|القاهرة/i, "Cairo"],
  [/london|لندن/i, "London"], [/istanbul|إسطنبول|اسطنبول/i, "Istanbul"], [/tunis|تونس/i, "Tunis"], [/algiers|الجزائر/i, "Algiers"],
];

function extractCity(message: string) {
  return CITY_WORDS.find(([pattern]) => pattern.test(message))?.[1] || null;
}

function fallbackDna(memory: AgentMemory): AgentMemory["styleDna"] {
  if (memory.styleDna) return memory.styleDna;
  if (!memory.favoriteColors.length) return null;
  return { primaryStyle: "Personal style", styles: [], colors: memory.favoriteColors, fits: [], budget: memory.budget,
    currency: memory.currency, summary: "Built from saved preferences.", updatedAt: Date.now() };
}

export type OrchestratorHooks = { onStylistDelta?: (delta: string) => void };

export async function orchestrateAgentTeam(input: {
  uid: string; message: string; history?: AgentTurn[]; city?: string; quizAnswers?: Record<string, unknown>;
  role?: string;
}, hooks?: OrchestratorHooks) {
  const started = Date.now();
  const steps: AgentStep[] = [];
  const run = async <T>(agent: string, fn: () => Promise<T> | T): Promise<T | null> => {
    const at = Date.now();
    try {
      const value = await fn();
      steps.push({ agent, status: "ok", detail: "done", ms: Date.now() - at });
      return value;
    } catch (err) {
      steps.push({ agent, status: "failed", detail: err instanceof Error ? err.message.slice(0, 120) : "failed", ms: Date.now() - at });
      return null;
    }
  };

  const styleMemory = await run("Style DNA Agent", () => fashionTools.get_user_style_profile(input.uid));
  const memory = await run("Memory", () => loadAgentMemory(input.uid));
  const effectiveMemory: AgentMemory = memory || { ...EMPTY_MEMORY, history: [...EMPTY_MEMORY.history] };

  // Build or refresh Style DNA when the user asked for it, or when a quiz is supplied.
  if (input.quizAnswers || detectIntents(input.message).style) {
    const fresh = await run("Style DNA Agent", async () => {
      const dna = await analyzeQuizForStyleDna(input.quizAnswers || {}, styleMemory?.profile);
      if (dna) await saveStyleDna(input.uid, dna);
      return dna;
    });
    if (fresh) effectiveMemory.styleDna = fresh;
  }
  if (!effectiveMemory.styleDna) effectiveMemory.styleDna = fallbackDna(effectiveMemory);

  // Learn lasting preferences that the user states clearly, and store them in memory for next sessions.
  const learnedRaw = learnFromMessage(input.message);
  const learned: string[] = [];
  const patch: Partial<AgentMemory> = {};
  const arabicMessage = isArabic(input.message);
  if (learnedRaw.favoriteColors.length) {
    const added = learnedRaw.favoriteColors.filter(color => !effectiveMemory.favoriteColors.some(c => c.toLowerCase() === color.toLowerCase()));
    if (added.length) {
      patch.favoriteColors = [...effectiveMemory.favoriteColors, ...added].slice(0, 12);
      effectiveMemory.favoriteColors = patch.favoriteColors;
      for (const color of added) learned.push(arabicMessage ? `اللون المفضل: ${color}` : `Favorite color: ${color}`);
    }
  }
  if (learnedRaw.budget !== null && learnedRaw.currency
    && (effectiveMemory.budget !== learnedRaw.budget || effectiveMemory.currency !== learnedRaw.currency)) {
    patch.budget = learnedRaw.budget; patch.currency = learnedRaw.currency;
    effectiveMemory.budget = learnedRaw.budget; effectiveMemory.currency = learnedRaw.currency;
    learned.push(arabicMessage ? `الميزانية: ${learnedRaw.budget} ${learnedRaw.currency}` : `Budget: ${learnedRaw.budget} ${learnedRaw.currency}`);
  }
  if (learnedRaw.size && !effectiveMemory.sizes.includes(learnedRaw.size)) {
    patch.sizes = [...effectiveMemory.sizes, learnedRaw.size].slice(0, 20);
    effectiveMemory.sizes = patch.sizes;
    learned.push(arabicMessage ? `المقاس: ${learnedRaw.size}` : `Size: ${learnedRaw.size}`);
  }
  if (learnedRaw.bodyType && learnedRaw.bodyType !== effectiveMemory.bodyType) {
    patch.bodyType = learnedRaw.bodyType;
    effectiveMemory.bodyType = learnedRaw.bodyType;
    learned.push(arabicMessage ? `نوع الجسم: ${learnedRaw.bodyType}` : `Body type: ${learnedRaw.bodyType}`);
  }
  if (Object.keys(patch).length) await saveAgentMemory(input.uid, patch);

  // Keep the conversation going even when the client sends no history (for example after a page refresh).
  const incomingHistory: AgentTurn[] = input.history && input.history.length
    ? input.history : effectiveMemory.history.slice(-8).map(t => ({ role: t.role, content: t.content }));

  const contextText = [...incomingHistory.filter(t => t.role === "user").slice(-3).map(t => t.content), input.message].join(" ");
  const signals = analyzeStyleRequest(styleMemory?.profile || {
    displayName: "", bio: "", publicProfile: false, personalization: false, includeSocial: true, styles: [],
    colors: effectiveMemory.favoriteColors, categories: [], brands: effectiveMemory.favoriteBrands, excludedStyles: [],
    maxPrice: null, occasions: [], fits: [], sizes: effectiveMemory.sizes, minPrice: null, useBehavior: false, preferredProducts: [],
  }, contextText);
  if (effectiveMemory.favoriteColors.length && !signals.colors.length) signals.colors = effectiveMemory.favoriteColors;
  if (effectiveMemory.budget && signals.budgetAmount === null) {
    signals.budgetAmount = effectiveMemory.budget;
    signals.budgetCurrency = effectiveMemory.currency;
  }

  const intents = detectIntents(input.message);
  const lightTurn = intents.greeting;
  const city = input.city?.trim() || (lightTurn ? "" : extractCity(input.message) || "");
  const weather = city ? await run("Weather tool", () => getWeather(city)) : null;
  const recommendations = lightTurn ? null : await run("Shopping Agent", () =>
    recommendProducts(styleMemory?.profile || { displayName: "", bio: "", publicProfile: false, personalization: false,
      includeSocial: false, styles: effectiveMemory.styleDna?.styles || [], colors: signals.colors, categories: [],
      brands: effectiveMemory.favoriteBrands, excludedStyles: [], maxPrice: signals.budgetCurrency === "USD" ? signals.budgetAmount : null,
      occasions: [], fits: [], sizes: effectiveMemory.sizes, minPrice: null, useBehavior: false, preferredProducts: [] },
      signals, input.message));
  const products: CatalogMatch[] = recommendations?.products || [];

  const plan = lightTurn ? null : await run("Outfit Generator Agent", () => generateOutfits(effectiveMemory, input.message, signals, products, weather));
  const trends = intents.trend ? await run("Trend Agent", () => getTrendBrief(effectiveMemory, input.message)) : null;
  const closet = lightTurn ? null : closetAdvice(effectiveMemory);

  const advisorCtx: AdvisorContext = {
    message: input.message, signals, products, outfits: plan?.outfits || [], stylingNotes: plan?.stylingNotes || "",
    weather: weather ? { city: weather.city, temperature: weather.temperature, summary: weather.summary } : null,
    trends: trends ? { forYou: trends.forYou, skip: trends.skip, note: trends.note } : null,
    closet: closet ? { pieces: closet.pieces, missing: closet.missing } : null,
    lookbook: effectiveMemory.lookbook.slice(0, 4).map(l => ({ title: l.title, occasion: l.occasion,
      pieces: l.pieces.map(p => p.name).filter(Boolean).slice(0, 6) })),
    styleDna: effectiveMemory.styleDna,
    memory: { favoriteColors: effectiveMemory.favoriteColors, favoriteBrands: effectiveMemory.favoriteBrands,
      budget: effectiveMemory.budget, currency: effectiveMemory.currency, bodyType: effectiveMemory.bodyType,
      sizes: effectiveMemory.sizes, skinTone: effectiveMemory.skinTone,
      likedOutfits: effectiveMemory.likedOutfits, dislikedOutfits: effectiveMemory.dislikedOutfits },
    history: [...incomingHistory.slice(-8), { role: "user" as const, content: input.message }],
    isGreeting: intents.greeting,
  };
  const text = await run("Fashion Advisor Agent", () => hooks?.onStylistDelta
    ? streamStylistAnswer(advisorCtx, hooks.onStylistDelta)
    : composeStylistAnswer(advisorCtx));

  const answer = text?.message?.trim() ? text
    : { message: "I could not finish this request. Please try again in a moment.", explanation: "", suggestions: [] as string[] };
  await appendHistory(input.uid, "user", input.message);
  await appendHistory(input.uid, "assistant", answer.message);
  const nextHistory: AgentMemory["history"] = [
    { role: "user" as const, content: input.message.slice(0, 1200), at: Date.now() },
    { role: "assistant" as const, content: answer.message.slice(0, 1200), at: Date.now() },
    ...effectiveMemory.history].slice(-20);
  await saveAgentMemory(input.uid, { history: nextHistory });

  const warnings: string[] = [];
  if (signals.budgetCurrency === "MAD") warnings.push("catalog_currency_usd");

  const intent = intents.greeting ? "greeting" : intents.trend ? "trend_advice" : intents.closet ? "closet_advice"
    : intents.lookbook ? "lookbook" : intents.shopping ? "shopping" : "outfit_advice";
  return {
    intent,
    agentsUsed: steps.map(s => s.agent),
    steps,
    answer,
    learned,
    memory: { favoriteColors: effectiveMemory.favoriteColors, favoriteBrands: effectiveMemory.favoriteBrands,
      budget: effectiveMemory.budget, currency: effectiveMemory.currency, bodyType: effectiveMemory.bodyType,
      sizes: effectiveMemory.sizes, skinTone: effectiveMemory.skinTone },
    outfits: plan?.outfits || [],
    stylingNotes: plan?.stylingNotes || "",
    products,
    trends,
    closet,
    weather,
    style: signals,
    styleDna: effectiveMemory.styleDna,
    context: { styleMemoryUsed: styleMemory?.personalizationEnabled === true,
      memoryItems: effectiveMemory.closet.length, sessionTurnsUsed: incomingHistory.length,
      provider: process.env.AGNES_API_KEY ? "agnes" : process.env.OPENAI_API_KEY ? "openai" : "template" },
    warnings,
    tookMs: Date.now() - started,
  };
}
