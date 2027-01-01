import type { Request, Response } from "express";

/** GET /api/analytics/styles */
export async function getStyleAnalytics(_req: Request, res: Response) {
  res.json({
    styles: [],
    totalQuizzes: 0,
    topStyle: null,
  });
}

/** GET /api/analytics/revenue */
export async function getRevenueChart(_req: Request, res: Response) {
  res.json({
    data: [],
    totalRevenue: 0,
    period: "monthly",
  });
}
