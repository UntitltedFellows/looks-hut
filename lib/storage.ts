import { bindings, readCatalog, readSettings } from "./server";
export const UPLOAD_MAX_BYTES = 8 * 1024 * 1024;
export const CLEANUP_GRACE_MS = 24 * 60 * 60 * 1000;
export const mediaKey = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
export async function referencedPhotos() {
  const products = await readCatalog(true);
  return new Set(products.flatMap(p => p.variants.flatMap(v => [v.image, ...(v.gallery || [])])).filter(url => url.startsWith("/api/media/")).map(url => url.slice(11)));
}
export async function storageReport() {
  const [references, settings, records] = await Promise.all([
    referencedPhotos(), readSettings(),
    bindings().DB.prepare(`SELECT 'orders' AS kind, COUNT(*) AS count, COALESCE(SUM(LENGTH(CAST(data AS BLOB))),0) AS bytes FROM orders
      UNION ALL SELECT 'products' AS kind, COUNT(*) AS count, COALESCE(SUM(LENGTH(CAST(data AS BLOB))),0) AS bytes FROM product_overrides
      UNION ALL SELECT 'settings' AS kind, COUNT(*) AS count, COALESCE(SUM(LENGTH(CAST(value AS BLOB))),0) AS bytes FROM settings`).all<{kind: string; count: number; bytes: number}>(),
  ]);
  let bytes = 0, count = 0, unusedBytes = 0, unusedCount = 0, recentBytes = 0, cursor: string | undefined;
  let complete = false;
  const largest: {key: string; bytes: number; uploaded: string; used: boolean}[] = [];
  const unused: {key: string; bytes: number; uploaded: string}[] = [];
  const cutoff = Date.now() - CLEANUP_GRACE_MS;
  // Bound work for unusually large buckets; partial scans never claim an exact total.
  for (let page = 0; page < 50; page++) {
    const batch = await bindings().BUCKET.list({ limit: 1000, ...(cursor ? { cursor } : {}) });
    for (const file of batch.objects) {
      bytes += file.size; count++;
      const used = references.has(file.key);
      const uploaded = file.uploaded.toISOString();
      largest.push({key: file.key, bytes: file.size, uploaded, used});
      largest.sort((a,b) => b.bytes - a.bytes); largest.length = Math.min(10, largest.length);
      if (!used && mediaKey.test(file.key)) {
        if (file.uploaded.getTime() <= cutoff) {
          unusedBytes += file.size; unusedCount++;
          unused.push({key: file.key, bytes: file.size, uploaded});
          unused.sort((a,b) => b.bytes - a.bytes); unused.length = Math.min(100, unused.length);
        } else recentBytes += file.size;
      }
    }
    if (!batch.truncated) { complete = true; break; }
    cursor = batch.cursor;
  }
  const configuredMB = Number((settings as Record<string,string>).photoBudgetMB);
  const budgetBytes = Number.isFinite(configuredMB) && configuredMB >= 1 ? configuredMB * 1024 * 1024 : null;
  const ratio = budgetBytes ? bytes / budgetBytes : null;
  return {
    checkedAt: new Date().toISOString(), complete,
    uploads: { bytes, count, unusedBytes, unusedCount, recentBytes, largest, unused },
    records: records.results,
    budget: { bytes: budgetBytes, percent: ratio === null ? null : ratio * 100, remainingBytes: budgetBytes === null || !complete ? null : Math.max(0,budgetBytes-bytes), status: ratio === null ? "unconfigured" : ratio >= 1 ? "full" : ratio >= .9 ? "critical" : ratio >= .75 ? "warning" : "healthy" },
    maxUploadBytes: UPLOAD_MAX_BYTES,
  };
}
