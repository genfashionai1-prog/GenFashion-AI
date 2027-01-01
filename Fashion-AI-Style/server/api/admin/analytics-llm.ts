import type { Request, Response } from "express";

/** POST /api/admin/analytics-llm */
export async function getAIAnalytics(_req: Request, res: Response) {
  res.json({
    message: "AI-powered analytics not yet configured",
    insights: [],
    summary: "No AI analytics data available.",
  });
}
