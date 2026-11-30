import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs/promises";
import path from "node:path";
import ts from "typescript";
import { z } from "zod";
const deletedPhotos = [];
const storedFiles = new Map();
let storageListCalls = 0;
const overrides = new Map(),
  settings = new Map(),
  orders = new Map();
const DB = {
  prepare(sql) {
    let args = [];
    return {
      bind(...v) {
        args = v;
        return this;
      },
      async all() {
        if (sql.includes("UNION ALL")) return {results: [
          {kind: "orders", count: orders.size, bytes: [...orders.values()].reduce((n,o) => n + Buffer.byteLength(o.data),0)},
          {kind: "products", count: overrides.size, bytes: [...overrides.values()].reduce((n,d) => n + Buffer.byteLength(d),0)},
          {kind: "settings", count: settings.size, bytes: [...settings.values()].reduce((n,d) => n + Buffer.byteLength(d),0)},
        ]};
        if (sql.includes("product_overrides"))
          return { results: [...overrides.values()].map((data) => ({ data })) };
        if (sql.includes("FROM settings"))
          return {
            results: [...settings].map(([key, value]) => ({ key, value })),
          };
        if (sql.includes("FROM orders"))
          return { results: [...orders.values()] };
        throw Error(sql);
      },
      async first() {
        return orders.get(args[0]) || null;
      },
      async run() {
        if (sql.startsWith("INSERT INTO product_overrides"))
          overrides.set(args[0], args[1]);
        else if (sql.startsWith("INSERT INTO settings"))
          settings.set(args[0], args[1]);
        else if (sql.startsWith("INSERT OR IGNORE INTO orders"))
          orders.set(args[0], {
            id: args[0],
            data: args[1],
            created_at: args[2],
            status: args[3],
          });
        else if (sql.startsWith("DELETE FROM product_overrides")) overrides.delete(args[0]);
        else if (sql.startsWith("DELETE FROM orders")) orders.delete(args[0]);
        else if (sql.startsWith("UPDATE orders")) {
          const o = orders.get(args[1]);
          if (o) o.status = args[0];
        } else throw Error(sql);
        return { success: true };
      },
    };
  },
  async batch(statements) {
    return Promise.all(statements.map((s) => s.run()));
  },
};
const context = vm.createContext({
  Request,
  Response,
  URL,
  console,
  crypto,
  File,
  FormData,
  Uint8Array,
});
const cache = new Map();
const synthetic = (key, exports) => {
  if (!cache.has(key)) {
    const mod = new vm.SyntheticModule(
      Object.keys(exports),
      function () {
        for (const [k, v] of Object.entries(exports)) this.setExport(k, v);
      },
      { context },
    );
    cache.set(key, mod);
  }
  return cache.get(key);
};
async function get(file) {
  if (cache.has(file)) return cache.get(file);
  const code = ts.transpileModule(await fs.readFile(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const m = new vm.SourceTextModule(code, { context, identifier: file });
  cache.set(file, m);
  await m.link(async (spec, parent) => {
    if (spec === "cloudflare:workers")
      return synthetic(spec, { env: { DB, BUCKET: {
        put: async () => {},
        delete: async key => { deletedPhotos.push(key); storedFiles.delete(key); },
        head: async key => storedFiles.get(key) || null,
        list: async ({cursor}) => { storageListCalls++; const offset = Number(cursor || 0); const files = [...storedFiles.values()]; return { objects: files.slice(offset,offset+1), truncated: offset+1 < files.length, cursor: String(offset+1) }; },
      } } });
    if (spec === "zod") return synthetic(spec, { z });
    let dest = spec.startsWith("@/")
      ? path.resolve(spec.slice(2))
      : path.resolve(path.dirname(parent.identifier), spec);
    if (!path.extname(dest)) dest += ".ts";
    return get(dest);
  });
  return m;
}
const server = await get(path.resolve("lib/server.ts"));
await server.evaluate();
const catalogRoute = await get(path.resolve("app/api/catalog/route.ts"));
await catalogRoute.evaluate();
const orderRoute = await get(path.resolve("app/api/orders/route.ts"));
await orderRoute.evaluate();
const uploads = await get(path.resolve("app/api/upload/route.ts"));
await uploads.evaluate();
const admin = {
  "oai-authenticated-user-email": "anasabubakar1211@gmail.com",
  "Content-Type": "application/json",
  origin: "https://store.test",
};
const req = (url, method = "GET", body, headers = {}) =>
  new Request("https://store.test" + url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const original = (await server.namespace.readCatalog())[0];
assert.equal(
  (await catalogRoute.namespace.PUT(req("/api/catalog", "PUT", original)))
    .status,
  403,
);
assert.equal((await orderRoute.namespace.GET(req("/api/orders"))).status, 403);
assert.equal(
  (await uploads.namespace.POST(req("/api/upload", "POST", {}))).status,
  403,
);
const draft = {
  ...original,
  id: "test-draft",
  name: "Test draft",
  status: "draft",
  measurements: { lens: 54, bridge: 18, temple: 145 },
  variants: [
    { ...original.variants[0], gallery: [original.variants[0].image] },
  ],
};
assert.equal(
  (await catalogRoute.namespace.PUT(req("/api/catalog", "PUT", draft, admin)))
    .status,
  200,
);
assert.ok(
  !(await server.namespace.readCatalog()).some((p) => p.id === draft.id),
  "draft excluded from storefront",
);
assert.ok(
  (await server.namespace.readCatalog(true)).some((p) => p.id === draft.id),
  "draft retained for owner",
);
let response = await catalogRoute.namespace.GET(req("/api/catalog?manage=1"));
assert.ok(
  !(await response.json()).products.some((p) => p.id === draft.id),
  "manage flag cannot expose drafts without owner auth",
);
response = await catalogRoute.namespace.GET(
  req("/api/catalog?manage=1", "GET", undefined, admin),
);
assert.ok((await response.json()).products.some((p) => p.id === draft.id));
const payload = {
  key: crypto.randomUUID(),
  name: "Local test customer",
  phone: "08000000000",
  email: "",
  address: "Local test address",
  items: [
    {
      productId: draft.id,
      variantId: draft.variants[0].id,
      qty: 1,
      addon: false,
    },
  ],
};
assert.equal(
  (await orderRoute.namespace.POST(req("/api/orders", "POST", payload))).status,
  400,
  "hidden product cannot be ordered",
);
assert.equal(
  (
    await catalogRoute.namespace.PUT(
      req("/api/catalog", "PUT", { ...draft, status: "published" }, admin),
    )
  ).status,
  200,
);
assert.equal(
  (await orderRoute.namespace.POST(req("/api/orders", "POST", payload))).status,
  200,
);
assert.equal(orders.size, 1);
assert.equal(
  (await orderRoute.namespace.POST(req("/api/orders", "POST", payload))).status,
  200,
);
assert.equal(orders.size, 1, "same request key does not duplicate order");
assert.equal(
  (
    await catalogRoute.namespace.PUT(
      req("/api/catalog", "PUT", { ...draft, status: "archived" }, admin),
    )
  ).status,
  200,
);
assert.ok(
  !(await server.namespace.readCatalog()).some((p) => p.id === draft.id),
  "archive excluded but recoverable",
);
assert.equal(
  (
    await catalogRoute.namespace.PUT(
      req(
        "/api/catalog",
        "PUT",
        {
          ...draft,
          variants: [
            {
              ...draft.variants[0],
              gallery: ["https://unknown.example/image.png"],
            },
          ],
        },
        admin,
      ),
    )
  ).status,
  400,
  "gallery only accepts managed image paths",
);
assert.equal(
  (
    await catalogRoute.namespace.PUT(
      req("/api/catalog", "PUT", draft, {
        ...admin,
        origin: "https://other.test",
      }),
    )
  ).status,
  403,
  "cross-origin write rejected",
);
assert.equal(
  (
    await catalogRoute.namespace.POST(
      req(
        "/api/catalog",
        "POST",
        {
          whatsapp: "2349021785188",
          deliveryNote: "Test delivery",
          returnsNote: "Test returns",
          careNote: "Test care",
        },
        admin,
      ),
    )
  ).status,
  200,
);
assert.equal(
  (await server.namespace.readSettings()).returnsNote,
  "Test returns",
);
console.log(
  "Passed store checks: owner authorization, private drafts, publication, archives, order validation, idempotency, gallery validation, origin checks and saved settings.",
);

for (const route of [catalogRoute, orderRoute]) {
  assert.equal((await route.namespace.DELETE(req("/api/test", "DELETE", { id: payload.key }))).status, 403);
  assert.equal((await route.namespace.DELETE(req("/api/test", "DELETE", { id: payload.key }, { ...admin, origin: "https://evil.test" }))).status, 403);
}
const sharedPhoto = "/api/media/" + crypto.randomUUID();
const exclusivePhoto = "/api/media/" + crypto.randomUUID();
const withPhotos = { ...draft, variants: [{ ...draft.variants[0], image: sharedPhoto, gallery: [exclusivePhoto] }] };
await catalogRoute.namespace.PUT(req("/api/catalog", "PUT", withPhotos, admin));
await catalogRoute.namespace.PUT(req("/api/catalog", "PUT", { ...withPhotos, id: "shared-photo", variants: [{ ...withPhotos.variants[0], gallery: [] }] }, admin));
assert.equal((await catalogRoute.namespace.DELETE(req("/api/catalog", "DELETE", { id: draft.id }, admin))).status, 200);
assert.equal(overrides.has(draft.id), false, "custom product row removed");
assert.deepEqual(deletedPhotos, [exclusivePhoto.split("/").pop()], "shared uploaded photo preserved; unused photo removed");
assert.equal(orders.size, 1, "product deletion retains past orders");
assert.equal((await catalogRoute.namespace.DELETE(req("/api/catalog", "DELETE", { id: original.id }, admin))).status, 200);
assert.ok(!(await server.namespace.readCatalog(true)).some(p => p.id === original.id), "bundled product remains deleted for both owner and shop");
assert.ok(JSON.parse(overrides.get(original.id)).deleted, "only small deletion marker retained");
assert.equal((await orderRoute.namespace.DELETE(req("/api/orders", "DELETE", { id: "invalid" }, admin))).status, 400);
assert.equal((await orderRoute.namespace.DELETE(req("/api/orders", "DELETE", { id: payload.key }, admin))).status, 200);
assert.equal(orders.size, 0, "order and customer details removed");
console.log("Passed deletion checks: owner-only, origin checks, persistent seed removal, real row deletion, safe media cleanup and retained order history.");

const storageRoute = await get(path.resolve("app/api/storage/route.ts"));
await storageRoute.evaluate();
for (const method of ["GET", "PUT", "DELETE"]) {
  assert.equal((await storageRoute.namespace[method](req("/api/storage", method, method === "GET" ? undefined : {}))).status, 403, "storage tools are owner-only");
}
for (const method of ["PUT", "DELETE"]) {
  assert.equal((await storageRoute.namespace[method](req("/api/storage", method, {}, {...admin, origin: "https://other.test"}))).status,403);
}
const old = new Date(Date.now() - 48*60*60*1000);
const oldUnused = crypto.randomUUID();
const recentUnused = crypto.randomUUID();
const usedKey = sharedPhoto.split("/").pop();
storedFiles.set(oldUnused,{key:oldUnused,size:800000,uploaded:old});
storedFiles.set(recentUnused,{key:recentUnused,size:20000,uploaded:new Date()});
storedFiles.set(usedKey,{key:usedKey,size:100000,uploaded:old});
let storageResponse = await storageRoute.namespace.GET(req("/api/storage","GET",undefined,admin));
assert.equal(storageResponse.headers.get("Cache-Control"),"private, no-store");
let storage = await storageResponse.json();
assert.equal(storage.uploads.bytes,920000,"sum every object across pages");
assert.equal(storage.uploads.count,3);
assert.equal(storage.complete,true);
assert.ok(storageListCalls >= 3,"follow cursor even when page has fewer than 1000 objects");
assert.equal(storage.uploads.unusedCount,1,"exclude referenced and recent files");
assert.equal(storage.uploads.unusedBytes,800000);
assert.equal(storage.budget.remainingBytes,null,"do not invent hosting allowance");
assert.equal(storage.budget.status,"unconfigured");
assert.equal((await storageRoute.namespace.PUT(req("/api/storage","PUT",{photoBudgetMB:1},admin))).status,200);
storage = await (await storageRoute.namespace.GET(req("/api/storage","GET",undefined,admin))).json();
assert.equal(storage.budget.status,"warning");
assert.equal(storage.budget.remainingBytes,1048576-920000);
assert.equal((await storageRoute.namespace.PUT(req("/api/storage","PUT",{photoBudgetMB:-1},admin))).status,400);
let cleaned = await (await storageRoute.namespace.DELETE(req("/api/storage","DELETE",{keys:[oldUnused,recentUnused,usedKey]},admin))).json();
assert.equal(cleaned.removed,1);
assert.equal(cleaned.freedBytes,800000);
assert.equal(cleaned.skipped,2);
assert.ok(storedFiles.has(recentUnused),"protect open-editor recent uploads");
assert.ok(storedFiles.has(usedKey),"protect photos referenced by archived or draft products");
assert.equal((await storageRoute.namespace.DELETE(req("/api/storage","DELETE",{keys:["../../secret"]},admin))).status,400);
assert.equal((await storageRoute.namespace.PUT(req("/api/storage","PUT",{photoBudgetMB:null},admin))).status,200);
console.log("Passed storage checks: private measurements, paginated totals, truthful unknown limits, saved budgets, input checks and cleanup protection for recent/referenced photos.");
