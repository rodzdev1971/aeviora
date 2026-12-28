import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { logAudit } from "../utils/auditLogger.js";

const pricingInput = z.strictObject({ consultationCents: z.number().int().min(0).max(10000000000) });

export function createAppointmentPricingRouter({ collection = () => mongoose.connection.db.collection("appointmentSettings"), authenticate = requireAuth, authorize = requireRole("admin"), audit = logAudit } = {}) {
  const router = express.Router();
  router.use(authenticate);
  router.get("/", async (req, res) => {
    const settings = await collection().findOne({ _id: "pricing" });
    res.json({ consultationCents: settings?.consultationCents ?? null });
  });
  router.put("/", authorize, async (req, res) => {
    const input = pricingInput.safeParse(req.body);
    if (!input.success) return res.status(400).json({ message: "Enter a valid consultation price." });
    await collection().updateOne({ _id: "pricing" }, { $set: { consultationCents: input.data.consultationCents, updatedAt: new Date() } }, { upsert: true });
    await audit({ req, actorId: req.user.id, actorRole: req.user.role, action: "APPOINTMENT_PRICE_UPDATED", targetType: "appointmentSettings", targetId: "pricing" });
    res.json(input.data);
  });
  return router;
}
export default createAppointmentPricingRouter();
