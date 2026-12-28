import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createTherapyPriceRouter } from "../routes/therapyPriceRoutes.js";
import { requireRole } from "../middleware/auth.js";
import AuditLog from "../models/AuditLog.js";

test("therapy prices require admin changes, validate catalog links, and hide removed products", async (t) => {
  t.mock.method(AuditLog, "create", async () => ({}));
  const records = new Map();
  const feeId = "111111111111111111111111";
  let feeExists = true;
  const collection = (name) => name === "therapyPrices" ? {
    find: () => ({ toArray: async () => [...records.values()] }),
    updateOne: async ({ _id }, { $set }) => records.set(_id, { _id, ...$set }),
    deleteOne: async ({ _id }) => records.delete(_id),
  } : {
    findOne: async ({ _id }) => feeExists && String(_id) === feeId ? { _id } : null,
    find: () => ({ toArray: async () => feeExists ? [{ _id: feeId }] : [] }),
  };
  const app = express(); app.use(express.json());
  app.use("/prices", createTherapyPriceRouter({ collection, authenticate: (req, res, next) => {
    if (!req.headers["x-role"]) return res.sendStatus(401);
    req.user = { id: "synthetic", role: req.headers["x-role"] }; next();
  }, authorize: requireRole("admin"), audit: async () => {} }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const request = (path = "", method = "GET", body, role = "admin") => fetch(`http://127.0.0.1:${server.address().port}/prices${path}`, { method, headers: { "Content-Type": "application/json", ...(role ? { "x-role": role } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const path = "/longevity-assessment/nad-plus";
  assert.equal((await request(path, "PUT", { feeId, priceCents: 9900 }, "patient")).status, 403);
  assert.equal((await request("", "GET", undefined, "")).status, 401);
  assert.equal((await request(path, "PUT", { feeId, priceCents: -1 })).status, 400);
  assert.equal((await request("/unknown/nad-plus", "PUT", { feeId, priceCents: 9900 })).status, 400);
  assert.equal((await request(path, "PUT", { feeId, priceCents: 9900 })).status, 200);
  assert.equal((await (await request("", "GET", undefined, "patient")).json()).prices[0].priceCents, 9900);
  feeExists = false;
  assert.deepEqual((await (await request()).json()).prices, []);
  assert.equal((await request(path, "PUT", { feeId, priceCents: 9900 })).status, 400);
  assert.equal((await request(path, "DELETE")).status, 200);
  assert.equal(records.size, 0);
});
