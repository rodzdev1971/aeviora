import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { feeCatalogs } from "../../shared/feeCatalog.js";
import { feeInput } from "../services/feeCatalog.js";
import { feeOptions, resolveBenefit } from "../services/benefits.js";
import Benefit from "../models/benefits.js";
import { createFeeRouter } from "../routes/feeRoutes.js";
import { requireRole } from "../middleware/auth.js";
import AuditLog from "../models/AuditLog.js";

const id = "111111111111111111111111";
function input(source) {
  const config = feeCatalogs[source];
  return { name: "Synthetic fee", [config.billcode]: "TEST-1", description: "Synthetic catalog entry", retailPrice: 50, ...(source === "medicationFees" ? { strength: "10 mg", sizeType: "10 tablets" } : {}),
    [config.prices]: [{ [config.provider]: "Example A", amount: 10.1 }, { [config.provider]: "Example B", amount: 20.2 }] };
}

test("every catalog validates multiple provider rows and rejects invalid or duplicate prices", () => {
  for (const [source, config] of Object.entries(feeCatalogs)) {
    assert.equal(feeInput(source).parse(input(source))[config.prices].length, 2);
    for (const rows of [[], [{ [config.provider]: "", amount: 10 }], [{ [config.provider]: "Example", amount: -1 }],
      [{ [config.provider]: "Example", amount: 1.001 }], [{ [config.provider]: "Example", amount: "10" }],
      [{ [config.provider]: "Example", amount: 10 }, { [config.provider]: " example ", amount: 20 }]]) {
      assert.equal(feeInput(source).safeParse({ ...input(source), [config.prices]: rows }).success, false);
    }
    assert.equal(feeInput(source).safeParse({ ...input(source), retailPrice: -1 }).success, false);
    assert.equal(feeInput(source).safeParse({ ...input(source), unknown: true }).success, false);
  }
});

test("all service providers reach benefit options and the selected amount is persisted", async () => {
  const options = feeOptions([{ _id: id, ...input("serviceFees") }], "serviceFees");
  assert.equal(options.length, 2);
  assert.equal(options[0].billCode, "TEST-1");
  const { source, feeId, provider, amount } = options[1];
  const data = resolveBenefit({ name: "Example benefit", description: "Synthetic", price: 40,
    services: [{ source, feeId, provider, amount }] }, options);
  assert.equal(data.cost, 20.2);
  assert.equal(data.services[0].provider, "Example B");
  await new Benefit(data).validate();
});

test("admin API creates and edits arrays in all catalogs, preserves legacy fields, and restricts access", async (t) => {
  t.mock.method(AuditLog, "create", async () => ({}));
  const stores = new Map(Object.keys(feeCatalogs).map((source) => [source, new Map()]));
  const app = express(); app.use(express.json());
  app.use("/fees", createFeeRouter({
    collection: (source) => {
      const records = stores.get(source);
      return {
        find: () => ({ sort: () => ({ toArray: async () => [...records.values()] }) }),
        insertOne: async (data) => { records.set(id, { ...data, _id: id }); return { insertedId: id }; },
        countDocuments: async (filter) => filter._id.$in.filter((key) => records.has(String(key))).length,
        deleteOne: async (filter) => ({ deletedCount: records.delete(String(filter._id)) ? 1 : 0 }),
        findOneAndUpdate: async (filter, update) => {
          const key = String(filter._id); if (!records.has(key)) return null;
          const doc = { ...records.get(key), ...update.$set };
          for (const field of Object.keys(update.$unset || {})) delete doc[field];
          records.set(key, doc); return doc;
        },
      };
    },
    authenticate: (req, res, next) => {
      if (!req.headers["x-test-role"]) return res.sendStatus(401);
      req.user = { id: "synthetic", role: req.headers["x-test-role"] }; next();
    }, authorize: requireRole("admin"), audit: async () => {},
  }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const request = (path, method = "GET", body, role = "admin") => fetch(`http://127.0.0.1:${server.address().port}/fees/${path}`, {
    method, headers: { "Content-Type": "application/json", ...(role ? { "x-test-role": role } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  assert.equal((await request("serviceFees", "GET", undefined, "")).status, 401);
  assert.equal((await request("users")).status, 404);
  assert.equal((await request("constructor")).status, 404);
  for (const [source, config] of Object.entries(feeCatalogs)) {
    for (const [path, method, body] of [[source, "GET"], [source, "POST", input(source)], [`${source}/${id}`, "PUT", input(source)]]) {
      assert.equal((await request(path, method, body, "user")).status, 403);
    }
    assert.equal((await request(source, "POST", input(source))).status, 201);
    assert.equal((await (await request(source)).json()).fees[0][config.prices].length, 2);
    stores.get(source).get(id).order = "legacy-order";
    const updated = input(source);
    updated[config.prices].push({ [config.provider]: "Example C", amount: 0 });
    const result = await (await request(`${source}/${id}`, "PUT", updated)).json();
    assert.equal(result.fee[config.prices].length, 3);
    assert.equal(result.fee.order, "legacy-order");
    updated[config.prices].splice(1, 1);
    assert.equal((await (await request(`${source}/${id}`, "PUT", updated)).json()).fee[config.prices].length, 2);
    assert.equal((await request(source, "POST", { ...input(source), [config.prices]: [] })).status, 400);
    assert.equal((await request(`${source}/bad`, "PUT", input(source))).status, 400);
    assert.equal((await request(`${source}/222222222222222222222222`, "PUT", input(source))).status, 404);
  }
  const discountFee = { name: "Discount", billcode: "D", description: "Selected services", pricingType: "discount",
    discount: { percent: 10, laboratoryFees: { mode: "allExcept", feeIds: [id] }, diagnosticFees: { mode: "selected", feeIds: [id] } } };
  const discounted = await (await request(`serviceFees/${id}`, "PUT", discountFee)).json();
  assert.equal(discounted.fee.discount.percent, 10);
  assert.equal(discounted.fee.servicePrices, undefined);
  assert.equal(discounted.fee.retailPrice, undefined);
  const stale = structuredClone(discountFee);
  stale.discount.diagnosticFees.feeIds = ["222222222222222222222222"];
  assert.equal((await request(`serviceFees/${id}`, "PUT", stale)).status, 400);
  const pricedAgain = await (await request(`serviceFees/${id}`, "PUT", input("serviceFees"))).json();
  assert.equal(pricedAgain.fee.discount, undefined);
  assert.equal(pricedAgain.fee.pricingType, undefined);
  assert.equal(pricedAgain.fee.servicePrices.length, 2);
  for (const source of Object.keys(feeCatalogs)) {
    assert.equal((await request(`${source}/${id}`, "DELETE", undefined, "")).status, 401);
    assert.equal((await request(`${source}/${id}`, "DELETE", undefined, "user")).status, 403);
    assert.equal((await request(`${source}/bad`, "DELETE")).status, 400);
    assert.equal((await request(`${source}/${id}`, "DELETE")).status, 200);
    assert.equal((await (await request(source)).json()).fees.length, 0);
    assert.equal((await request(`${source}/${id}`, "DELETE")).status, 404);
  }
});

test("Premium catalog import preserves existing entries and is repeatable", async (t) => {
  const records = [];
  const store = {
    findOne: async ({ $or }) => records.find((item) => item.importKey === $or[0].importKey ||
      (item.name === $or[1].name && item.strength === $or[1].strength && item.sizeType === $or[1].sizeType &&
       item.medicationPrices.some((price) => price.provider === $or[1]["medicationPrices.provider"]))) || null,
    updateOne: async (filter, update) => {
      if (records.some((item) => item.importKey === filter.importKey)) return { upsertedCount: 0 };
      records.push(update.$setOnInsert); return { upsertedCount: 1 };
    },
  };
  const app = express();
  app.use("/fees", createFeeRouter({ collection: () => store,
    authenticate: (req, res, next) => { req.user = { id: "synthetic", role: "admin" }; next(); },
    authorize: (req, res, next) => next(), audit: async () => {} }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const runImport = async () => (await fetch(`http://127.0.0.1:${server.address().port}/fees/medicationFees/import-premium`, { method: "POST" })).json();
  assert.deepEqual(await runImport(), { inserted: 41, skipped: 0 });
  assert.equal(records.find((item) => item.name === "SEMAGLUTIDE CAPSULES").medicationPrices[0].amount, null);
  records[0].medicationPrices[0].amount = 99;
  assert.deepEqual(await runImport(), { inserted: 0, skipped: 41 });
  assert.equal(records[0].medicationPrices[0].amount, 99);
});

test("unavailable import data does not prevent other fee routes from starting", async (t) => {
  const app = express();
  app.use("/fees", createFeeRouter({
    collection: () => ({ find: () => ({ sort: () => ({ toArray: async () => [] }) }) }),
    authenticate: (req, res, next) => { req.user = { id: "synthetic", role: "admin" }; next(); },
    authorize: (req, res, next) => next(), audit: async () => {},
    loadPremiumCatalog: async () => { throw new Error("missing catalog"); },
  }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/fees`;
  assert.equal((await fetch(`${base}/laboratoryFees`)).status, 200);
  const response = await fetch(`${base}/medicationFees/import-premium`, { method: "POST" });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).message, "Premium Health Care catalog is unavailable. Please try again later.");
});
