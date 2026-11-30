import { bindings, isAdmin } from "@/lib/server";
export async function POST(request: Request) {
  if (!(await isAdmin(request)))
    return new Response("Forbidden", { status: 403 });
  if (
    request.headers.get("origin") &&
    new URL(request.url).origin !== request.headers.get("origin")
  )
    return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const file = form.get("file");
  if (
    !(file instanceof File) ||
    file.size > 8 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    return Response.json(
      { error: "Choose a JPG, PNG or WebP under 8 MB." },
      { status: 400 },
    );
  const bytes = await file.arrayBuffer();
  const b = new Uint8Array(bytes);
  const valid =
    (file.type === "image/jpeg" && b[0] === 255 && b[1] === 216) ||
    (file.type === "image/png" && b[0] === 137 && b[1] === 80) ||
    (file.type === "image/webp" &&
      String.fromCharCode(...b.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...b.slice(8, 12)) === "WEBP");
  if (!valid)
    return Response.json(
      { error: "This image file is invalid." },
      { status: 400 },
    );
  const key = crypto.randomUUID();
  await bindings().BUCKET.put(key, bytes, {
    httpMetadata: { contentType: file.type },
  });
  return Response.json({ url: "/api/media/" + key });
}
