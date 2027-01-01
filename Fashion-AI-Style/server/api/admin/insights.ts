import type { Request, Response } from "express";

/** GET /api/admin/insights */
export async function listInsights(_req: Request, res: Response) {
  res.json([]);
}

/** POST /api/admin/insights/generate */
export async function generateInsights(_req: Request, res: Response) {
  res.json({ message: "Insights generation not yet implemented", insights: [] });
}
