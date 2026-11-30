import { readCatalog, readSettings, isAdmin, bindings } from "@/lib/server";
import { z } from "zod";
export async function GET(request: Request) {
  try {
    return Response.json({
      products: await readCatalog(
        new URL(request.url).searchParams.get("manage") === "1" &&
          (await isAdmin(request)),
      ),
      settings: await readSettings(),
      admin: await isAdmin(request),
    });
  } catch {
    return Response.json(
      { error: "The catalogue is temporarily unavailable." },
      { status: 503 },
    );
  }
}
const imagePath = z
  .string()
  .refine(
    (x) =>
      /^\/products\/[a-zA-Z0-9_.-]+$/.test(x) ||
      /^\/api\/media\/[a-f0-9-]{36}$/.test(x),
  );
const variant = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(100),
  color: z.string().regex(/^#[\da-f]{6}$/i),
  image: imagePath,
  gallery: z.array(imagePath).max(8).optional(),
  stock: z.number().int().min(0).nullable(),
});
const product = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{1,80}$/),
    name: z.string().min(1).max(100),
    category: z.string().min(1).max(80),
    price: z.number().int().positive().max(100000000).nullable(),
    description: z.string().max(1500),
    included: z.string().max(500),
    shape: z.enum([
      "square",
      "cat",
      "geometric",
      "shield",
      "spiral",
      "anklet",
      "watch",
      "necklace",
      "earrings",
    ]),
    variants: z.array(variant).min(1).max(30),
    featured: z.boolean().optional(),
    status: z.enum(["published", "draft", "archived"]).optional(),
    measurements: z
      .object({
        lens: z.number().min(20).max(90).nullable(),
        bridge: z.number().min(5).max(40).nullable(),
        temple: z.number().min(80).max(200).nullable(),
      })
      .optional(),
    addon: z
      .object({ name: z.string().max(80), price: z.number().int().positive() })
      .optional(),
  })
  .refine(
    (p) => new Set(p.variants.map((v) => v.id)).size === p.variants.length,
  );
export async function PUT(request: Request) {
  if (!(await isAdmin(request)))
    return Response.json(
      { error: "Store owner access required." },
      { status: 403 },
    );
  if (
    request.headers.get("origin") &&
    new URL(request.url).origin !== request.headers.get("origin")
  )
    return new Response("Forbidden", { status: 403 });
  try {
    const data = product.parse(await request.json());
    await bindings()
      .DB.prepare(
        "INSERT INTO product_overrides(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
      )
      .bind(data.id, JSON.stringify(data))
      .run();
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Check the product details and try again." },
      { status: 400 },
    );
  }
}
export async function POST(request: Request) {
  if (!(await isAdmin(request)))
    return new Response("Forbidden", { status: 403 });
  if (
    request.headers.get("origin") &&
    new URL(request.url).origin !== request.headers.get("origin")
  )
    return new Response("Forbidden", { status: 403 });
  try {
    const data = z
      .object({
        whatsapp: z
          .string()
          .regex(/^\d{10,15}$/)
          .or(z.literal("")),
        deliveryNote: z.string().max(500),
        returnsNote: z.string().max(1500).optional(),
        careNote: z.string().max(1500).optional(),
      })
      .parse(await request.json());
    await bindings().DB.batch(
      Object.entries(data).map(([k, v]) =>
        bindings()
          .DB.prepare(
            "INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
          )
          .bind(k, v),
      ),
    );
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Enter a valid international WhatsApp number." },
      { status: 400 },
    );
  }
}
