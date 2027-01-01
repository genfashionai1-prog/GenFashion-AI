import type { ExperienceProfile } from "../../../shared/style-discovery";

export type StyleSignals = { primaryStyle: string; styles: string[]; colors: string[]; fits: string[]; occasion: string | null;
  budgetAmount: number | null; budgetCurrency: "USD" | "MAD" | null; profileUsed: boolean };
const occasions = ["Daily Wear", "Work", "University", "Sports", "Special Occasions", "Travel"] as const;

export function analyzeStyleRequest(profile: ExperienceProfile, message: string): StyleSignals {
  const lower = message.toLowerCase();
  const occasion = occasions.find(item => {
    const key = item.toLowerCase();
    return lower.includes(key) || (key === "work" && /office|business|job/.test(lower)) ||
      (key === "daily wear" && /everyday|daily|casual/.test(lower)) || (key === "special occasions" && /event|wedding|party/.test(lower));
  }) || ([
    ["Work", /للعمل|العمل|مكتب/], ["University", /جامعة|جامعي/], ["Sports", /رياضة|رياضي/],
    ["Travel", /سفر|رحلة/], ["Daily Wear", /يومي|كل يوم/], ["Special Occasions", /مناسبة|حفل|زفاف/],
  ] as const).find(([, pattern]) => pattern.test(message))?.[0] || profile.occasions[0] || null;
  const budgetMatch = lower.match(/(?:under|below|max(?:imum)?|budget(?: of)?|less than)\s*(?:mad\s*)?([\d,]+(?:\.\d+)?)\s*(mad|dh|dhs|dirham(?:s)?|usd|\$)?|([\d,]+(?:\.\d+)?)\s*(mad|dh|dhs|dirham(?:s)?|usd|\$)/i);
  const arabicBudgetMatch = message.match(/(?:ميزانية|بميزانية|أقل\s*من|اقل\s*من|حد\s*أقصى)\s*([\d,٠-٩]+(?:\.\d+)?)\s*(درهم|درهما|درهمًا|د\.م|mad)?/i);
  const amountText = budgetMatch?.[1] || budgetMatch?.[3] || arabicBudgetMatch?.[1]?.replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const currencyText = (budgetMatch?.[2] || budgetMatch?.[4] || arabicBudgetMatch?.[2] || "").toLowerCase();
  const budgetAmount = amountText ? Number(amountText.replaceAll(",", "")) : null;
  const budgetCurrency: StyleSignals["budgetCurrency"] = /mad|dh|dirham/.test(currencyText) ? "MAD" :
    /usd|\$/.test(currencyText) ? "USD" : amountText ? "USD" : null;
  return { primaryStyle: profile.styles[0] || "Personal style", styles: profile.styles.slice(0, 5),
    colors: profile.colors.slice(0, 8), fits: profile.fits.slice(0, 5), occasion,
    budgetAmount: Number.isFinite(budgetAmount) ? budgetAmount : null, budgetCurrency,
    profileUsed: profile.personalization === true };
}
