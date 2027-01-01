import type { Request, Response } from "express";
import { storage } from "../../storage";

/** GET /api/admin/sellers and GET /api/sellers */
export async function listSellers(_req: Request, res: Response) {
  res.json([]);
}

/** POST /api/sellers/register */
export async function registerSeller(req: Request, res: Response) {
  res.json({ id: `seller-${Date.now()}`, ...req.body, createdAt: new Date().toISOString() });
}

/** GET /api/sellers/:id */
export async function getSeller(req: Request, res: Response) {
  res.json({ id: req.params.id, name: "Unknown Seller" });
}

/** PATCH /api/sellers/:id */
export async function updateSeller(req: Request, res: Response) {
  res.json({ id: req.params.id, ...req.body, updatedAt: new Date().toISOString() });
}

/** GET /api/sellers/:id/products */
export async function listSellerProducts(req: Request, res: Response) {
  res.json([]);
}

/** GET /api/sellers/:id/analytics */
export async function getSellerAnalytics(req: Request, res: Response) {
  res.json({ sellerId: req.params.id, totalSales: 0, totalClicks: 0, totalConversions: 0 });
}

/** GET /api/sellers/:id/orders */
export async function getSellerOrders(req: Request, res: Response) {
  res.json([]);
}

/** GET /api/sellers/:id/ai-insights */
export async function getSellerAIInsights(req: Request, res: Response) {
  res.json({ insights: [], message: "AI insights not yet available" });
}

/** POST /api/sellers/:id/activate-trial */
export async function activateTrial(req: Request, res: Response) {
  res.json({ sellerId: req.params.id, trialActivated: true });
}

/** POST /api/products */
export async function addProduct(req: Request, res: Response) {
  res.json({ id: Date.now(), ...req.body, createdAt: new Date().toISOString() });
}

/** GET /api/seller-products */
export async function listAllProducts(_req: Request, res: Response) {
  res.json([]);
}

/** POST /api/products/:id/click */
export async function trackClick(req: Request, res: Response) {
  res.json({ productId: req.params.id, tracked: true });
}

/** POST /api/products/:id/conversion */
export async function trackConversion(req: Request, res: Response) {
  res.json({ productId: req.params.id, tracked: true });
}

/** DELETE /api/products/:id */
export async function deleteProduct(req: Request, res: Response) {
  res.json({ productId: req.params.id, deleted: true });
}

/** PATCH /api/products/:id/feature */
export async function toggleFeature(req: Request, res: Response) {
  res.json({ productId: req.params.id, featured: true });
}
