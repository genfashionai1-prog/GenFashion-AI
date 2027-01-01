export const FASHION_COMMUNITIES = [
  { id: "streetwear", name: "Streetwear", description: "Sneakers, layers and everyday street style." },
  { id: "minimalism", name: "Minimalism", description: "Clean silhouettes and capsule wardrobes." },
  { id: "vintage", name: "Vintage", description: "Archive finds and secondhand fashion." },
  { id: "formal", name: "Modern Formal", description: "Tailoring and occasion dressing." },
  { id: "creative", name: "Creative Style", description: "Experimental looks and bold ideas." },
  { id: "sustainable", name: "Sustainable Fashion", description: "Repair, reuse and thoughtful shopping." },
] as const;
export const communityExists = (id: unknown): id is string =>
  typeof id === "string" && FASHION_COMMUNITIES.some(c => c.id === id);
