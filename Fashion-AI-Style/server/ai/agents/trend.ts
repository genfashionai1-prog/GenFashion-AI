import { generateStructuredText } from "../providers/text-provider";
import type { AgentMemory } from "../memory/agent-memory";

const SYSTEM = `You are the Trend Agent of GenFashion AI.
Give a short trend brief for the current season. Use general fashion knowledge, not invented statistics.
Adapt the trend to the user's own style. Say clearly when a trend does not fit the user.
Return JSON: {"season":"","colors":["up to 4 seasonal colors"],"trends":["up to 4 short trends"],
"forYou":["up to 3 trends that fit this user"],"skip":["up to 2 trends that do not fit"],"note":"one short sentence"}`;

export async function getTrendBrief(memory: AgentMemory, request = "") {
  const month = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });
  try {
    const result = await generateStructuredText(SYSTEM, {
      month, request,
      style: memory.styleDna || { colors: memory.favoriteColors, budget: memory.budget, currency: memory.currency },
    }, 600);
    if (!result) throw new Error("No trend data");
    const strings = (value: unknown, max: number) =>
      Array.isArray(value) ? value.filter(v => typeof v === "string").map(v => v.slice(0, 90)).slice(0, max) : [];
    return {
      season: typeof result.season === "string" ? result.season.slice(0, 40) : month,
      colors: strings(result.colors, 4), trends: strings(result.trends, 4),
      forYou: strings(result.forYou, 3), skip: strings(result.skip, 2),
      note: typeof result.note === "string" ? result.note.slice(0, 240) : "",
    };
  } catch {
    return { season: month, colors: [], trends: [], forYou: [], skip: [],
      note: "Trend service is unavailable right now." };
  }
}
