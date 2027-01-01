import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import fs from "fs";
import path from "path";

// Modular API handlers
import authRegister from "./api/auth/register";
import authLogin from "./api/auth/login";
import styleTestHandler from "./api/style-test/index";
import resultsHandler from "./api/results/index";
import productsHandler from "./api/products/index";
import sellerAddProduct from "./api/seller/add-product";
import analyticsSave from "./api/analytics/save";
import recommendationHandler from "./api/recommendation";
import * as admin from "./api/admin/index";
import * as seller from "./api/seller/index";
import * as analytics from "./api/analytics/index";
import * as experiments from "./api/admin/experiments";
import * as insights from "./api/admin/insights";
import { getAIAnalytics } from "./api/admin/analytics-llm";
import * as track from "./api/track";
import * as adminSettings from "./api/admin/settings";
import * as blog from "./api/blog/index";
import tryOnHandler from "./api/tryon/index";
import chatHandler from "./api/chat/index";
import recommendationRouter from "./api/recommendation";
import * as tryOn from "./api/tryon";
import stripeRouter from "./api/stripe";
import { analyzeStyleWithLLM, analyzeOutfitVision } from "./ai/openai";
import { upload } from "./lib/multer";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Register Stripe Routes
  app.use("/api/stripe", stripeRouter);

  function calculateStyle(answers: any): string {
    // Scoring logic based on question responses
    let minimalScore = 0;
    let urbanScore = 0;
    let classicScore = 0;
    let casualScore = 0;
    let boldScore = 0;
    let executiveScore = 0;

    // Existing questions (Q1-Q8)
    if (answers.timeSpent === "University") casualScore += 2;
    if (answers.timeSpent === "Work") { minimalScore += 1; executiveScore += 2; }
    if (answers.timeSpent === "Social outings") { urbanScore += 2; boldScore += 1; }
    if (answers.timeSpent === "Formal events") { classicScore += 2; executiveScore += 1; }

    if (answers.styleDesc === "Simple") { minimalScore += 2; casualScore += 1; }
    if (answers.styleDesc === "Sporty") { casualScore += 2; urbanScore += 1; }
    if (answers.styleDesc === "Classic") { classicScore += 2; executiveScore += 1; }
    if (answers.styleDesc === "Bold") { boldScore += 2; urbanScore += 1; }

    if (answers.colors === "Dark") { minimalScore += 1; executiveScore += 1; }
    if (answers.colors === "Light") { casualScore += 1; }
    if (answers.colors === "Neutral") { minimalScore += 2; classicScore += 1; }
    if (answers.colors === "Colorful") { boldScore += 2; urbanScore += 1; }

    if (answers.priority === "Comfort") casualScore += 2;
    if (answers.priority === "Elegance") { executiveScore += 2; classicScore += 1; }
    if (answers.priority === "Standing out") { boldScore += 2; urbanScore += 1; }
    if (answers.priority === "Price") casualScore += 1;

    if (answers.shoppingFrequency === "Monthly") { urbanScore += 1; boldScore += 1; }
    if (answers.shoppingFrequency === "Every 3 months") minimalScore += 1;
    if (answers.shoppingFrequency === "Rarely") { casualScore += 2; executiveScore += 1; }

    // New Professional Questions (Q9-Q20)
    if (answers.garmentPreference === "oversized") urbanScore += 2;
    if (answers.garmentPreference === "slim") { executiveScore += 2; minimalScore += 1; }
    if (answers.garmentPreference === "regular") casualScore += 2;

    if (answers.outfitFavorite === "hoodie") { urbanScore += 2; casualScore += 1; }
    if (answers.outfitFavorite === "suit") executiveScore += 3;
    if (answers.outfitFavorite === "joggers") casualScore += 2;
    if (answers.outfitFavorite === "knitwear") { minimalScore += 1; classicScore += 1; }

    if (answers.boldColors === "yes") { boldScore += 3; urbanScore += 1; }
    if (answers.boldColors === "no") { executiveScore += 2; minimalScore += 1; }

    if (answers.budget === "low") casualScore += 1;
    if (answers.budget === "medium") minimalScore += 1;
    if (answers.budget === "high") { executiveScore += 3; classicScore += 1; }

    if (answers.lifestylePrimary === "street") urbanScore += 2;
    if (answers.lifestylePrimary === "office") executiveScore += 3;
    if (answers.lifestylePrimary === "gym") casualScore += 2;
    if (answers.lifestylePrimary === "home") casualScore += 2;

    if (answers.personalityType === "bold") { boldScore += 3; executiveScore += 1; }
    if (answers.personalityType === "calm") { minimalScore += 2; executiveScore += 1; }
    if (answers.personalityType === "energetic") { urbanScore += 2; }
    if (answers.personalityType === "minimal") minimalScore += 3;

    if (answers.fashionGoal === "confidence") { boldScore += 2; executiveScore += 1; }
    if (answers.fashionGoal === "professionalism") executiveScore += 4;
    if (answers.fashionGoal === "expression") { boldScore += 2; urbanScore += 1; }
    if (answers.fashionGoal === "ease") casualScore += 2;

    if (answers.accessoryUsage === "none") minimalScore += 2;
    if (answers.accessoryUsage === "minimal") { classicScore += 1; executiveScore += 1; }
    if (answers.accessoryUsage === "heavy") { boldScore += 2; urbanScore += 1; }

    if (answers.footwearChoice === "sneakers") { casualScore += 2; urbanScore += 1; }
    if (answers.footwearChoice === "boots") { boldScore += 1; classicScore += 1; }
    if (answers.footwearChoice === "loafers") { executiveScore += 2; classicScore += 1; }
    if (answers.footwearChoice === "sandals") casualScore += 2;

    if (answers.trendInfluence === "high") { boldScore += 2; urbanScore += 1; }
    if (answers.trendInfluence === "low") { minimalScore += 1; }
    if (answers.trendInfluence === "classic") { executiveScore += 2; classicScore += 1; }

    if (answers.materialPreference === "natural") { minimalScore += 1; casualScore += 1; }
    if (answers.materialPreference === "tech") urbanScore += 2;
    if (answers.materialPreference === "luxury") { executiveScore += 3; classicScore += 1; }

    if (answers.idealFit === "baggy") { urbanScore += 2; casualScore += 1; }
    if (answers.idealFit === "tailored") executiveScore += 3;
    if (answers.idealFit === "athletic") casualScore += 1;
    if (answers.idealFit === "drape") { minimalScore += 1; boldScore += 1; }

    const scores = [
      { style: "Minimal Smart", score: minimalScore },
      { style: "Urban Street", score: urbanScore },
      { style: "Elegant Classic", score: classicScore },
      { style: "Casual Comfort", score: casualScore },
      { style: "Bold Trendsetter", score: boldScore },
      { style: "Executive Professional", score: executiveScore }
    ];

    scores.sort((a, b) => b.score - a.score);
    return scores[0].style;
  }

  app.post(api.quiz.submit.path, async (req, res) => {
    const logPath = "C:\\Users\\NeuradeepAI\\Desktop\\GenFashion AI\\GenFashion AI\\debug.log";
    fs.appendFileSync(logPath, `[${new Date().toISOString()}] ENTERING /api/quiz\n`);
    try {
      const input = api.quiz.submit.input.parse(req.body);
      fs.appendFileSync(logPath, `[${new Date().toISOString()}] Input parsed successfully\n`);
      
      // Calculate style result (fallback)
      const calculatedResult = calculateStyle(input);
      
      const submission = await storage.createQuizSubmission({
        ...input,
        calculatedResult,
      });

      // Try to enrich the result with AI data from the FastAPI endpoint
      let aiData: { confidence?: number; personality?: string; reason?: string; recommendations?: string[] } = {};
      try {
        const aiRes = await fetch("http://127.0.0.1:8000/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            colors: input.colors,
            fit: input.styleDesc,
            priority: input.priority,
            age: input.age,
            gender: input.gender,
          }),
          signal: AbortSignal.timeout(5000), // 5s timeout
        });
        if (aiRes.ok) {
          const ai = await aiRes.json();
          aiData = {
            confidence: ai.confidence,
            personality: ai.personality,
            reason: ai.reason,
            recommendations: ai.recommendations,
          };
          fs.appendFileSync(logPath, `[${new Date().toISOString()}] AI enrichment: ${ai.style} (${ai.confidence})\n`);
        }
      } catch (aiErr) {
        fs.appendFileSync(logPath, `[${new Date().toISOString()}] AI enrichment skipped: ${aiErr}\n`);
        // AI enrichment is optional; continue with basic result
      }
      
      // Trigger LLM analysis in the background for permanent storage/future use
      analyzeStyleWithLLM(input).then(aiInsight => {
        fs.appendFileSync(logPath, `[${new Date().toISOString()}] LLM Rocket enrichment completed\n`);
        // Optional: Save aiInsight to a separate 'AI Insights' table if needed
      }).catch(e => {
        fs.appendFileSync(logPath, `[${new Date().toISOString()}] LLM Rocket background task failed: ${e}\n`);
      });

      res.status(201).json({
        ...submission,
        ...aiData,
      });

    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      const errorMsg = err instanceof Error ? err.message : String(err);
      const errorStack = err instanceof Error ? err.stack : "";
      const logContent = `[${new Date().toISOString()}] Quiz Error: ${errorMsg}\nStack: ${errorStack}\n\n`;
      fs.appendFileSync("C:\\Users\\NeuradeepAI\\Desktop\\GenFashion AI\\GenFashion AI\\debug.log", logContent);
      
      console.error("[Route] Quiz submission error:", err);
      res.status(500).json({ 
        message: errorMsg,
        error: err 
      });
    }
  });

  app.post(api.users.createOrUpdate.path, async (req, res) => {
    try {
      const input = api.users.createOrUpdate.input.parse(req.body);
      const user = await storage.createOrUpdateUser(input);
      res.status(200).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.get(api.users.get.path, async (req, res) => {
    const user = await storage.getUser(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  });

  app.get(api.results.list.path, async (req, res) => {
    const userResults = await storage.getResultsByUserId(req.params.userId);
    res.json(userResults);
  });

  app.post(api.results.create.path, async (req, res) => {
    try {
      const input = api.results.create.input.parse(req.body);
      const result = await storage.createResult({ ...input, userId: req.params.userId });
      res.status(201).json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // ── Modular API Routes ─────────────────────────────────
  app.post("/api/auth/register", authRegister);
  app.post("/api/auth/login", authLogin);
  app.post("/api/style-test", styleTestHandler);
  
  // AI Continuous Learning Loop - Feedback Endpoint
  app.post("/api/quiz/:id/feedback", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
      
      const { feedback } = req.body;
      if (feedback !== "like" && feedback !== "dislike") {
        return res.status(400).json({ message: "Feedback must be 'like' or 'dislike'" });
      }

      const updated = await storage.updateQuizFeedback(id, feedback);
      res.json(updated);
    } catch (err) {
      console.error("[Feedback Error]", err);
      res.status(500).json({ message: "Failed to save feedback" });
    }
  });

  app.post("/api/results", resultsHandler);
  app.get("/api/products", productsHandler);
  app.post("/api/recommendation", recommendationHandler);
  app.post("/api/analytics/save", analyticsSave);
  app.get("/api/analytics/styles", analytics.getStyleAnalytics);
  app.get("/api/analytics/revenue", analytics.getRevenueChart);

  // ── Admin API Routes ──────────────────────────────────
  app.get("/api/admin/users", admin.listUsers);
  app.delete("/api/admin/users/:id", async (req, res) => {
    try {
      if (!req.params.id) return res.status(400).json({ message: "ID required" });
      await storage.deleteUser(req.params.id);
      res.json({ message: "User deleted successfully" });
    } catch (err) {
      console.error("[Delete User Error]", err);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  app.post("/api/admin/retrain", (req, res) => {
    try {
      const { spawn } = require('child_process');
      const process = spawn('python', ['C:\\Users\\NeuradeepAI\\Desktop\\GenFashion AI\\GenFashion AI\\scripts\\retrain_model.py']);
      
      let output = "";
      process.stdout.on('data', (data: any) => { output += data.toString(); });
      process.stderr.on('data', (data: any) => { output += data.toString(); });
      
      process.on('close', (code: number) => {
        if (code === 0) {
          res.json({ message: "AI Model Retrained Successfully", details: output });
        } else {
          res.status(500).json({ message: "Failed to retrain model", details: output });
        }
      });
    } catch (err) {
      res.status(500).json({ message: "Server error triggering AI pipeline" });
    }
  });

  app.get("/api/admin/stats", admin.getAdminStats);
  app.get("/api/admin/advanced-stats", async (req, res) => {
    try {
      const stats = await storage.getAdvancedAnalytics();
      res.json(stats);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch advanced analytics" });
    }
  });
  app.get("/api/admin/sellers", seller.listSellers);
  app.get("/api/admin/sellers/:id/analytics", seller.getSellerAnalytics);

  // ── A/B Testing API Routes ────────────────────────────
  app.get("/api/experiments", experiments.listExperiments);
  app.post("/api/experiments", experiments.createExperiment);
  app.post("/api/experiments/:id/results", experiments.recordResult);
  app.get("/api/experiments/:id/analytics", experiments.getAnalytics);

  // ── AI Insights API Routes ───────────────────────────
  app.get("/api/admin/insights", insights.listInsights);
  app.post("/api/admin/insights/generate", insights.generateInsights);
  app.post("/api/admin/analytics-llm", getAIAnalytics);

  // ── Tracking API Routes ──────────────────────────────
  app.post("/api/track", track.trackEvent);
  app.get("/api/admin/events", track.listEvents);

  // ── Admin Settings API Routes ─────────────────────────
  app.get("/api/admin/settings", adminSettings.getSettings);
  app.patch("/api/admin/settings", adminSettings.updateSettings);

  // ── Stripe Connect Integration ────────────────────────
  app.use("/api/stripe", stripeRouter);

  // ── Seller Consolidated Routes ─────────────────────────
  app.get("/api/sellers", seller.listSellers);
  app.post("/api/sellers/register", seller.registerSeller);
  app.get("/api/sellers/:id", seller.getSeller);
  app.patch("/api/sellers/:id", seller.updateSeller);
  app.get("/api/sellers/:id/products", seller.listSellerProducts);
  app.get("/api/sellers/:id/analytics", seller.getSellerAnalytics);
  app.get("/api/sellers/:id/orders", seller.getSellerOrders);
  app.get("/api/sellers/:id/ai-insights", seller.getSellerAIInsights);
  app.post("/api/sellers/:id/activate-trial", seller.activateTrial);
  app.post("/api/products", seller.addProduct);
  app.get("/api/seller-products", seller.listAllProducts); // Ranked public listing
  app.post("/api/products/:id/click", seller.trackClick);
  app.post("/api/products/:id/conversion", seller.trackConversion);
  app.delete("/api/products/:id", seller.deleteProduct);
  app.patch("/api/products/:id/feature", seller.toggleFeature);

  // ── Blog Routes ────────────────────────────────────────
  app.get("/api/posts", blog.listPosts);
  app.get("/api/posts/:slug", blog.getPostBySlug);
  app.post("/api/posts", blog.createPost);
  // ── AI Try-On Routes ──────────────────────────────────
  app.post("/api/try-on", tryOnHandler);
  app.post("/api/track", track.trackEvent);

  app.post("/api/analyze-image", upload.single("image"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No image uploaded" });
      }

      const isRoastMode = req.body.roastMode === "true";
      const result = await analyzeOutfitVision(req.file.path, isRoastMode);
      
      // Cleanup file after processing
      fs.unlink(req.file.path, (err) => {
        if (err) console.error("[Cleanup Error]", err);
      });

      res.json(result);
    } catch (err) {
      console.error("[Image Analysis Error]", err);
      res.status(500).json({ error: "AI Vision Engine failed" });
    }
  });

  // ── AI Chat Routes ────────────────────────────────────
  app.post("/api/chat", chatHandler);

  // ── AI Recommendation Routes ──────────────────────────
  app.use("/api/products", recommendationRouter);

  // ── LLM Rocket Synergy Routes ──────────────────────────
  app.post("/api/llm-style", async (req, res) => {
    try {
      const { answers } = req.body;
      if (!answers) return res.status(400).json({ message: "Answers required" });
      
      const insight = await analyzeStyleWithLLM(answers);
      res.json(insight);
    } catch (err) {
      console.error("[LLM Rocket API] Error:", err);
      res.status(500).json({ message: "Internal AI Error" });
    }
  });

  // ── Level Pro Knowledge API ─────────────────────────────
  app.get("/api/styles", async (req, res) => {
    const { getFashionKnowledge } = await import("./ai/knowledge");
    const data = getFashionKnowledge() || { styles: [] };
    res.json(data.styles);
  });

  app.get("/api/colors", async (req, res) => {
    const { getFashionKnowledge } = await import("./ai/knowledge");
    const data = getFashionKnowledge() || { colors: [] };
    res.json(data.colors);
  });

  app.get("/api/body-types", async (req, res) => {
    const { getFashionKnowledge } = await import("./ai/knowledge");
    const data = getFashionKnowledge() || { body_types: [] };
    res.json(data.body_types);
  });

  app.get("/api/occasions", async (req, res) => {
    const { getFashionKnowledge } = await import("./ai/knowledge");
    const data = getFashionKnowledge() || { occasions: [] };
    res.json(data.occasions);
  });

  app.post("/api/style-match", async (req, res) => {
    const { getFashionKnowledge } = await import("./ai/knowledge");
    const { styles = [] } = getFashionKnowledge() || {};
    const { personality } = req.body;

    const match = styles.find((s: any) =>
      s.personality?.includes(personality)
    );
    res.json(match || styles[0] || {});
  });

  app.post("/api/outfit", async (req, res) => {
    const { getFashionKnowledge } = await import("./ai/knowledge");
    const { styles = [] } = getFashionKnowledge() || {};
    const { style } = req.body;

    const match = styles.find((s: any) => s.style === style);
    res.json({
      outfit: match && match.outfits ? match.outfits[0] : "t-shirt + jeans"
    });
  });

  app.post("/api/analyze", async (req, res) => {
    const { getFashionKnowledge } = await import("./ai/knowledge");
    const { styles = [], occasions = [] } = getFashionKnowledge() || {};
    const { personality, occasion } = req.body;

    const styleMatch = styles.find((s: any) =>
      s.personality?.includes(personality)
    );

    const occMatch = occasions.find((o: any) =>
      o.occasion === occasion
    );

    res.json({
      style: styleMatch?.style || "casual",
      outfit: occMatch?.outfit || styleMatch?.outfits?.[0] || "t-shirt + jeans",
      colors: styleMatch?.colors || ["black"],
      explanation: "Basic AI result (upgrade with LLM 🔥)"
    });
  });

  app.post("/api/ai-analyze", async (req, res) => {
    const { getFashionKnowledge } = await import("./ai/knowledge");
    const { styles = [], occasions = [] } = getFashionKnowledge() || {};
    const { personality, occasion } = req.body;

    const styleMatch = styles.find((s: any) =>
      s.personality?.includes(personality)
    );

    const occMatch = occasions.find((o: any) =>
      o.occasion === occasion
    );

    const baseData = {
      style: styleMatch?.style || "casual",
      outfit: occMatch?.outfit || styleMatch?.outfits?.[0] || "t-shirt + jeans",
      colors: styleMatch?.colors || ["black"]
    };

    const prompt = `
You are a world-class fashion stylist.

User personality: ${personality}
Occasion: ${occasion}

Base fashion data:
${JSON.stringify(baseData)}

Tasks:
- Improve the result
- Add personality insight
- Make it human and stylish
- Suggest a better outfit if needed

Return JSON:
{
  "style": "",
  "outfit": "",
  "colors": [],
  "explanation": "",
  "confidence": 0.0
}
    `;

    try {
      const { default: OpenAI } = await import("openai");
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o", // using gpt-4o as it supports JSON and is newer
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        response_format: { type: "json_object" }
      });

      const content = completion.choices[0].message.content || "{}";
      
      let aiResult;
      try {
        aiResult = JSON.parse(content);
      } catch {
        aiResult = { explanation: content };
      }

      res.json({
        ...baseData,
        ...aiResult
      });
    } catch (err: any) {
      console.error("[Hybrid AI Error]", err);
      res.status(500).json({ 
        error: "AI processing failed", 
        fallback: baseData,
        details: err.message
      });
    }
  });

  app.post("/api/outfit-generator", async (req, res) => {
    const { style, occasion, personality, colors } = req.body;

    const prompt = `
Act like a high-end fashion stylist.

User profile:
- Style preference: ${style || "modern"}
- Occasion: ${occasion || "everyday"}
- Personality: ${personality || "confident"}
- Preferred colors: ${Array.isArray(colors) ? colors.join(", ") : (colors || "balanced palette")}

Generate exactly 3 distinct, professional outfits.
Make them:
- Trendy & Realistic
- Wearable & High-end
- Instagram-ready

Each outfit must include:
- top
- bottom
- shoes
- accessories
- explanation (specific detail on why this combination works for their profile)

Return ONLY a JSON object matching this structure:
{
  "outfits": [
    {
      "top": "garment name/details",
      "bottom": "garment name/details",
      "shoes": "garment name/details",
      "accessories": "garment name/details",
      "explanation": "professional styling advice"
    }
  ]
}
    `;

    try {
      const { default: OpenAI } = await import("openai");
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      // 1. Generate Structured Outfits
      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.8,
        response_format: { type: "json_object" }
      });

      const outfitData = JSON.parse(completion.choices[0].message.content || "{}");

      // 2. Generate Image Prompt for the first (featured) outfit
      if (outfitData.outfits && outfitData.outfits.length > 0) {
        const featured = outfitData.outfits[0];
        const imagePrompt = `A high-end fashion editorial photo showing an outfit on an invisible mannequin. 
Style: ${style || "modern"}. 
Featured pieces: ${featured.top}, ${featured.bottom}, and ${featured.shoes}. 
Accessories: ${featured.accessories}. 
Clean studio background, soft cinematic lighting, 8k resolution, professional vogue-style photography.`;

        let imageUrl = null;
        try {
          const imageResponse = await openai.images.generate({
            model: "dall-e-3",
            prompt: imagePrompt,
            n: 1,
            size: "1024x1024",
            quality: "standard"
          });
          imageUrl = imageResponse?.data?.[0]?.url || null;
          (outfitData as any).featuredImage = imageUrl;
        } catch (imgError: any) {
          console.warn("[DALL-E Error] Failed to generate image:", imgError.message);
        }
      }

      // 3. Return Final Result
      res.json(outfitData);

    } catch (err: any) {
      console.error("[Outfit Generator Error]", err);
      res.status(500).json({ 
        error: "Failed to generate outfits.",
        details: err.message
      });
    }
  });

  app.post("/api/rag", async (req, res) => {
    try {
      const { question } = req.body;
      if (!question) {
        return res.status(400).json({ error: "Question is required." });
      }

      const { performRAG } = await import("./ai/rag");
      const result = await performRAG(question);

      res.json(result);
    } catch (err: any) {
      console.error("[RAG API Error]", err);
      res.status(500).json({ 
        error: "RAG Engine processing failed.",
        details: err.message
      });
    }
  });

  // Level Pro: Marketplace Products
  app.get("/api/marketplace/products", (req, res) => {
    // A robust list of premium mock products tied to our AI archetypes
    const mockProducts = [
      {
        id: 1,
        name: "Oversized Heavyweight Hoodie",
        brand: "AURA STUDIO",
        style: "Urban Street",
        price: 89.99,
        originalPrice: 110.00,
        image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80&w=800",
        colors: ["Black", "Charcoal", "Sand"],
        sizes: ["S", "M", "L", "XL"],
        description: "A premium heavyweight cotton fleece hoodie designed with a modern drop shoulder and boxy fit. Perfect for layering and streetwear aesthetics.",
        rating: 4.8,
        reviewsCount: 124,
        isPro: false,
        featured: true
      },
      {
        id: 2,
        name: "Tailored Wool Overcoat",
        brand: "MAISON NORD",
        style: "Elegant Classic",
        price: 345.00,
        originalPrice: 345.00,
        image: "https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&q=80&w=800",
        colors: ["Camel", "Navy", "Black"],
        sizes: ["M", "L", "XL"],
        description: "Double-breasted coat crafted from a warm, structured wool blend. Featuring peak lapels, double welt pockets, and a clean back vent.",
        rating: 4.9,
        reviewsCount: 88,
        isPro: true,
        featured: true
      },
      {
        id: 3,
        name: "Clean Leather Loafers",
        brand: "VINCI",
        style: "Minimal Smart",
        price: 185.00,
        originalPrice: 220.00,
        image: "https://images.unsplash.com/photo-1533867617858-e7b97e060509?auto=format&fit=crop&q=80&w=800",
        colors: ["Black", "Burgundy"],
        sizes: ["39", "40", "41", "42", "43", "44"],
        description: "Minimalist Italian leather loafers with hand-stitched detailing, a cushioned footbed, and a durable rubber-injected sole.",
        rating: 4.7,
        reviewsCount: 56,
        isPro: true,
        featured: false
      },
      {
        id: 4,
        name: "Tactical Cargo Pants",
        brand: "VOID",
        style: "Urban Street",
        price: 115.00,
        originalPrice: 115.00,
        image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&q=80&w=800",
        colors: ["Olive", "Black"],
        sizes: ["30", "32", "34", "36"],
        description: "Rugged ripstop utility cargo pants featuring multiple quick-access pockets, adjustable ankle straps, and water-resistant finish.",
        rating: 4.6,
        reviewsCount: 92,
        isPro: false,
        featured: false
      },
      {
        id: 5,
        name: "Organic Cotton T-Shirt",
        brand: "ESSENTIALS",
        style: "Casual Comfort",
        price: 35.00,
        originalPrice: 35.00,
        image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800",
        colors: ["White", "Grey", "Navy"],
        sizes: ["XS", "S", "M", "L", "XL"],
        description: "An everyday wardrobe essential made from 100% GOTS-certified organic cotton with a soft combed feel.",
        rating: 4.5,
        reviewsCount: 310,
        isPro: false,
        featured: false
      },
      {
        id: 6,
        name: "Double-Breasted Blazer",
        brand: "EXECUTIVE",
        style: "Executive Professional",
        price: 450.00,
        originalPrice: 500.00,
        image: "https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?auto=format&fit=crop&q=80&w=800",
        colors: ["Midnight Navy", "Charcoal"],
        sizes: ["38", "40", "42", "44", "46"],
        description: "An elegant, structured double-breasted blazer with sharp shoulders, peak lapels, and custom brass buttons.",
        rating: 4.9,
        reviewsCount: 42,
        isPro: true,
        featured: true
      },
      {
        id: 7,
        name: "Chunky Statement Sneakers",
        brand: "NX-GEN",
        style: "Bold Trendsetter",
        price: 210.00,
        originalPrice: 210.00,
        image: "https://images.unsplash.com/photo-1552346154-21d32810baa3?auto=format&fit=crop&q=80&w=800",
        colors: ["Neon Green", "Silver", "Multicolor"],
        sizes: ["40", "41", "42", "43", "44"],
        description: "Futuristic oversized chunky sneakers designed with mesh underlays, metallic panels, and a high-traction rubber platform sole.",
        rating: 4.8,
        reviewsCount: 77,
        isPro: true,
        featured: false
      },
      {
        id: 8,
        name: "Relaxed Linen Trousers",
        brand: "AURA STUDIO",
        style: "Minimal Smart",
        price: 120.00,
        originalPrice: 150.00,
        image: "https://images.unsplash.com/photo-1542280756-74b2f55e73e1?auto=format&fit=crop&q=80&w=800",
        colors: ["Beige", "White"],
        sizes: ["S", "M", "L"],
        description: "Lightweight linen trousers featuring an elasticized drawstring waist, side slip pockets, and a clean, straight-leg profile.",
        rating: 4.4,
        reviewsCount: 65,
        isPro: false,
        featured: false
      },
      {
        id: 9,
        name: "Modular Waterproof Shell",
        brand: "VOID",
        style: "Techwear",
        price: 290.00,
        originalPrice: 320.00,
        image: "https://images.unsplash.com/photo-1548883354-7622d03aca27?auto=format&fit=crop&q=80&w=800",
        colors: ["Matte Black", "Alpha Green"],
        sizes: ["S", "M", "L", "XL"],
        description: "A futuristic 3-layer laminated shell jacket offering superior storm protection, detachable modular components, and custom strap details.",
        rating: 4.9,
        reviewsCount: 53,
        isPro: true,
        featured: true
      },
      {
        id: 10,
        name: "Vintage Corduroy Jacket",
        brand: "ESSENTIALS",
        style: "Vintage",
        price: 95.00,
        originalPrice: 95.00,
        image: "https://images.unsplash.com/photo-1576871337622-98d48d435350?auto=format&fit=crop&q=80&w=800",
        colors: ["Brown", "Mustard"],
        sizes: ["M", "L", "XL"],
        description: "Throwback style soft-wale corduroy button-up jacket with faux shearling lining and classic button cuffs.",
        rating: 4.7,
        reviewsCount: 110,
        isPro: false,
        featured: false
      },
      {
        id: 11,
        name: "Asymmetrical Draped Vest",
        brand: "MAISON NORD",
        style: "Avant-Garde",
        price: 180.00,
        originalPrice: 180.00,
        image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800",
        colors: ["Midnight", "Slate"],
        sizes: ["S", "M", "L"],
        description: "Deconstructed draped vest featuring raw edges, a single buckle closure, and an artistic asymmetric front line.",
        rating: 4.6,
        reviewsCount: 34,
        isPro: true,
        featured: false
      },
      {
        id: 12,
        name: "Oxford Stripe Button-Down",
        brand: "EXECUTIVE",
        style: "Classic/Preppy",
        price: 85.00,
        originalPrice: 100.00,
        image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&q=80&w=800",
        colors: ["Light Blue", "Pink"],
        sizes: ["S", "M", "L", "XL"],
        description: "A refined Oxford shirt with a classic button-down collar and woven horizontal stripe detailing.",
        rating: 4.8,
        reviewsCount: 148,
        isPro: false,
        featured: false
      },
      {
        id: 13,
        name: "Flowing Embroidered Kimono",
        brand: "AURA STUDIO",
        style: "Bohemian",
        price: 110.00,
        originalPrice: 110.00,
        image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=800",
        colors: ["Floral Black", "Ivory Cream"],
        sizes: ["One Size"],
        description: "An elegant, airy kimono jacket featuring intricate hand-guided floral embroidery and playful tassels at the hem.",
        rating: 4.5,
        reviewsCount: 89,
        isPro: false,
        featured: false
      },
      {
        id: 14,
        name: "Retro Athletic Windbreaker",
        brand: "NX-GEN",
        style: "Y2K",
        price: 75.00,
        originalPrice: 90.00,
        image: "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&q=80&w=800",
        colors: ["Electric Blue", "Retro Purple"],
        sizes: ["S", "M", "L", "XL"],
        description: "Lightweight Y2K style colorblock nylon windbreaker with dynamic piping and elastic drawcords.",
        rating: 4.7,
        reviewsCount: 104,
        isPro: false,
        featured: false
      },
      {
        id: 15,
        name: "Heavy-Knit Cable Sweater",
        brand: "MAISON NORD",
        style: "Dark Academia",
        price: 145.00,
        originalPrice: 145.00,
        image: "https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?auto=format&fit=crop&q=80&w=800",
        colors: ["Forest Green", "Oatmeal"],
        sizes: ["XS", "S", "M", "L"],
        description: "Thick, warm wool-blend cable knit sweater inspired by classic campus styles and vintage intellectual looks.",
        rating: 4.9,
        reviewsCount: 67,
        isPro: false,
        featured: true
      },
      {
        id: 16,
        name: "Classic Silk Shirt",
        brand: "VINCI",
        style: "Luxury",
        price: 220.00,
        originalPrice: 220.00,
        image: "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&q=80&w=800",
        colors: ["Emerald", "Champagne"],
        sizes: ["XS", "S", "M", "L"],
        description: "Lustrous 100% mulberry silk blouse featuring an fluid fit, hidden buttons, and elegant barrel cuffs.",
        rating: 4.8,
        reviewsCount: 45,
        isPro: true,
        featured: true
      },
      {
        id: 17,
        name: "Distressed Denim Jacket",
        brand: "VOID",
        style: "Y2K",
        price: 130.00,
        originalPrice: 160.00,
        image: "https://images.unsplash.com/photo-1611312449412-6cefac5dc3e4?auto=format&fit=crop&q=80&w=800",
        colors: ["Acid Wash Blue", "Light Blue"],
        sizes: ["S", "M", "L", "XL"],
        description: "Classic trucker fit heavy cotton denim jacket with authentic Y2K distressing and laser-wash treatments.",
        rating: 4.6,
        reviewsCount: 118,
        isPro: false,
        featured: false
      },
      {
        id: 18,
        name: "Linen Drawstring Dress",
        brand: "ESSENTIALS",
        style: "Bohemian",
        price: 98.00,
        originalPrice: 98.00,
        image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=800",
        colors: ["Sage Green", "Terracotta"],
        sizes: ["XS", "S", "M", "L"],
        description: "A breezy linen midi dress with a relaxed silhouette, dropped shoulders, and adjustable waist tie.",
        rating: 4.5,
        reviewsCount: 82,
        isPro: false,
        featured: false
      },
      {
        id: 19,
        name: "Minimalist Leather Tote",
        brand: "VINCI",
        style: "Minimal Smart",
        price: 250.00,
        originalPrice: 280.00,
        image: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=800",
        colors: ["Tan", "Black"],
        sizes: ["One Size"],
        description: "Generous pebble-grained calfskin tote featuring clean stitchlines, a magnetic snap tab, and an interior zippered divider pouch.",
        rating: 4.9,
        reviewsCount: 95,
        isPro: true,
        featured: true
      },
      {
        id: 20,
        name: "Pleated Wide-Leg Pants",
        brand: "AURA STUDIO",
        style: "Minimal Smart",
        price: 135.00,
        originalPrice: 135.00,
        image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&q=80&w=800",
        colors: ["Cream", "Black"],
        sizes: ["34", "36", "38", "40"],
        description: "High-waisted flowing trousers with crisp double pleats, belt loops, and an elegant long drape.",
        rating: 4.7,
        reviewsCount: 73,
        isPro: false,
        featured: false
      },
      {
        id: 21,
        name: "Functional Strap Harness",
        brand: "VOID",
        style: "Techwear",
        price: 65.00,
        originalPrice: 65.00,
        image: "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&q=80&w=800",
        colors: ["Black"],
        sizes: ["S-M", "L-XL"],
        description: "An adjustable nylon webbing chest rig with custom metal hardware and dual utility zip pockets.",
        rating: 4.8,
        reviewsCount: 39,
        isPro: true,
        featured: false
      },
      {
        id: 22,
        name: "Deconstructed Tailored Coat",
        brand: "MAISON NORD",
        style: "Avant-Garde",
        price: 380.00,
        originalPrice: 380.00,
        image: "https://images.unsplash.com/photo-1548624149-f9b1859aa700?auto=format&fit=crop&q=80&w=800",
        colors: ["Charcoal"],
        sizes: ["M", "L"],
        description: "Artistic raw-edge tailored overcoat with mismatched buttonholes and contrasting exposed seams.",
        rating: 4.7,
        reviewsCount: 22,
        isPro: true,
        featured: false
      },
      {
        id: 23,
        name: "Checked Wool Scarf",
        brand: "ESSENTIALS",
        style: "Dark Academia",
        price: 45.00,
        originalPrice: 55.00,
        image: "https://images.unsplash.com/photo-1520639888713-7851133b1ed0?auto=format&fit=crop&q=80&w=800",
        colors: ["Burgundy Plaid", "Oatmeal Plaid"],
        sizes: ["One Size"],
        description: "Cozy wool-cashmere blend scarf decorated with a classic heritage plaid print and soft fringe borders.",
        rating: 4.9,
        reviewsCount: 154,
        isPro: false,
        featured: false
      },
      {
        id: 24,
        name: "Water-Repellent Trail Joggers",
        brand: "VOID",
        style: "Gorpcore",
        price: 140.00,
        originalPrice: 140.00,
        image: "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&q=80&w=800",
        colors: ["Olive Green", "Dark Grey"],
        sizes: ["S", "M", "L", "XL"],
        description: "Elastic-waist performance pants featuring articulated knees, integrated buckled nylon belts, and DWR coating.",
        rating: 4.8,
        reviewsCount: 61,
        isPro: false,
        featured: false
      }
    ];

    const styleQuery = req.query.style as string;
    let results = mockProducts;
    if (styleQuery) {
      results = mockProducts.filter(p => p.style.toLowerCase().includes(styleQuery.toLowerCase()));
    }

    res.json({ success: true, count: results.length, products: results });
  });

  // Level Pro: Multi-Source RAG Trend Scraper
  app.post("/api/admin/scrape-trends", async (req, res) => {
    try {
      const { executeTrendScraperPipeline } = await import("./ai/scraper");
      const { resetVectorDB, initVectorDB } = await import("./ai/rag");
      
      const result = await executeTrendScraperPipeline();
      
      if (result.success) {
        // Force the RAG Engine to reload embeddings next time it's queried or right now
        resetVectorDB();
        await initVectorDB(); // reloads trends-knowledge.json and core db
      }

      res.json(result);
    } catch (err: any) {
      console.error("[Scraper API Error]", err);
      res.status(500).json({
        error: "Failed to scrape and process trends.",
        details: err.message
      });
    }
  });

  return httpServer;
}
