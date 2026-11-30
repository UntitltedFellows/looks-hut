import { env } from "cloudflare:workers";
import { catalog, type Product } from "./catalog";
export const bindings = () =>
  env as unknown as { DB: D1Database; BUCKET: R2Bucket; ADMIN_EMAILS?: string };
export async function isAdmin(request: Request) {
  const email = request.headers
    .get("oai-authenticated-user-email")
    ?.toLowerCase();
  const allowed = (bindings().ADMIN_EMAILS || "anasabubakar1211@gmail.com")
    .toLowerCase()
    .split(",")
    .map((x) => x.trim());
  return Boolean(email && allowed.includes(email));
}
export async function readCatalog(includeHidden = false): Promise<Product[]> {
  const { results } = await bindings()
    .DB.prepare("SELECT data FROM product_overrides")
    .all<{ data: string }>();
  const products = new Map(catalog.map((p) => [p.id, p]));
  for (const row of results) {
    const p = JSON.parse(row.data) as Product & { deleted?: boolean };
    if (p.deleted) products.delete(p.id);
    else products.set(p.id, p);
  }
  return Array.from(products.values()).filter(
    (p) => includeHidden || !p.status || p.status === "published",
  );
}
export async function readSettings() {
  const { results } = await bindings()
    .DB.prepare("SELECT key,value FROM settings")
    .all<{ key: string; value: string }>();
  return {
    whatsapp: "2349021785188",
    ...Object.fromEntries(results.map((r) => [r.key, r.value])),
  };
}
