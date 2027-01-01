import type { CatalogMatch } from "../tools/catalog-search";
import type { StyleSignals } from "./style-intelligence";
import { generateChatJson, streamChatText } from "../providers/text-provider";
import type { Outfit } from "./outfit";
import type { AgentMemory } from "../memory/agent-memory";

export type AdvisorContext = {
  message: string;
  signals: StyleSignals;
  products: CatalogMatch[];
  outfits: Outfit[];
  stylingNotes: string;
  weather: { city: string; temperature: number | null; summary: string } | null;
  trends: { forYou: string[]; skip: string[]; note: string } | null;
  closet: { pieces: string[]; missing?: string[] } | null;
  lookbook?: { title: string; occasion: string; pieces?: string[] }[];
  styleDna?: { primaryStyle: string; styles: string[]; colors: string[]; fits: string[]; summary: string } | null;
  memory: Pick<AgentMemory, "favoriteColors" | "favoriteBrands" | "budget" | "currency" | "bodyType" | "sizes"
    | "skinTone" | "likedOutfits" | "dislikedOutfits">;
  history: { role: "user" | "assistant"; content: string }[];
  isGreeting: boolean;
};

const PERSONA = `You are Layla, the AI Stylist of GenFashion AI, a Moroccan fashion platform.
You are a warm, confident personal stylist with deep knowledge of color, proportion, fabric, occasions and budget.
You write the final reply to the user. The FACTS block is the only source of truth about this user and this request.
Rules:
- Reply in the language of the user's message (Arabic or English). Warm, natural, concise: 90 to 170 words. Use short paragraphs.
- Lead with one clear recommendation, then the reason in one or two sentences. End with one practical next step.
- The conversation history is real. If the message is short or a follow-up ("cheaper", "another color", "more formal", "what about shoes"), continue from your previous answer and keep the same occasion unless the user changes it.
- Use only facts from FACTS. Never invent product names, prices, stock, sizes, shipping or delivery promises. Never mention item IDs, field names or JSON.
- Use the user's closet and saved lookbook looks when they fit the request. If a needed category is missing from the closet, say what to add.
- If the user states a clear lasting preference (budget, favorite color, size, body type), confirm in one short clause that you will remember it.
- Never convert currencies. If the catalog currency differs from the user's budget currency, say clearly that the budget could not be checked against catalog prices.
- Respect body type, sizes, skin tone, favorite colors and liked or disliked looks when they are present.
- When weather is present, use it for fabric and layering.
- If the request misses one critical detail (for example the occasion), ask one short question. Never ask more than one.`;

const JSON_RULES = `Return JSON with:
- "message": the reply text (plain text, no markdown headings)
- "suggestions": array of exactly 3 short follow-up questions the user may tap, in the user's language
- "explanation": one short sentence naming the main facts you used, in the user's language`;

const TEXT_RULES = `Write only the reply message text for the user. Do not return JSON. Do not add a label or a heading. Do not list the follow-up suggestions.`;

function greetingCopy(arabic: boolean, name: string | undefined) {
  const who = name ? ` ${name}` : "";
  return arabic
    ? `مرحباً${who}! أنا ليلى، مستشارة الأسلوب في GenFashion AI. أجهّز لك إطلالة حسب يومك وطقسك وميزانيتك، وأقرأ قطع خزانتك، وأتابع الترند، وأقترح مشتريات، وأجرّب الملابس على صورتك.\n\nقل لي: المناسبة، المدينة، والميزانية. مثال: «مقابلة عمل غداً في الدار البيضاء، ميزانيتي 500 درهم».\n\nالخطوة التالية: ابدأ بالمناسبة أو ارفع قطعة إلى الخزانة.`
    : `Hello${who}! I am Layla, your AI Stylist at GenFashion AI. I build outfits for your day, weather and budget, read your closet, follow trends, suggest shopping and render try-ons on your photo.\n\nTell me the occasion, the city and your budget. Example: "Job interview tomorrow in Casablanca, budget 500 MAD".\n\nNext step: start with the occasion, or upload one piece to your closet.`;
}

export function isArabic(text: string) {
  return /[\u0600-\u06ff]/.test(text);
}

export type LearnedPreferences = { favoriteColors: string[]; budget: number | null;
  currency: "USD" | "MAD" | null; size: string | null; bodyType: string | null };

const COLOR_WORDS: [RegExp, string][] = [
  [/black|أسود|اسود/i, "Black"], [/white|أبيض|ابيض/i, "White"], [/beige|cream|بيج|كريمي/i, "Beige"],
  [/navy|كحلي/i, "Navy"], [/blue|أزرق|ازرق/i, "Blue"], [/olive|زيتي/i, "Olive"],
  [/green|أخضر|اخضر/i, "Green"], [/burgundy|عنابي/i, "Burgundy"], [/red|أحمر|احمر/i, "Red"],
  [/pink|وردي/i, "Pink"], [/lavender|purple|بنفسجي|لافندر/i, "Lavender"],
  [/yellow|mustard|أصفر|اصفر/i, "Yellow"], [/gr[ae]y|رمادي/i, "Gray"], [/brown|camel|بني/i, "Brown"],
  [/gold|ذهبي/i, "Gold"], [/silver|فضي/i, "Silver"],
];

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const toLatinDigits = (value: string) => value.replace(/[٠-٩]/g, d => String(ARABIC_DIGITS.indexOf(d)));

/**
 * Pull clear, lasting preferences out of one user message (favorite colors, budget, size, body type).
 * Conservative on purpose: it only reacts to explicit statements so a question never changes memory.
 */
export function learnFromMessage(message: string): LearnedPreferences {
  const result: LearnedPreferences = { favoriteColors: [], budget: null, currency: null, size: null, bodyType: null };
  const colorScope = message.match(/(?:أحب|احب|أعشق|يعجبني|مفضل(?:ي|تي)?|i\s+(?:love|like|adore)|my\s+favou?rite|favou?rite\s+colou?rs?)\s+([^.،,\n!?]{2,70})/i)?.[1] || "";
  if (colorScope) {
    for (const [pattern, name] of COLOR_WORDS) {
      if (pattern.test(colorScope) && !result.favoriteColors.includes(name)) result.favoriteColors.push(name);
    }
  }
  const budgetMatch = message.match(/(?:ميزانيتي|ميزانية|بميزانية|أقل\s*من|اقل\s*من|حد\s*أقصى|budget(?:\s*(?:is|of|:))?|under|below|max(?:imum)?|less\s+than)\s*(?:حوالي\s*)?([\d,٠-٩]+(?:\.\d+)?)\s*(درهم|درهما|درهمًا|د\.م|mad|dh|dhs|dirham(?:s)?|usd|\$)?/i);
  if (budgetMatch) {
    const amount = Number(toLatinDigits(budgetMatch[1]).replaceAll(",", ""));
    if (Number.isFinite(amount) && amount >= 10 && amount <= 1_000_000) {
      const unit = (budgetMatch[2] || "").toLowerCase();
      result.budget = amount;
      result.currency = /mad|dh|dirham|درهم|د\.م/.test(unit) ? "MAD" : "USD";
    }
  }
  const sizeMatch = message.match(/(?:مقاسي|my\s+size\s+is|(?:ألبس|البس|أرتدي|ارتديت)\s*(?:عادة\s*)?مقاس)\s*[:：]?\s*(XXXL|XXL|XS|XL|S|M|L|\d{2}(?:\.\d)?)\b/i);
  if (sizeMatch) result.size = sizeMatch[1].toUpperCase();
  const bodyMatch = message.match(/(?:my\s+body\s*type|body\s*type|نوع\s*جسمي|شكل\s*جسمي)(?:\s+is)?\s*[:：]?\s*(?:هو\s*|هي\s*)?([^.،,\n]{2,40})/i);
  if (bodyMatch) result.bodyType = bodyMatch[1].trim().slice(0, 60);
  return result;
}

function facts(ctx: AdvisorContext) {
  return {
    language: isArabic(ctx.message) ? "Arabic (reply in Arabic)" : "English (reply in English)",
    userRequest: ctx.message,
    styleDna: ctx.styleDna || null,
    signals: {
      occasion: ctx.signals.occasion, styles: ctx.signals.styles, colors: ctx.signals.colors,
      fits: ctx.signals.fits, budget: ctx.signals.budgetAmount, currency: ctx.signals.budgetCurrency,
      personalization: ctx.signals.profileUsed,
    },
    memory: {
      favoriteColors: ctx.memory.favoriteColors, favoriteBrands: ctx.memory.favoriteBrands,
      budget: ctx.memory.budget, currency: ctx.memory.currency, bodyType: ctx.memory.bodyType,
      sizes: ctx.memory.sizes, skinTone: ctx.memory.skinTone,
      liked: ctx.memory.likedOutfits.slice(-2), disliked: ctx.memory.dislikedOutfits.slice(-2),
    },
    weather: ctx.weather,
    trends: ctx.trends ? { forYou: ctx.trends.forYou, skip: ctx.trends.skip, note: ctx.trends.note } : null,
    outfits: ctx.outfits.slice(0, 2),
    stylingNotes: ctx.stylingNotes || "",
    closet: ctx.closet ? { pieces: ctx.closet.pieces.slice(0, 8), missing: ctx.closet.missing || [] } : [],
    lookbook: (ctx.lookbook || []).slice(0, 4),
    catalog: ctx.products.slice(0, 6).map(p => ({ name: p.name, brand: p.brand, price: p.price, currency: p.currency,
      category: p.category, style: p.style, available: p.available })),
  };
}

function systemPrompt(ctx: AdvisorContext, mode: "json" | "text") {
  return `${PERSONA}\n${mode === "json" ? JSON_RULES : TEXT_RULES}\n\nFACTS:\n${JSON.stringify(facts(ctx))}`;
}

/** Real conversation turns (without the current message, which goes in as the last user turn). */
function pastTurns(ctx: AdvisorContext) {
  const turns = [...ctx.history].filter(t => t.content.trim().length > 0);
  const last = turns[turns.length - 1];
  if (last && last.role === "user" && last.content.trim() === ctx.message.trim()) turns.pop();
  return turns.slice(-10).map(t => ({ role: t.role, content: t.content.slice(0, 1200) }));
}

function chatTurns(ctx: AdvisorContext) {
  return [...pastTurns(ctx), { role: "user" as const, content: ctx.message }];
}

function suggestionsFor(ctx: AdvisorContext, arabic: boolean): string[] {
  if (ctx.trends) return arabic
    ? ["كيف أدمج هذا الترند في إطلالة يومية؟", "أرني قطعة من الترند تناسب ميزانيتي", "ما الذي أتجنبه؟"]
    : ["How do I wear this trend daily?", "Show a trend piece within my budget", "What should I skip?"];
  if (ctx.signals.budgetAmount !== null) return arabic
    ? ["أرني خياراً أرخص", "ما البديل بلون آخر؟", "جرّب إطلالة أكثر رسمية"]
    : ["Show a cheaper option", "What about another color?", "Make it more formal"];
  if (ctx.weather) return arabic
    ? ["اقترح بديلاً أخف للطقس", "أرني إطلالة مسائية بنفس القطع", "اقترح بديلاً بميزانية أقل"]
    : ["Suggest a lighter option for this weather", "Show an evening look with the same pieces", "Suggest a cheaper option"];
  if (ctx.closet?.pieces.length) return arabic
    ? ["أرني إطلالة عمل من خزانتي", "ما القطع الناقصة في خزانتي؟", "أضف حذاءً مناسباً"]
    : ["Show a work look from my closet", "What is missing from my closet?", "Add matching shoes"];
  return arabic
    ? ["أرني إطلالة عمل أخرى", "ما القطع الناقصة في خزانتي؟", "اقترح إطلالة بميزانية محددة"]
    : ["Show me another work look", "What is missing from my closet?", "Suggest a look within a set budget"];
}

function deterministic(ctx: AdvisorContext, arabic: boolean) {
  const { signals, products, outfits } = ctx;
  let intro: string;
  if (signals.budgetCurrency === "MAD") {
    intro = arabic
      ? `فهمت طلبك لإطلالة ${signals.occasion || "مناسبة لك"} بميزانية ${signals.budgetAmount} درهم. أسعار كتالوج السوق الحالي بالدولار الأمريكي، لذلك لم أطبّق الميزانية كأنها دولار.`
      : `I understood your ${signals.occasion || "personal"} look request with a MAD ${signals.budgetAmount} budget. The current catalog is priced in USD, so I did not treat MAD as dollars.`;
  } else if (!products.length) {
    intro = arabic ? "لم أجد قطعاً متاحة تطابق طلبك الآن. جرّب فئة أو لوناً آخر." : "I could not find available catalog items for that request. Try another category or color.";
  } else {
    const style = signals.styles.length ? signals.styles.slice(0, 2).join(" + ") : "modern minimal";
    intro = arabic
      ? `لإطلالة ${signals.occasion || "يومية"}، أقترح اتجاهاً ${style}. رتّبت القطع المتاحة بحسب تفضيلاتك وميزانيتك.`
      : `For a ${signals.occasion || "versatile"} look, I suggest a ${style} direction. I ranked available pieces by your preferences and budget.`;
  }
  const lines = [intro];
  const first = outfits[0];
  if (first) {
    lines.push("", first.title, `${arabic ? "أعلى" : "Top"}: ${first.top}`, `${arabic ? "أسفل" : "Bottom"}: ${first.bottom}`,
      `${arabic ? "حذاء" : "Shoes"}: ${first.shoes}`, `${arabic ? "إكسسوارات" : "Accessories"}: ${first.accessories}`, first.reason);
  }
  if (ctx.weather) lines.push("", arabic
    ? `الطقس في ${ctx.weather.city}: ${ctx.weather.temperature ?? "?"}°، ${ctx.weather.summary}.`
    : `Weather in ${ctx.weather.city}: ${ctx.weather.temperature ?? "?"}°C, ${ctx.weather.summary}.`);
  if (ctx.trends?.forYou.length) lines.push("", `${arabic ? "من الترند" : "Trend fit"}: ${ctx.trends.forYou.join(", ")}. ${ctx.trends.note}`);
  if (ctx.closet?.pieces.length) lines.push("", `${arabic ? "من خزانتك" : "From your closet"}: ${ctx.closet.pieces.join(" · ")}.`);
  if (ctx.closet?.missing?.length) lines.push(`${arabic ? "قطع ناقصة من خزانتك" : "Missing from your closet"}: ${ctx.closet.missing.join(" · ")}.`);
  return {
    message: lines.join("\n"),
    suggestions: suggestionsFor(ctx, arabic),
    explanation: signals.profileUsed
      ? (arabic ? `استُخدمت بصمة الأسلوب: ${signals.styles.join("، ") || "لم تحدد نمطاً بعد"}.` : `Style DNA considered: ${signals.styles.join(", ") || "no preferred styles set yet"}.`)
      : (arabic ? "يمكنك تفعيل التخصيص لاستخدام Style DNA في التوصيات." : "Enable personalization to use Style DNA in your recommendations."),
  };
}

function parseSuggestions(value: unknown, fallback: string[]) {
  const list = Array.isArray(value)
    ? value.filter((s): s is string => typeof s === "string" && s.trim().length > 1)
      .slice(0, 3).map((s: string) => s.trim().slice(0, 80))
    : [];
  return list.length ? list : fallback;
}

/** Non-streaming reply: one Agnes multi-turn JSON call, then the template fallback. */
export async function composeStylistAnswer(ctx: AdvisorContext) {
  const arabic = isArabic(ctx.message);
  const base = deterministic(ctx, arabic);
  if (ctx.isGreeting && !ctx.products.length && !ctx.outfits.length) {
    return { message: greetingCopy(arabic, undefined), suggestions: suggestionsFor(ctx, arabic), explanation: "" };
  }
  try {
    const generated = await generateChatJson(systemPrompt(ctx, "json"), chatTurns(ctx), 1100);
    const message = typeof generated?.message === "string" ? generated.message.trim().slice(0, 1600) : "";
    if (!message) return base;
    const explanation = typeof generated?.explanation === "string" && generated.explanation.trim()
      ? generated.explanation.trim().slice(0, 200) : base.explanation;
    return { message, suggestions: parseSuggestions(generated?.suggestions, base.suggestions), explanation };
  } catch {
    return base;
  }
}

/**
 * Streaming reply through Agnes: each text token goes to onDelta as it arrives.
 * If Agnes gives no text, the template reply is returned so the UI still gets an answer.
 */
export async function streamStylistAnswer(ctx: AdvisorContext, onDelta: (delta: string) => void) {
  const arabic = isArabic(ctx.message);
  const base = deterministic(ctx, arabic);
  if (ctx.isGreeting && !ctx.products.length && !ctx.outfits.length) {
    return { message: greetingCopy(arabic, undefined), suggestions: suggestionsFor(ctx, arabic), explanation: "" };
  }
  let text = "";
  try {
    for await (const delta of streamChatText(systemPrompt(ctx, "text"), chatTurns(ctx), 1100)) {
      text += delta;
      onDelta(delta);
    }
  } catch (err) {
    console.warn("[Stylist] Agnes stream failed", err instanceof Error ? err.message : "");
  }
  const message = text.trim().slice(0, 1600);
  if (!message) return base;
  return { message, suggestions: suggestionsFor(ctx, arabic), explanation: base.explanation };
}
