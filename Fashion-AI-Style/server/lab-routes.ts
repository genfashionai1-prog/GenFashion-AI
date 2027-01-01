import type { Express } from "express";
import { z } from "zod";
import { generateChatJson, generateStructuredText } from "./ai/providers/text-provider";

type LabLang = "en" | "fr" | "ar";

const languageName: Record<LabLang, string> = { en: "English", fr: "French", ar: "Arabic" };
const langSchema = z.enum(["en", "fr", "ar"]).default("en");

const paletteItem = z.object({ name: z.string(), hex: z.string() });
type Palette = { name: string; hex: string }[];

const fallbackPalettes: Record<string, Palette> = {
  warm: [
    { name: "Ivory", hex: "#F5EFE6" }, { name: "Camel", hex: "#C99A6B" }, { name: "Rust", hex: "#A9552F" },
    { name: "Espresso", hex: "#3B2A21" }, { name: "Sand", hex: "#E4D5C3" },
  ],
  cool: [
    { name: "Ice", hex: "#EEF1FF" }, { name: "Periwinkle", hex: "#8FA2FF" }, { name: "Cobalt", hex: "#3547C9" },
    { name: "Midnight", hex: "#161D3F" }, { name: "Slate", hex: "#CBD2E8" },
  ],
  neutral: [
    { name: "Chalk", hex: "#F4F4F2" }, { name: "Stone", hex: "#B9B4AB" }, { name: "Graphite", hex: "#4B4A48" },
    { name: "Ink", hex: "#15151A" }, { name: "Olive", hex: "#7C7F5E" },
  ],
};

function fallbackPalette(undertone: string): Palette {
  const key = undertone.toLowerCase();
  return fallbackPalettes[key] || fallbackPalettes.neutral;
}

const HEX = /^#[0-9a-f]{6}$/i;

function normalizePalette(value: unknown, fallback: Palette): Palette {
  if (!Array.isArray(value)) return fallback;
  const list = value
    .map((item: any) => {
      const hex = typeof item?.hex === "string" ? item.hex.trim() : "";
      const normalized = HEX.test(hex) ? hex : HEX.test(`#${hex}`) ? `#${hex}` : "";
      const name = typeof item?.name === "string" ? item.name.trim().slice(0, 40) : "";
      return normalized ? { name: name || normalized.toUpperCase(), hex: normalized } : null;
    })
    .filter(Boolean) as Palette;
  const unique = list.filter((item, index) => list.findIndex(x => x.hex.toLowerCase() === item.hex.toLowerCase()) === index);
  return unique.length ? unique.slice(0, 7) : fallback;
}

function str(value: unknown, max = 400): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function strList(value: unknown, max = 8, maxLen = 220): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(v => str(v, maxLen)).filter(Boolean).slice(0, max);
}

function pieceList(value: unknown): { slot: string; item: string; detail: string; color?: string }[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((p: any) => ({
      slot: str(p?.slot, 40),
      item: str(p?.item ?? p?.name, 80),
      detail: str(p?.detail, 180),
      color: str(p?.color, 30) || undefined,
    }))
    .filter(p => p.item)
    .slice(0, 6);
}

export function registerLabRoutes(app: Express) {
  // ---------- Style Analyzer ----------
  app.post("/api/lab/analyze", async (req, res) => {
    const parsed = z.object({
      styleNotes: z.string().trim().min(2).max(600),
      colors: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
      undertone: z.string().trim().max(30).default("neutral"),
      silhouette: z.string().trim().max(40).default("regular"),
      lifestyle: z.string().trim().max(40).default("everyday"),
      language: langSchema,
    }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid style input" });
    const { styleNotes, colors, undertone, silhouette, lifestyle, language } = parsed.data;
    const fallbackPal = fallbackPalette(undertone);
    const fallback = () => ({
      archetype: language === "ar" ? "أسلوب هادئ واثق" : language === "fr" ? "Style calme et assuré" : "Quiet Confident",
      summary: language === "ar"
        ? "أسلوب يجمع بين البساطة والدفء، مع تركيز على القصّات النظيفة والألوان المدروسة."
        : language === "fr"
          ? "Un style qui mêle simplicité et chaleur, avec des coupes nettes et des couleurs réfléchies."
          : "A style that mixes simplicity and warmth, with clean cuts and considered colors.",
      traits: [
        { label: language === "ar" ? "الوضوح" : language === "fr" ? "Clarté" : "Clarity", score: 78 },
        { label: language === "ar" ? "المرونة" : language === "fr" ? "Polyvalence" : "Versatility", score: 71 },
        { label: language === "ar" ? "الجرأة" : language === "fr" ? "Audace" : "Boldness", score: 54 },
      ],
      palette: fallbackPal,
      strengths: [language === "ar" ? "ذوق بصري متسق" : language === "fr" ? "Goût visuel cohérent" : "Coherent visual taste"],
      watchouts: [language === "ar" ? "تجنّب كثرة الأنماط في إطلالة واحدة" : language === "fr" ? "Évitez de mélanger trop de motifs" : "Avoid too many patterns in one look"],
      tips: [language === "ar" ? "ابحث عن قطعة أساسية واحدة تحمل هوية إطلالتك." : language === "fr" ? "Choisissez une pièce signature qui porte toute la tenue." : "Pick one signature piece that anchors the outfit."],
    });

    let result = fallback();
    try {
      const ai = await generateStructuredText(
        `You are the Style Analyzer agent inside GenFashionAI's AI Styling Lab. Analyze the user's style input and return a JSON object in ${languageName[language]} with this exact shape:
{"archetype": string (2-4 words), "summary": string (max 45 words), "traits": [{"label": string, "score": number 0-100}] (3-5 items), "palette": [{"name": string, "hex": "#RRGGBB"}] (4-6 colors that fit the undertone and stated colors), "strengths": string[] (2-3 short items), "watchouts": string[] (2 short items), "tips": string[] (3 practical styling tips)}.
All text must be in ${languageName[language]}. Hex values must be valid 6-digit hex colors.`,
        { styleNotes, colors, undertone, silhouette, lifestyle },
        900,
      );
      if (ai) {
        result = {
          archetype: str(ai.archetype, 60) || result.archetype,
          summary: str(ai.summary, 400) || result.summary,
          traits: Array.isArray(ai.traits)
            ? (ai.traits as any[]).map(t => ({ label: str(t?.label, 40), score: Math.max(0, Math.min(100, Math.round(Number(t?.score) || 50))) })).filter(t => t.label).slice(0, 5)
            : result.traits,
          palette: normalizePalette(ai.palette, fallbackPal),
          strengths: strList(ai.strengths, 4) .length ? strList(ai.strengths, 4) : result.strengths,
          watchouts: strList(ai.watchouts, 4).length ? strList(ai.watchouts, 4) : result.watchouts,
          tips: strList(ai.tips, 5).length ? strList(ai.tips, 5) : result.tips,
        };
        if (!result.traits.length) result.traits = fallback().traits;
      }
    } catch (err) {
      console.warn("[Lab] analyze fallback", err instanceof Error ? err.message : "");
    }
    return res.json(result);
  });

  // ---------- AI Styling workspace ----------
  app.post("/api/lab/styling", async (req, res) => {
    const parsed = z.object({
      occasion: z.string().trim().min(2).max(80),
      vibe: z.string().trim().max(80).default("minimal"),
      season: z.string().trim().max(30).default("all-season"),
      colors: z.array(z.string().trim().min(1).max(30)).max(8).default([]),
      notes: z.string().trim().max(400).default(""),
      profile: z.string().trim().max(1200).default(""),
      wardrobe: z.string().trim().max(800).default(""),
      refine: z.string().trim().max(300).default(""),
      current: z.string().trim().max(1200).default(""),
      language: langSchema,
    }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid styling request" });
    const { occasion, vibe, season, colors, notes, profile, wardrobe, refine, current, language } = parsed.data;
    const fallback = () => ({
      title: language === "ar" ? `تنسيق ${occasion}` : language === "fr" ? `Tenue ${occasion}` : `${occasion} look`,
      concept: language === "ar"
        ? "طبقات نظيفة، لوحة ألوان متوازنة، وقطعة مميزة واحدة تلفت النظر."
        : language === "fr"
          ? "Des couches nettes, une palette équilibrée et une seule pièce signature."
          : "Clean layers, a balanced palette and one clear signature piece.",
      palette: fallbackPalettes.neutral,
      pieces: [
        { slot: language === "ar" ? "القطعة الأساسية" : language === "fr" ? "Haut" : "Top", item: language === "ar" ? "قميص بقصّة مستقيمة" : language === "fr" ? "Chemise coupe droite" : "Straight-cut shirt", detail: language === "ar" ? "قماش طبيعي بلون محايد" : language === "fr" ? "Matière naturelle, ton neutre" : "Natural fabric, neutral tone" },
        { slot: language === "ar" ? "السفلي" : language === "fr" ? "Bas" : "Bottom", item: language === "ar" ? "بنطال واسع" : language === "fr" ? "Pantalon ample" : "Wide-leg trousers", detail: language === "ar" ? "خصر عالٍ وخطوط نظيفة" : language === "fr" ? "Taille haute, lignes nettes" : "High waist, clean lines" },
        { slot: language === "ar" ? "الحذاء" : language === "fr" ? "Chaussures" : "Footwear", item: language === "ar" ? "حذاء جلدي بسيط" : language === "fr" ? "Derbies en cuir" : "Minimal leather shoes", detail: language === "ar" ? "لون داكن" : language === "fr" ? "Teinte foncée" : "Dark tone" },
      ],
      tips: [language === "ar" ? "التزم بثلاثة ألوان كحد أقصى." : language === "fr" ? "Limitez-vous à trois couleurs." : "Keep to three colors maximum."],
      imagePrompt: `Editorial fashion photo, ${occasion}, ${vibe} mood, ${season}, ${colors.join(", ") || "neutral palette"}, full-body look, soft studio light`,
    });
    let result = fallback();
    try {
      const ai = await generateStructuredText(
        `You are the AI Styling agent in GenFashionAI's AI Styling Lab${refine ? " in refinement mode" : ""}. Build one complete look and return JSON in ${languageName[language]} with this exact shape:
{"title": string, "concept": string (max 45 words), "palette": [{"name": string, "hex": "#RRGGBB"}] (3-5 colors), "pieces": [{"slot": string, "item": string, "detail": string, "color": string}] (3-5 pieces covering top, bottom, footwear, optional layer/accessory), "tips": string[] (2-3 styling tips), "imagePrompt": string (one English image-generation prompt for an editorial photo of this look, no brand names)}.
Use the style profile, wardrobe and previous look when provided, and respect colors the user already owns.${refine ? ` Refinement request: "${refine}". Apply it to the current look and return the full updated look (same JSON shape), not a partial reply.` : ""}
All text fields except imagePrompt must be in ${languageName[language]}.`,
        { occasion, vibe, season, preferredColors: colors, notes, styleProfile: profile || "none", wardrobe: wardrobe || "not provided", currentLook: current || "none", refinement: refine || "none" },
        900,
      );
      if (ai) {
        const pieces = pieceList(ai.pieces);
        result = {
          title: str(ai.title, 80) || result.title,
          concept: str(ai.concept, 400) || result.concept,
          palette: normalizePalette(ai.palette, fallbackPalettes.neutral),
          pieces: pieces.length ? pieces : result.pieces,
          tips: strList(ai.tips, 4).length ? strList(ai.tips, 4) : result.tips,
          imagePrompt: str(ai.imagePrompt, 400) || result.imagePrompt,
        };
      }
    } catch (err) {
      console.warn("[Lab] styling fallback", err instanceof Error ? err.message : "");
    }
    return res.json(result);
  });

  // ---------- Outfit Creator ----------
  app.post("/api/lab/outfits", async (req, res) => {
    const parsed = z.object({
      occasion: z.string().trim().min(2).max(80),
      vibe: z.string().trim().max(80).default("minimal"),
      season: z.string().trim().max(30).default("all-season"),
      budget: z.string().trim().max(30).default("mid-range"),
      language: langSchema,
    }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid outfit request" });
    const { occasion, vibe, season, budget, language } = parsed.data;
    type OutfitOut = { name: string; mood: string; pieces: { slot: string; item: string; detail: string; color?: string }[]; palette: Palette; tip: string };
    const fallback = (): { outfits: OutfitOut[] } => ({
      outfits: [
        {
          name: language === "ar" ? "إطلالة نظيفة" : language === "fr" ? "Tenue nette" : "Clean Look",
          mood: vibe,
          pieces: [
            { slot: language === "ar" ? "أعلى" : language === "fr" ? "Haut" : "Top", item: language === "ar" ? "قميص قطني" : language === "fr" ? "Chemise coton" : "Cotton shirt", detail: "Off-white" },
            { slot: language === "ar" ? "أسفل" : language === "fr" ? "Bas" : "Bottom", item: language === "ar" ? "بنطال مستقيم" : language === "fr" ? "Pantalon droit" : "Straight trousers", detail: "Ink" },
            { slot: language === "ar" ? "حذاء" : language === "fr" ? "Chaussures" : "Shoes", item: language === "ar" ? "حذاء جلدي" : language === "fr" ? "Cuir minimal" : "Minimal leather", detail: "Espresso" },
          ],
          palette: fallbackPalettes.neutral,
          tip: language === "ar" ? "أضف ساعة بسيطة لإكمال الإطلالة." : language === "fr" ? "Ajoutez une montre sobre pour finir la tenue." : "Add a quiet watch to finish the look.",
        },
        {
          name: language === "ar" ? "إطلالة مدروسة" : language === "fr" ? "Tenue composée" : "Layered Look",
          mood: vibe,
          pieces: [
            { slot: language === "ar" ? "طبقة خارجية" : language === "fr" ? "Veste" : "Outerwear", item: language === "ar" ? "سترة خفيفة" : language === "fr" ? "Surchemise" : "Overshirt", detail: "Camel" },
            { slot: language === "ar" ? "أعلى" : language === "fr" ? "Haut" : "Top", item: language === "ar" ? "تيشيرت بسيط" : language === "fr" ? "T-shirt uni" : "Plain tee", detail: "Chalk" },
            { slot: language === "ar" ? "أسفل" : language === "fr" ? "Bas" : "Bottom", item: language === "ar" ? "جينز داكن" : language === "fr" ? "Jean brut" : "Dark denim", detail: "Indigo" },
          ],
          palette: fallbackPalettes.warm,
          tip: language === "ar" ? "ارفع الأكمام لإظهار الطبقات." : language === "fr" ? "Retroussez les manches pour montrer les couches." : "Roll the sleeves to show the layers.",
        },
      ],
    });
    let result: { outfits: OutfitOut[] } = fallback();
    try {
      const ai = await generateStructuredText(
        `You are the Outfit Creator agent in GenFashionAI's AI Styling Lab. Create two distinct outfits and return JSON in ${languageName[language]} with this exact shape:
{"outfits": [{"name": string (2-3 words), "mood": string, "pieces": [{"slot": string, "name": string, "color": string}] (3-4 pieces: top, bottom, shoes, optional layer/accessory), "palette": [{"name": string, "hex": "#RRGGBB"}] (3-4 colors), "tip": string (one styling tip)}]}.
Return exactly 2 outfits. All text must be in ${languageName[language]}.`,
        { occasion, vibe, season, budget },
        1000,
      );
      if (ai && Array.isArray(ai.outfits)) {
        const outfits = (ai.outfits as any[]).map(o => ({
          name: str(o?.name, 60),
          mood: str(o?.mood, 40) || vibe,
          pieces: pieceList(o?.pieces),
          palette: normalizePalette(o?.palette, fallbackPalettes.neutral),
          tip: str(o?.tip, 200),
        })).filter(o => o.name && o.pieces.length).slice(0, 3);
        if (outfits.length) result = { outfits };
      }
    } catch (err) {
      console.warn("[Lab] outfits fallback", err instanceof Error ? err.message : "");
    }
    return res.json(result);
  });

  // ---------- AI Advisor (multi-turn chat) ----------
  app.post("/api/lab/advisor", async (req, res) => {
    const parsed = z.object({
      message: z.string().trim().min(1).max(800),
      history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1200) })).max(10).default([]),
      profile: z.string().trim().max(1200).default(""),
      language: langSchema,
    }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid advisor request" });
    const { message, history, profile, language } = parsed.data;
    const fallbackReply = language === "ar"
      ? "ابدأ بقطعة أساسية واحدة بلون محايد، ثم أضف لمسة لون واحدة. أخبرني بالمناسبة وسأقترح إطلالة كاملة."
      : language === "fr"
        ? "Commencez par une pièce de base neutre, puis ajoutez une seule touche de couleur. Dites-moi l'occasion et je proposerai une tenue complète."
        : "Start with one neutral base piece, then add a single color accent. Tell me the occasion and I will propose a full outfit.";
    const fallbackSuggestions = language === "ar"
      ? ["ما أرتدي للعمل؟", "كيف أنسّق الألوان؟", "إطلالة لعشاء مسائي"]
      : language === "fr"
        ? ["Que porter au travail ?", "Comment associer les couleurs ?", "Une tenue pour un dîner"]
        : ["What should I wear to work?", "How do I match colors?", "An outfit for dinner"];
    let result = { reply: fallbackReply, suggestions: fallbackSuggestions };
    try {
      const instructions = `You are the AI Advisor of GenFashionAI's AI Styling Lab: a warm, precise personal stylist. Reply in ${languageName[language]} in 2-4 short sentences with concrete styling advice. No markdown headings, no brand names. If a style profile is provided, use it. Return JSON: {"reply": string, "suggestions": string[] (2-3 short follow-up questions in ${languageName[language]})}.`;
      const context = `Style profile: ${profile || "not created yet"}\nUser message: ${message}`;
      const turns = [...history.map(h => ({ role: h.role, content: h.content })), { role: "user" as const, content: context }];
      const ai = await generateChatJson(instructions, turns.slice(-9), 700);
      if (ai) {
        const reply = str(ai.reply, 1200);
        if (reply) result = { reply, suggestions: strList(ai.suggestions, 3, 80).length ? strList(ai.suggestions, 3, 80) : fallbackSuggestions };
      }
    } catch (err) {
      console.warn("[Lab] advisor fallback", err instanceof Error ? err.message : "");
    }
    return res.json(result);
  });
}
