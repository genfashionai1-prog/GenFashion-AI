import type { Request, Response } from "express";

const defaultSettings = {
  siteName: "GenFashion AI",
  maintenanceMode: false,
  allowSignups: true,
  maxUploadSize: 10485760,
};

let currentSettings = { ...defaultSettings };

/** GET /api/admin/settings */
export async function getSettings(_req: Request, res: Response) {
  res.json(currentSettings);
}

/** PATCH /api/admin/settings */
export async function updateSettings(req: Request, res: Response) {
  currentSettings = { ...currentSettings, ...req.body };
  res.json(currentSettings);
}
