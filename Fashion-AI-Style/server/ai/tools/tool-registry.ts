import type { ExperienceProfile } from "../../../shared/style-discovery";
import { loadUserStyleMemory } from "../memory/user-style-memory";
import { searchCatalog } from "./catalog-search";

// Agents receive these narrow tools instead of direct Firestore or Marketplace access.
export const fashionTools = {
  get_user_style_profile: (uid: string) => loadUserStyleMemory(uid),
  search_catalog: (profile: ExperienceProfile, query: string, budgetUsd: number | null, limit = 6) =>
    searchCatalog(profile, query, budgetUsd, limit),
};
