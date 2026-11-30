import { z } from "zod";
import { bindings, isAdmin } from "@/lib/server";
import { storageReport, referencedPhotos, CLEANUP_GRACE_MS, mediaKey } from "@/lib/storage";
const json = (data: unknown, status = 200) => Response.json(data, {status, headers: {"Cache-Control": "private, no-store"}});
async function allowed(request: Request, write = false) {
  return await isAdmin(request) && (!write || !request.headers.get("origin") || request.headers.get("origin") === new URL(request.url).origin);
}
export async function GET(request: Request) {
  if (!await allowed(request)) return json({error: "Store owner access required."},403);
  try { return json(await storageReport()); }
  catch { return json({error: "Storage could not be measured. Try refreshing in a moment."},503); }
}
export async function PUT(request: Request) {
  if (!await allowed(request,true)) return json({error: "Store owner access required."},403);
  try {
    const { photoBudgetMB } = z.object({photoBudgetMB: z.number().int().min(1).max(100000000).nullable()}).parse(await request.json());
    await bindings().DB.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind("photoBudgetMB", photoBudgetMB === null ? "" : String(photoBudgetMB)).run();
    return json({ok: true});
  } catch { return json({error: "Enter a whole number of MB, or leave it blank."},400); }
}
export async function DELETE(request: Request) {
  if (!await allowed(request,true)) return json({error: "Store owner access required."},403);
  try {
    const { keys } = z.object({keys: z.array(z.string().regex(mediaKey)).min(1).max(100)}).parse(await request.json());
    const references = await referencedPhotos();
    let removed = 0, freedBytes = 0, skipped = 0, failed = 0;
    for (const key of new Set(keys)) {
      if (references.has(key)) { skipped++; continue; }
      const file = await bindings().BUCKET.head(key);
      if (!file || file.uploaded.getTime() > Date.now() - CLEANUP_GRACE_MS) { skipped++; continue; }
      try { await bindings().BUCKET.delete(key); removed++; freedBytes += file.size; } catch { failed++; }
    }
    return json({ok: true, removed, freedBytes, skipped, failed});
  } catch { return json({error: "Could not clean these photos. Refresh the list and try again."},400); }
}
