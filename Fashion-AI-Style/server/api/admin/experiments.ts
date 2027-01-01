import type { Request, Response } from "express";

/** GET /api/experiments */
export async function listExperiments(_req: Request, res: Response) {
  res.json([]);
}

/** POST /api/experiments */
export async function createExperiment(req: Request, res: Response) {
  res.json({ id: Date.now(), ...req.body, createdAt: new Date().toISOString() });
}

/** POST /api/experiments/:id/results */
export async function recordResult(req: Request, res: Response) {
  res.json({ experimentId: req.params.id, ...req.body, recordedAt: new Date().toISOString() });
}

/** GET /api/experiments/:id/analytics */
export async function getAnalytics(req: Request, res: Response) {
  res.json({ experimentId: req.params.id, results: [] });
}
