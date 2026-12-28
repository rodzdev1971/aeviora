import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createAppointmentPricingRouter } from "../routes/appointmentPricingRoutes.js";

test("consultation price is unset until saved and only admins can change it", async (t) => {
  let stored = null;
  const app = express(); app.use(express.json());
  app.use("/pricing", createAppointmentPricingRouter({
    collection: () => ({ findOne: async () => stored, updateOne: async (_filter, update) => { stored = update.$set; } }),
    authenticate: (req, res, next) => { if (!req.headers["x-role"]) return res.sendStatus(401); req.user = { id: "synthetic", role: req.headers["x-role"] }; next(); },
    authorize: (req, res, next) => req.user.role === "admin" ? next() : res.sendStatus(403), audit: async () => {},
  }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const request = (method = "GET", body, role = "admin") => fetch(`http://127.0.0.1:${server.address().port}/pricing`, { method, headers: { "Content-Type": "application/json", ...(role ? { "x-role": role } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  assert.equal((await request("GET", undefined, "")).status, 401);
  assert.deepEqual(await (await request()).json(), { consultationCents: null });
  assert.equal((await request("PUT", { consultationCents: 5000 }, "patient")).status, 403);
  for (const value of [-1, 1.5, "5000", 10000000001]) assert.equal((await request("PUT", { consultationCents: value })).status, 400);
  assert.equal((await request("PUT", { consultationCents: 5000 })).status, 200);
  assert.deepEqual(await (await request("GET", undefined, "patient")).json(), { consultationCents: 5000 });
  assert.equal((await request("PUT", { consultationCents: 0 })).status, 200);
  assert.deepEqual(await (await request()).json(), { consultationCents: 0 });
});
