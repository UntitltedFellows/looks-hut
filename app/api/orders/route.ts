import { bindings, readCatalog, isAdmin } from "@/lib/server";
import { z } from "zod";
export async function POST(request: Request) {
  try {
    const payload = z
      .object({
        key: z.string().uuid(),
        name: z.string().trim().min(2).max(120),
        phone: z
          .string()
          .trim()
          .regex(/^\+?[\d\s()-]{7,25}$/),
        email: z.string().email().or(z.literal("")),
        address: z.string().trim().min(8).max(700),
        items: z
          .array(
            z.object({
              productId: z.string(),
              variantId: z.string(),
              qty: z.number().int().min(1).max(10),
              addon: z.boolean(),
            }),
          )
          .min(1)
          .max(30),
      })
      .parse(await request.json());
    const existing = await bindings()
      .DB.prepare("SELECT id FROM orders WHERE id=?")
      .bind(payload.key)
      .first();
    if (existing) return Response.json({ id: payload.key });
    const products = await readCatalog();
    const seen = new Map<string, number>();
    const items = payload.items.map((i) => {
      const p = products.find((p) => p.id === i.productId);
      const v = p?.variants.find((v) => v.id === i.variantId);
      if (!p || !v || p.price === null) throw Error("Item unavailable");
      const k = p.id + v.id;
      const qty = (seen.get(k) || 0) + i.qty;
      seen.set(k, qty);
      if (v.stock !== null && qty > v.stock) throw Error("Stock changed");
      return {
        ...i,
        name: p.name,
        variant: v.name,
        unitPrice: p.price + (i.addon && p.addon ? p.addon.price : 0),
      };
    });
    const total = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
    await bindings()
      .DB.prepare(
        "INSERT OR IGNORE INTO orders(id,data,created_at,status) VALUES(?,?,?,?)",
      )
      .bind(
        payload.key,
        JSON.stringify({ ...payload, items, total }),
        new Date().toISOString(),
        "requested",
      )
      .run();
    return Response.json({ id: payload.key, total });
  } catch {
    return Response.json(
      {
        error:
          "Please check your details and item availability, then try again.",
      },
      { status: 400 },
    );
  }
}
export async function GET(request: Request) {
  if (!(await isAdmin(request)))
    return new Response("Forbidden", { status: 403 });
  const { results } = await bindings()
    .DB.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 100")
    .all();
  return Response.json(
    results.map((r: any) => ({ ...r, data: JSON.parse(r.data) })),
  );
}
export async function PATCH(request: Request) {
  if (!(await isAdmin(request)))
    return new Response("Forbidden", { status: 403 });
  if (
    request.headers.get("origin") &&
    new URL(request.url).origin !== request.headers.get("origin")
  )
    return new Response("Forbidden", { status: 403 });
  try {
    const { id, status } = z
      .object({
        id: z.string().uuid(),
        status: z.enum([
          "requested",
          "contacted",
          "dispatched",
          "completed",
          "cancelled",
        ]),
      })
      .parse(await request.json());
    await bindings()
      .DB.prepare("UPDATE orders SET status=? WHERE id=?")
      .bind(status, id)
      .run();
    return Response.json({ ok: true });
  } catch {
    return new Response("Invalid request", { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdmin(request))) return Response.json({ error: "Store owner access required." }, { status: 403 });
  if (request.headers.get("origin") && request.headers.get("origin") !== new URL(request.url).origin)
    return new Response("Forbidden", { status: 403 });
  try {
    const { id } = z.object({ id: z.string().uuid() }).parse(await request.json());
    await bindings().DB.prepare("DELETE FROM orders WHERE id=?").bind(id).run();
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Could not delete this order. Try again." }, { status: 400 });
  }
}
