import type { Request, Response } from "express";

const events: any[] = [];

/** POST /api/track */
export async function trackEvent(req: Request, res: Response) {
  const event = { id: Date.now(), ...req.body, timestamp: new Date().toISOString() };
  events.push(event);
  res.json({ tracked: true });
}

/** GET /api/admin/events */
export async function listEvents(_req: Request, res: Response) {
  res.json(events);
}
