import { generateStructuredText } from "../providers/text-provider";
import { saveAgentMemory, type AgentMemory, type StyleDna } from "../memory/agent-memory";
import type { ExperienceProfile } from "../../../shared/style-discovery";

const SYSTEM = `You are the Style DNA Agent of GenFashion AI, a personal fashion operating system.
Read the user's quiz answers and style profile. Build one durable style identity.
Respect stated colors, budget, body type, sizes and disliked styles.
Use simple language. Return JSON:
{"primaryStyle":"one style name","styles":["up to 4 styles"],"colors":["up to 6 colors"],
 "fits":["up to 4 fits"],"budget":number|null,"currency":"USD"|"MAD"|null,
 "summary":"2 short sentences about the user's taste"}`;

const asStrings = (value: unknown, max: number) =>
  Array.isArray(value) ? value.filter(v => typeof v === "string").map(v => v.trim()).filter(Boolean).slice(0, max) : [];

export async function analyzeQuizForStyleDna(answers: Record<string, unknown>, profile?: ExperienceProfile | null): Promise<StyleDna | null> {
  const result = await generateStructuredText(SYSTEM, { answers, profile: profile || null }, 600);
  if (!result) return null;
  const currency = result.currency === "MAD" ? "MAD" : result.currency === "USD" ? "USD" : null;
  const budget = typeof result.budget === "number" && Number.isFinite(result.budget) && result.budget > 0 ? result.budget : null;
  return {
    primaryStyle: typeof result.primaryStyle === "string" ? result.primaryStyle.slice(0, 60) : "Personal style",
    styles: asStrings(result.styles, 4),
    colors: asStrings(result.colors, 6),
    fits: asStrings(result.fits, 4),
    budget, currency,
    summary: typeof result.summary === "string" ? result.summary.slice(0, 400) : "",
    updatedAt: Date.now(),
  };
}

export async function saveStyleDna(uid: string, dna: StyleDna, patch: Partial<AgentMemory> = {}) {
  return saveAgentMemory(uid, {
    styleDna: dna,
    favoriteColors: dna.colors.length ? dna.colors : patch.favoriteColors,
    ...(dna.budget !== null ? { budget: dna.budget, currency: dna.currency } : {}),
    ...patch,
  });
}
