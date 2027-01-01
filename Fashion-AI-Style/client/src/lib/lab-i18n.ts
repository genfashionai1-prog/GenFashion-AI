import { coreEn, coreFr, coreAr } from "./lab-copy-core";
import { aboutEn, aboutFr, aboutAr } from "./lab-copy-about";
import { toolsEn, toolsFr, toolsAr } from "./lab-copy-tools";
import { moreEn, moreFr, moreAr } from "./lab-copy-more";

export type LabLang = "en" | "fr" | "ar";

const en = { ...coreEn, ...aboutEn, ...toolsEn, ...moreEn };
const fr = { ...coreFr, ...aboutFr, ...toolsFr, ...moreFr };
const ar = { ...coreAr, ...aboutAr, ...toolsAr, ...moreAr };

export type LabCopy = typeof en;

export function resolveLabLang(language: string): LabLang {
  if (language === "francais") return "fr";
  if (language === "arabic") return "ar";
  return "en";
}

export function getLabCopy(language: string): LabCopy {
  const lang = resolveLabLang(language);
  if (lang === "fr") return fr;
  if (lang === "ar") return ar;
  return en;
}

export function isRtl(language: string): boolean {
  return language === "arabic";
}
