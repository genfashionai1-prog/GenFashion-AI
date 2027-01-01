import { marketplaceCatalog } from "./marketplace-catalog";
import { registerExperienceRoutes } from "./experience";
import { registerMarketplaceService, liveProducts } from "./marketplace-service";
import { registerSocialRoutes } from "./social";
import { registerAiCoreRoutes } from "./ai/routes";
import { registerDesignRoutes } from "./design-routes";
import { registerLabRoutes } from "./lab-routes";
import { deleteAnyDesign, listAllDesigns } from "./designs-service";
import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { requireAuth, requireAdmin } from "./lib/auth-middleware";
import { getAllFirestoreUsers, deleteFirestoreUser, getFirestoreStats } from "./lib/firebase-admin";
import { initFirebase } from "./lib/firebase-admin";
import { getFirestore } from "firebase-admin/firestore";

function calculateStyle(answers: {
  timeSpent: string;
  styleDesc: string;
  colors: string;
  priority: string;
  shoppingFrequency: string;
  garmentPreference?: string | null;
  outfitFavorite?: string | null;
  boldColors?: string | null;
  budget?: string | null;
  lifestylePrimary?: string | null;
  personalityType?: string | null;
  fashionGoal?: string | null;
  accessoryUsage?: string | null;
  footwearChoice?: string | null;
  trendInfluence?: string | null;
  materialPreference?: string | null;
  idealFit?: string | null;
}): string {
  let minimalScore = 0;
  let urbanScore = 0;
  let classicScore = 0;
  let casualScore = 0;
  let boldScore = 0;
  let executiveScore = 0;

  if (answers.timeSpent === "University") casualScore += 2;
  if (answers.timeSpent === "Work") {
    minimalScore += 1;
    executiveScore += 2;
  }
  if (answers.timeSpent === "Social outings") {
    urbanScore += 2;
    boldScore += 1;
  }
  if (answers.timeSpent === "Formal events") {
    classicScore += 2;
    executiveScore += 1;
  }

  if (answers.styleDesc === "Simple") {
    minimalScore += 2;
    casualScore += 1;
  }
  if (answers.styleDesc === "Sporty") {
    casualScore += 2;
    urbanScore += 1;
  }
  if (answers.styleDesc === "Classic") {
    classicScore += 2;
    executiveScore += 1;
  }
  if (answers.styleDesc === "Bold") {
    boldScore += 2;
    urbanScore += 1;
  }

  if (answers.colors === "Dark") {
    minimalScore += 1;
    executiveScore += 1;
  }
  if (answers.colors === "Light") casualScore += 1;
  if (answers.colors === "Neutral") {
    minimalScore += 2;
    classicScore += 1;
  }
  if (answers.colors === "Colorful") {
    boldScore += 2;
    urbanScore += 1;
  }

  if (answers.priority === "Comfort") casualScore += 2;
  if (answers.priority === "Elegance") {
    executiveScore += 2;
    classicScore += 1;
  }
  if (answers.priority === "Standing out") {
    boldScore += 2;
    urbanScore += 1;
  }
  if (answers.priority === "Price") casualScore += 1;

  if (answers.shoppingFrequency === "Monthly") {
    urbanScore += 1;
    boldScore += 1;
  }
  if (answers.shoppingFrequency === "Every 3 months") minimalScore += 1;
  if (answers.shoppingFrequency === "Rarely") {
    casualScore += 2;
    executiveScore += 1;
  }

  if (answers.garmentPreference === "oversized") urbanScore += 2;
  if (answers.garmentPreference === "slim") {
    executiveScore += 2;
    minimalScore += 1;
  }
  if (answers.garmentPreference === "regular") casualScore += 2;

  if (answers.outfitFavorite === "hoodie") {
    urbanScore += 2;
    casualScore += 1;
  }
  if (answers.outfitFavorite === "suit") executiveScore += 3;
  if (answers.outfitFavorite === "joggers") casualScore += 2;
  if (answers.outfitFavorite === "knitwear") {
    minimalScore += 1;
    classicScore += 1;
  }

  if (answers.boldColors === "yes") {
    boldScore += 3;
    urbanScore += 1;
  }
  if (answers.boldColors === "no") {
    executiveScore += 2;
    minimalScore += 1;
  }

  if (answers.budget === "low") casualScore += 1;
  if (answers.budget === "medium") minimalScore += 1;
  if (answers.budget === "high") {
    executiveScore += 3;
    classicScore += 1;
  }

  if (answers.lifestylePrimary === "street") urbanScore += 2;
  if (answers.lifestylePrimary === "office") executiveScore += 3;
  if (answers.lifestylePrimary === "gym") casualScore += 2;
  if (answers.lifestylePrimary === "home") casualScore += 2;

  if (answers.personalityType === "bold") {
    boldScore += 3;
    executiveScore += 1;
  }
  if (answers.personalityType === "calm") {
    minimalScore += 2;
    executiveScore += 1;
  }
  if (answers.personalityType === "energetic") urbanScore += 2;
  if (answers.personalityType === "minimal") minimalScore += 3;

  if (answers.fashionGoal === "confidence") {
    boldScore += 2;
    executiveScore += 1;
  }
  if (answers.fashionGoal === "professionalism") executiveScore += 4;
  if (answers.fashionGoal === "expression") {
    boldScore += 2;
    urbanScore += 1;
  }
  if (answers.fashionGoal === "ease") casualScore += 2;

  if (answers.accessoryUsage === "none") minimalScore += 2;
  if (answers.accessoryUsage === "minimal") {
    classicScore += 1;
    executiveScore += 1;
  }
  if (answers.accessoryUsage === "heavy") {
    boldScore += 2;
    urbanScore += 1;
  }

  if (answers.footwearChoice === "sneakers") {
    casualScore += 2;
    urbanScore += 1;
  }
  if (answers.footwearChoice === "boots") {
    boldScore += 1;
    classicScore += 1;
  }
  if (answers.footwearChoice === "loafers") {
    executiveScore += 2;
    classicScore += 1;
  }
  if (answers.footwearChoice === "sandals") casualScore += 2;

  if (answers.trendInfluence === "high") {
    boldScore += 2;
    urbanScore += 1;
  }
  if (answers.trendInfluence === "low") minimalScore += 1;
  if (answers.trendInfluence === "classic") {
    executiveScore += 2;
    classicScore += 1;
  }

  if (answers.materialPreference === "natural") {
    minimalScore += 1;
    casualScore += 1;
  }
  if (answers.materialPreference === "tech") urbanScore += 2;
  if (answers.materialPreference === "luxury") {
    executiveScore += 3;
    classicScore += 1;
  }

  if (answers.idealFit === "baggy") {
    urbanScore += 2;
    casualScore += 1;
  }
  if (answers.idealFit === "tailored") executiveScore += 3;
  if (answers.idealFit === "athletic") casualScore += 1;
  if (answers.idealFit === "drape") {
    minimalScore += 1;
    boldScore += 1;
  }

  const scores = [
    { style: "Minimal Smart", score: minimalScore },
    { style: "Urban Street", score: urbanScore },
    { style: "Elegant Classic", score: classicScore },
    { style: "Casual Comfort", score: casualScore },
    { style: "Bold Trendsetter", score: boldScore },
    { style: "Executive Professional", score: executiveScore },
  ];

  scores.sort((a, b) => b.score - a.score);
  return scores[0].style;
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  registerSocialRoutes(app);
  registerAiCoreRoutes(app);
  registerExperienceRoutes(app);
  registerMarketplaceService(app);
  registerDesignRoutes(app);
  registerLabRoutes(app);
  // Legacy endpoints accept userId for compatibility. Bind it to the verified identity.
  app.use(["/api/results", "/api/chat", "/api/recommendation/personalized"], requireAuth, (req, res, next) => {
    const supplied = req.method === "GET" ? req.query.userId : req.body?.userId;
    if (supplied !== req.firebaseUser!.uid) return res.sendStatus(403);
    next();
  });
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post(api.quiz.submit.path, async (req, res) => {
    try {
      const input = api.quiz.submit.input.parse(req.body);
      const calculatedResult = calculateStyle(input);
      const submission = await storage.createQuizSubmission({
        ...input,
        calculatedResult,
        email: input.email || null,
      });

      res.status(201).json(submission);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: error.errors[0].message,
          field: error.errors[0].path.join("."),
        });
      }

      console.error("Quiz submission error", error);
      res.status(500).json({ message: "Unable to save quiz submission" });
    }
  });

  // Password authentication is handled by Firebase Auth.
  app.post("/api/auth/register", (_req, res) => res.status(410).json({ error: "Use Firebase Auth" }));

  app.post("/api/auth/profile", requireAuth, async (req, res) => {
    const identity = req.firebaseUser!;
    if (!identity.email) return res.status(400).json({ error: "Email required" });
    try {
      initFirebase();
      const store = getFirestore(), ref = store.collection("users").doc(identity.uid);
      const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 80) : "";
      await store.runTransaction(async tx => {
        const existing = await tx.get(ref);
        const data = existing.data();
        tx.set(ref, {
          email: identity.email, isVerified: true,
          ...(!data?.name ? { name: name || identity.email.split("@")[0] } : {}),
          ...(!existing.exists ? { createdAt: new Date() } : {})
        }, { merge: true });
      });
      const experience = await store.collection("style_profiles").doc(identity.uid).get();
      return res.json({ success: true, needsOnboarding: experience.data()?.onboardingCompleted !== true });
    } catch (err) {
      const code = (err as { code?: string | number }).code;
      const message = String((err as { message?: string }).message || "");
      const safeCode = typeof code === "number" || typeof code === "string" && /^[a-z0-9/_-]+$/i.test(code) ? String(code) : "unknown";
      console.error("[Profile sync] Firestore unavailable", safeCode);
      const apiDisabled = /firestore\.googleapis\.com|has not been used in project|is disabled/i.test(message);
      const missingIam = !apiDisabled && (code === 7 || code === "7" || code === "PERMISSION_DENIED");
      return res.status(503).json({
        error: apiDisabled
          ? "Cloud Firestore API is disabled for this project"
          : missingIam ? "Firebase Firestore permission is missing" : "Profile sync unavailable",
        code: apiDisabled
          ? "firestore_api_disabled"
          : missingIam ? "firestore_permission_required" : "profile_service_unavailable"
      });
    }
  });

  app.post("/api/auth/login", (_req, res) => res.status(410).json({ error: "Use Firebase Auth" }));

  app.get("/api/users/:id", requireAuth, async (req, res) => {
    const uid = req.firebaseUser!.uid;
    if (req.params.id !== uid) return res.sendStatus(403);
    const user = await storage.getUser(uid);
    if (!user) return res.status(404).json({ error: "Profile not found" });
    return res.json({ id: uid, name: user.name, email: user.email, preferences: user.preferences, isVerified: user.isVerified });
  });

  app.patch("/api/users/:id/preferences", requireAuth, async (req, res) => {
    const uid = req.firebaseUser!.uid;
    if (req.params.id !== uid) return res.sendStatus(403);
    const theme = req.body?.theme;
    if (theme !== "dark" && theme !== "light") return res.status(400).json({ error: "Invalid theme" });
    const user = await storage.getUser(uid);
    if (!user) return res.status(404).json({ error: "Profile not found" });
    let prefs: Record<string, unknown> = {};
    try { prefs = typeof user.preferences === "string" ? JSON.parse(user.preferences) : user.preferences || {}; } catch { }
    const preferences = JSON.stringify({ ...prefs, theme });
    await storage.createOrUpdateUser({ ...user, preferences });
    return res.json({ preferences });
  });

  app.get("/api/results", async (req, res) => {
    const userId = req.query.userId as string | undefined;
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }
    const results = await storage.getResultsByUserId(userId);
    res.json(results);
  });

  app.post("/api/results", async (req, res) => {
    const userId = req.body.userId as string | undefined;
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }

    const result = await storage.createResult({
      userId,
      styleType: req.body.styleType || "unknown",
      colors: req.body.colors || [],
      recommendations: req.body.recommendations || [],
    } as any);

    res.status(201).json(result);
  });

  app.get("/api/products", (_req, res) => {
    res.json([
      { id: 1, name: "Signature blazer", style: "Executive Professional", price: 129 },
      { id: 2, name: "Urban jacket", style: "Urban Street", price: 89 },
    ]);
  });

  app.post("/api/recommendation", (req, res) => {
    const style = (req.body?.style as string) || "casual";
    res.json([
      { id: 1, name: `${style} essentials`, style, price: 79 },
      { id: 2, name: `${style} capsule`, style, price: 99 },
    ]);
  });

  app.post("/api/analytics/save", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/admin/stats", requireAdmin, async (_req, res) => {
    const stats = await storage.getAdvancedAnalytics();
    res.json(stats);
  });

  app.post("/api/chat", async (req, res) => {
    const { userId, message } = req.body as { userId?: string; message?: string };
    if (!userId || !message) {
      return res.status(400).json({ message: "userId and message are required" });
    }

    // Save user message
    await storage.saveChatMessage({ userId, role: "user", content: message });

    // Mock AI Logic based on user's saved designs
    const savedDesigns = await storage.getSavedDesignsByUserId(userId);
    let aiResponse = "I'm here to help you elevate your style! ";

    if (savedDesigns.length > 0) {
      const recentPrompts = savedDesigns.slice(-2).map(d => d.prompt).join(" and ");
      aiResponse += `I see you've recently been interested in: ${recentPrompts}. Based on that, I'd recommend mixing those vibes with some classic tailored pieces to balance the look. What specific occasion are you dressing for today?`;
    } else {
      aiResponse += "It looks like you haven't saved any designs yet. Tell me a bit about what you usually wear, or try generating some ideas in the AI Styling Lab!";
    }

    // Save AI response
    const aiMsg = await storage.saveChatMessage({ userId, role: "assistant", content: aiResponse });

    res.json(aiMsg);
  });

  app.get("/api/chat", async (req, res) => {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ message: "userId query parameter is required" });
    }
    const messages = await storage.getChatMessages(userId);
    res.json(messages);
  });

  app.get("/api/recommendation/personalized", async (req, res) => {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ message: "userId query parameter is required" });
    }

    const savedDesigns = await storage.getSavedDesignsByUserId(userId);

    // Mock recommendations matching user style
    let styleTheme = "Casual Comfort";
    if (savedDesigns.some(d => d.prompt.toLowerCase().includes("street") || d.prompt.toLowerCase().includes("neon") || d.prompt.toLowerCase().includes("urban"))) {
      styleTheme = "Urban Street";
    } else if (savedDesigns.some(d => d.prompt.toLowerCase().includes("minimal") || d.prompt.toLowerCase().includes("clean"))) {
      styleTheme = "Minimal Smart";
    } else if (savedDesigns.some(d => d.prompt.toLowerCase().includes("elegant") || d.prompt.toLowerCase().includes("suit"))) {
      styleTheme = "Elegant Classic";
    }

    const outfits = [
      { id: 1, name: `${styleTheme} Signature Jacket`, style: styleTheme, price: 129, image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500" },
      { id: 2, name: `${styleTheme} Essential Pants`, style: styleTheme, price: 89, image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=500" },
      { id: 3, name: `${styleTheme} Core T-Shirt`, style: styleTheme, price: 45, image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500" },
      { id: 4, name: `${styleTheme} Layering Piece`, style: styleTheme, price: 110, image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=500" },
    ];

    res.json({ styleTheme, outfits });
  });

  // ==================== MARKETPLACE API ====================
  app.get("/api/marketplace/products", async (req, res) => {
    const mockProducts = marketplaceCatalog;
    const styleQuery = typeof req.query.style === "string" ? req.query.style : "";

    let results: any[] = [...mockProducts];
    try { results.push(...await liveProducts()); } catch { /* Demo catalog remains available. */ }
    if (styleQuery) {
      results = results.filter(p => p.style.toLowerCase().includes(styleQuery.toLowerCase()));
    }

    res.json({ success: true, count: results.length, products: results });
  });

  // ==================== ADMIN API ====================
  // All admin routes use Firebase Admin SDK for token verification + Firestore role check.
  // The old x-user-role header approach has been removed for security.

  app.get("/api/admin/overview", requireAdmin, async (_req, res) => {
    try {
      initFirebase();
      const store = getFirestore();
      const [users, sellers, reports, orders, feedback] = await Promise.all([
        store.collection("users").count().get(),
        store.collection("seller_stores").where("verificationStatus", "==", "pending").count().get(),
        store.collection("social_reports").where("status", "==", "pending").count().get(),
        store.collection("market_orders").count().get(),
        store.collection("beta_feedback").orderBy("createdAt", "desc").limit(20).get(),
      ]);
      return res.json({
        users: users.data().count, pendingSellers: sellers.data().count, pendingReports: reports.data().count,
        orders: orders.data().count, feedback: feedback.docs.map(d => ({
          id: d.id, area: d.data().area,
          rating: d.data().rating, message: String(d.data().message || "").slice(0, 1000)
        }))
      });
    } catch { return res.status(503).json({ error: "Overview unavailable" }); }
  });
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const users = await getAllFirestoreUsers();
      res.json(users.map(u => ({ ...u, role: u.id === req.firebaseUser!.uid ? "admin" : "user" })));
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch users", details: err.message });
    }
  });

  app.post("/api/admin/users/sync", requireAdmin, (_req, res) => res.status(410).json({ error: "Profile sync is managed by the server" }));
  app.patch("/api/admin/users/:id/role", requireAdmin, (_req, res) => res.status(403).json({ error: "Use the platform admin provisioning script" }));

  app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
    const id = req.params.id;
    if (typeof id !== "string") return res.sendStatus(400);
    if (id === req.firebaseUser!.uid) return res.status(403).json({ error: "Cannot delete the administrator account" });
    try {
      await deleteFirestoreUser(id);
      await storage.deleteUser(id).catch(() => null);
      return res.json({ success: true });
    } catch { return res.status(503).json({ error: "Could not delete user" }); }
  });

  app.get("/api/admin/designs", requireAdmin, async (_req, res) => {
    const designs = await listAllDesigns();
    res.json(designs);
  });

  app.delete("/api/admin/designs/:id", requireAdmin, async (req, res) => {
    const id = req.params.id;
    if (typeof id !== "string" || !id) return res.sendStatus(400);
    const deleted = await deleteAnyDesign(id);
    if (!deleted) return res.status(503).json({ error: "Could not delete design" });
    res.json({ id, deleted: true });
  });

  app.get("/api/admin/stats", requireAdmin, async (req, res) => {
    try {
      const firestoreStats = await getFirestoreStats().catch(() => null);
      if (firestoreStats) {
        res.json(firestoreStats);
      } else {
        const stats = await storage.getAdvancedAnalytics();
        res.json(stats);
      }
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch stats", details: err.message });
    }
  });

  app.get("/api/admin/chats", requireAdmin, async (_req, res) => {
    const chats = await storage.getAllChatMessages();
    res.json(chats);
  });

  return httpServer;
}


