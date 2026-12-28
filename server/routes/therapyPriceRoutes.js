import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { logAudit } from "../utils/auditLogger.js";
import { therapyMedications } from "../../src/util/therapyResearch.js";

const input = z.strictObject({ feeId: z.string().regex(/^[a-f\d]{24}$/i), priceCents: z.number().int().min(0).max(10000000000) });
const validMedication = (topicId, medicationId) => (therapyMedications[topicId] || []).some((item) => item.id === medicationId);

export function createTherapyPriceRouter({ collection = (name) => mongoose.connection.db.collection(name), authenticate = requireAuth, authorize = requireRole("admin"), audit = logAudit } = {}) {
  const router = express.Router();
  router.use(authenticate);
  router.get("/", async (req, res) => {
    const prices = await collection("therapyPrices").find({}).toArray();
    const ids = prices.filter((item) => mongoose.isValidObjectId(item.feeId)).map((item) => new mongoose.Types.ObjectId(item.feeId));
    const fees = await collection("medicationFees").find({ _id: { $in: ids } }, { projection: { _id: 1 } }).toArray();
    const existing = new Set(fees.map((fee) => String(fee._id)));
    res.json({ prices: prices.filter((item) => validMedication(item.topicId, item.medicationId) && existing.has(item.feeId)).map(({ topicId, medicationId, feeId, priceCents }) => ({ topicId, medicationId, feeId, priceCents })) });
  });
  router.put("/:topicId/:medicationId", authorize, async (req, res) => {
    const { topicId, medicationId } = req.params;
    const parsed = input.safeParse(req.body);
    if (!validMedication(topicId, medicationId) || !parsed.success) return res.status(400).json({ message: "Select a medication and enter a valid price." });
    if (!await collection("medicationFees").findOne({ _id: new mongoose.Types.ObjectId(parsed.data.feeId) })) return res.status(400).json({ message: "The selected catalog medication no longer exists." });
    const key = `${topicId}/${medicationId}`;
    await collection("therapyPrices").updateOne({ _id: key }, { $set: { topicId, medicationId, ...parsed.data, updatedAt: new Date() } }, { upsert: true });
    await audit({ req, actorId: req.user.id, actorRole: req.user.role, action: "THERAPY_PRICE_UPDATED", targetType: "therapyPrice", targetId: key });
    res.json({ price: { topicId, medicationId, ...parsed.data } });
  });
  router.delete("/:topicId/:medicationId", authorize, async (req, res) => {
    const { topicId, medicationId } = req.params;
    if (!validMedication(topicId, medicationId)) return res.status(400).json({ message: "Medication not found." });
    const key = `${topicId}/${medicationId}`;
    await collection("therapyPrices").deleteOne({ _id: key });
    await audit({ req, actorId: req.user.id, actorRole: req.user.role, action: "THERAPY_PRICE_REMOVED", targetType: "therapyPrice", targetId: key });
    res.json({ message: "Price removed." });
  });
  return router;
}
export default createTherapyPriceRouter();
