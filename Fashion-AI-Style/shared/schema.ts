import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: text("id").primaryKey(), // Firebase UID
  name: text("name").notNull(),
  email: text("email").notNull(),
  password: text("password"), // Optional because of Google auth
  preferences: text("preferences"), // JSON string: { colors: [], style: "", dislikes: [], etc. }
  isVerified: boolean("is_verified").default(false),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const results = pgTable("results", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  styleType: text("style_type").notNull(),
  colors: text("colors").array().notNull(), 
  recommendations: text("recommendations").array().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const quizSubmissions = pgTable("quiz_submissions", {
  id: serial("id").primaryKey(),
  gender: text("gender").notNull(),
  age: text("age").notNull(),
  timeSpent: text("time_spent").notNull(),
  styleDesc: text("style_desc").notNull(),
  colors: text("colors").notNull(),
  priority: text("priority").notNull(),
  shoppingFrequency: text("shopping_frequency").notNull(),
  suggestions: text("suggestions").notNull(),
  // New 12 Pro questions
  garmentPreference: text("garment_preference"),
  outfitFavorite: text("outfit_favorite"),
  boldColors: text("bold_colors"),
  budget: text("budget"),
  lifestylePrimary: text("lifestyle_primary"),
  personalityType: text("personality_type"),
  fashionGoal: text("fashion_goal"),
  accessoryUsage: text("accessory_usage"),
  footwearChoice: text("footwear_choice"),
  trendInfluence: text("trend_influence"),
  materialPreference: text("material_preference"),
  idealFit: text("ideal_fit"),
  
  calculatedResult: text("calculated_result").notNull(),
  email: text("email"),
  userFeedback: text("user_feedback"), // 'like' | 'dislike'
  createdAt: timestamp("created_at").defaultNow(),
});

export const sellers = pgTable("sellers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  storeName: text("store_name").notNull(),
  logoUrl: text("logo_url"),
  paymentInfo: text("payment_info"),
  notifications: boolean("notifications").default(true),
  stripeAccountId: text("stripe_account_id"),
  stripeOnboardingComplete: boolean("stripe_onboarding_complete").default(false),
  tier: text("tier").notNull().default("free"), // 'free' | 'pro' | 'premium'
  trialUsed: boolean("trial_used").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id").notNull(),
  stripeSubscriptionId: text("stripe_subscription_id"),
  stripeCustomerId: text("stripe_customer_id"),
  plan: text("plan").notNull(), // 'free' | 'pro' | 'premium'
  status: text("status").notNull().default("incomplete"), // 'active' | 'past_due' | 'canceled' | 'incomplete'
  currentPeriodEnd: timestamp("current_period_end"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const sellerProducts = pgTable("seller_products", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id").notNull(),
  name: text("name").notNull(),
  price: text("price").notNull(),
  style: text("style").notNull(),
  colors: text("colors").array().notNull().default(sql`'{}'`),
  imageUrl: text("image_url"),
  affiliateUrl: text("affiliate_url").notNull(),
  featured: boolean("featured").notNull().default(false),
  status: text("status").notNull().default("active"), // 'active' | 'pending' | 'rejected'
  clicks: integer("clicks").notNull().default(0),
  conversions: integer("conversions").notNull().default(0),
  score: integer("score").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const sellerAnalytics = pgTable("seller_analytics", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id").notNull(),
  productId: integer("product_id").notNull(),
  clicks: integer("clicks").default(0).notNull(),
  conversions: integer("conversions").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const sellerOrders = pgTable("seller_orders", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id").notNull(),
  productId: integer("product_id").notNull(),
  amount: text("amount").notNull(), // Price at time of purchase
  commission: text("commission").notNull(), // The 10% platform fee
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  content: text("content").notNull(),
  image: text("image"),
  author: text("author").notNull().default("GenFashion AI"),
  styleCategory: text("style_category"), // Links to AI Style Categories
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const experiments = pgTable("experiments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  variantA: text("variant_a").notNull(),
  variantB: text("variant_b").notNull(),
  description: text("description"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const experimentResults = pgTable("experiment_results", {
  id: serial("id").primaryKey(),
  experimentId: integer("experiment_id").notNull(),
  variant: text("variant").notNull(), // 'A' or 'B'
  action: text("action").notNull(), // 'view', 'click'
  userId: text("user_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const aiInsights = pgTable("ai_insights", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // 'style', 'product', 'behavior'
  insight: text("insight").notNull(),
  recommendation: text("recommendation").notNull(),
  confidence: text("confidence").notNull(), // e.g. "0.94"
  metadata: text("metadata"), // JSON string for additional data
  createdAt: timestamp("created_at").defaultNow(),
});

export const aiPredictions = pgTable("ai_predictions", {
  id: serial("id").primaryKey(),
  targetType: text("target_type").notNull(), // 'product', 'style', 'user'
  prediction: text("prediction").notNull(),
  probability: text("probability").notNull(), // e.g. "0.85"
  timeframe: text("timeframe").notNull(), // '7d', '30d'
  metadata: text("metadata"), // JSON string
  createdAt: timestamp("created_at").defaultNow(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  userId: text("user_id"), 
  eventType: text("event_type").notNull(), // 'view_product', 'click_product', 'start_test', etc.
  productId: integer("product_id"),
  metadata: text("metadata"), // Additional JSON context
  timestamp: timestamp("timestamp").defaultNow(),
});

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  category: text("category").notNull(), // 'general', 'affiliate', 'ai', 'marketing'
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  role: text("role").notNull(), // 'user' | 'assistant'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({ id: true, createdAt: true });
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

export const savedDesigns = pgTable("saved_designs", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  prompt: text("prompt").notNull(),
  imageUrl: text("image_url").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});


export const insertUserSchema = createInsertSchema(users);
export const insertResultSchema = createInsertSchema(results).omit({ id: true, createdAt: true });
export const insertQuizSchema = createInsertSchema(quizSubmissions).omit({ 
  id: true, 
  createdAt: true,
  calculatedResult: true 
});
export const insertSellerSchema = createInsertSchema(sellers).omit({ id: true, createdAt: true });
export const insertSellerProductSchema = createInsertSchema(sellerProducts).omit({ id: true, createdAt: true });
export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({ id: true, createdAt: true });
export const insertExperimentSchema = createInsertSchema(experiments).omit({ id: true, createdAt: true });
export const insertExperimentResultSchema = createInsertSchema(experimentResults).omit({ id: true, createdAt: true });
export const insertAIInsightSchema = createInsertSchema(aiInsights).omit({ id: true, createdAt: true });
export const insertAIPredictionSchema = createInsertSchema(aiPredictions).omit({ id: true, createdAt: true });
export const insertEventSchema = createInsertSchema(events).omit({ id: true, timestamp: true });
export const insertSellerAnalyticsSchema = createInsertSchema(sellerAnalytics);
export const insertSellerOrdersSchema = createInsertSchema(sellerOrders);
export const insertPostSchema = createInsertSchema(posts).omit({ id: true, createdAt: true });
export const insertSettingSchema = createInsertSchema(settings).omit({ id: true, updatedAt: true });
export const insertSavedDesignSchema = createInsertSchema(savedDesigns).omit({ id: true, createdAt: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Result = typeof results.$inferSelect;
export type InsertResult = z.infer<typeof insertResultSchema>;
export type QuizSubmission = typeof quizSubmissions.$inferSelect;
export type InsertQuiz = z.infer<typeof insertQuizSchema>;
export type Seller = typeof sellers.$inferSelect;
export type SellerProduct = typeof sellerProducts.$inferSelect;
export type SellerAnalytics = typeof sellerAnalytics.$inferSelect;
export type SellerOrder = typeof sellerOrders.$inferSelect;
export type InsertSellerOrder = z.infer<typeof insertSellerOrdersSchema>;
export type Post = typeof posts.$inferSelect;
export type InsertPost = z.infer<typeof insertPostSchema>;
export type Experiment = typeof experiments.$inferSelect;
export type ExperimentResult = typeof experimentResults.$inferSelect;
export type AIInsight = typeof aiInsights.$inferSelect;
export type InsertAIInsight = z.infer<typeof insertAIInsightSchema>;
export type AIPrediction = typeof aiPredictions.$inferSelect;
export type InsertAIPrediction = z.infer<typeof insertAIPredictionSchema>;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Setting = typeof settings.$inferSelect;
export type InsertSetting = z.infer<typeof insertSettingSchema>;
export type SavedDesign = typeof savedDesigns.$inferSelect;
export type InsertSavedDesign = z.infer<typeof insertSavedDesignSchema>;

export type SubmitQuizRequest = InsertQuiz;
export type SubmitQuizResponse = QuizSubmission;
