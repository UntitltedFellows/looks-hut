"use client";
import { useEffect, useState } from "react";
import { HardDrive, RefreshCw, Trash2, Image, Database, ShieldCheck, Save, AlertTriangle } from "lucide-react";
import type { storageReport } from "@/lib/storage";
type Report = Awaited<ReturnType<typeof storageReport>>;
export const bytesLabel = (n: number) => n < 1024 ? `${n} B` : n < 1024 ** 2 ? `${(n / 1024).toFixed(1)} KB` : n < 1024 ** 3 ? `${(n / 1024 ** 2).toFixed(1)} MB` : `${(n / 1024 ** 3).toFixed(2)} GB`;
export default function StoragePanel({ compact = false, onOpen, revision = 0, cleanupLocked = false }: {compact?: boolean; onOpen?: () => void; revision?: number; cleanupLocked?: boolean}) {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [budget, setBudget] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/storage", {cache: "no-store"});
      const data = await response.json() as Report & {error?: string};
      if (!response.ok) throw Error(data.error || "Could not check storage.");
      setReport(data); setBudget(data.budget.bytes === null ? "" : String(data.budget.bytes / 1024 ** 2)); setSelected([]);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not check storage."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [revision]);
  async function act(method: "PUT" | "DELETE", body: unknown) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/storage", {method, headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
      const result = await response.json() as {error?: string; removed: number; freedBytes: number; skipped: number; failed: number};
      if (!response.ok) throw Error(result.error || "Could not update storage.");
      setMessage(method === "PUT" ? "Photo budget saved. This does not change your hosting plan." : `${result.removed} photos removed. ${bytesLabel(result.freedBytes)} freed.${result.skipped ? ` ${result.skipped} photos protected or already removed.` : ""}${result.failed ? ` ${result.failed} could not be removed; try again.` : ""}`);
      await load();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Please try again."); }
    finally { setBusy(false); }
  }
  const selectedBytes = report?.uploads.unused.filter(f => selected.includes(f.key)).reduce((n,f) => n+f.bytes,0) || 0;
  const status = report?.budget.status;
  const caution = status === "warning" || status === "critical" || status === "full";
  const advice = !report ? "" : !report.complete ? "This is a partial scan. Usage is at least this amount. Ask your developer to check the full hosting usage before adding a large batch." : status === "unconfigured" ? "Usage is measured, but your hosting allowance is not connected. Add a photo budget below to see remaining space and alerts." : status === "full" ? "Your photo budget is used up. Remove unused uploads or arrange more space before adding another batch." : status === "critical" ? "Nearly at your photo budget. Clean unused uploads now and get an upgrade ready if you still need more room." : status === "warning" ? "Time to plan ahead. Review unused uploads and check your hosting plan before your next big photo upload." : "Room within your photo budget. You can keep uploading; smaller photos will make it last longer.";
  return <section className={`admin-panel storage-panel ${compact ? "storage-compact" : ""}`} aria-label="Store storage">
    <div className="storage-heading"><div><p className="eyebrow"><HardDrive size={16}/> STORAGE</p><h2>{compact ? "Your storage" : "Storage & cleanup"}</h2></div><button type="button" className="try-button" disabled={loading || busy} onClick={() => void load()}><RefreshCw size={16}/>{loading ? "Checking…" : "Refresh"}</button></div>
    {error && <p role="alert" className="storage-notice">{error} {report && "Previous readings are shown below."}</p>}
    {!report && !error && <p role="status">Checking uploaded photos and saved records…</p>}
    {report && <>
      <div className="storage-reading"><strong>{report.complete ? "" : "At least "}{bytesLabel(report.uploads.bytes)}</strong><span>uploaded photos · {report.uploads.count.toLocaleString()} files</span></div>
      <div className={`storage-track ${caution ? "storage-warning" : ""} ${report.budget.bytes === null ? "storage-unknown" : ""}`} role={report.budget.bytes === null ? undefined : "progressbar"} aria-label="Photo budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={report.budget.percent === null ? undefined : Math.min(100,Math.round(report.budget.percent))} aria-valuetext={report.budget.percent === null ? undefined : `${report.budget.percent.toFixed(1)}% of configured photo budget`}><span style={{width: `${Math.min(100, report.budget.percent || 0)}%`}}/></div>
      <div className="storage-budget-line"><span>{report.budget.percent === null ? "Allowance not set" : `${report.budget.percent.toFixed(1)}% of ${bytesLabel(report.budget.bytes!)} photo budget`}</span><span>{report.budget.remainingBytes === null ? "Remaining space unknown" : `${bytesLabel(report.budget.remainingBytes)} left in budget`}</span></div>
      <p className={`storage-notice ${caution ? "storage-caution" : ""}`}>{caution ? <AlertTriangle size={19}/> : <ShieldCheck size={19}/>}<span>{advice}</span></p>
      <p className="admin-note">Last checked {new Date(report.checkedAt).toLocaleString("en-NG", {timeZone: "Africa/Lagos"})}. Photo budget is a planning limit, not a live hosting quota. Website files and provider backups are not included.</p>
      {compact ? <button type="button" className="try-button" onClick={onOpen}><HardDrive size={17}/> Manage storage · {bytesLabel(report.uploads.unusedBytes)} available to clean</button> : <>
        <div className="storage-stats">
          <article><Image size={21}/><strong>{bytesLabel(report.uploads.unusedBytes)}</strong><span>{report.uploads.unusedCount} unused uploads older than 24 hours</span></article>
          <article><Database size={21}/><strong>{bytesLabel(report.records.reduce((n,r) => n+r.bytes,0))}</strong><span>Saved record contents · excludes database overhead and backups</span></article>
          <article><ShieldCheck size={21}/><strong>{report.records.find(r => r.kind === "orders")?.count || 0}</strong><span>Orders saved. Keep any records you still need.</span></article>
        </div>
        <form className="storage-budget-form" onSubmit={e => {e.preventDefault(); void act("PUT", {photoBudgetMB: budget === "" ? null : Number(budget)});}}>
          <label>Photo budget in MB<input type="number" min="1" max="100000000" step="1" placeholder="Enter the allowance from your hosting plan" value={budget} onChange={e => setBudget(e.target.value)}/></label>
          <button className="try-button" disabled={busy || loading}><Save size={17}/> Save budget</button>
          <p className="admin-note">Ask your developer or check the hosting dashboard for your allowance. Leave blank if unknown. Alerts start at 75%; upgrade planning becomes urgent at 90%. Saving a higher number does not buy more storage.</p>
        </form>
        <div className="storage-cleanup"><h3><Trash2 size={19}/> Unused uploads</h3><p>These photos are not attached to any saved product, including drafts and archived products. New uploads get 24 hours before they can appear here. Save or discard all open product edits before cleaning up.</p>
          {cleanupLocked && <p className="storage-notice">Save or discard your product edits first. Cleanup is paused.</p>}
          {report.uploads.unused.length > 0 ? <>
            <label className="storage-select-all"><input type="checkbox" disabled={busy || cleanupLocked} checked={selected.length === report.uploads.unused.length} onChange={e => setSelected(e.target.checked ? report.uploads.unused.map(f => f.key) : [])}/> Select these {report.uploads.unused.length} photos{report.uploads.unusedCount > 100 ? " (first 100; refresh after cleanup for more)" : ""}</label>
            <div className="storage-files">{report.uploads.unused.map(file => <label className="storage-file" key={file.key}><input type="checkbox" disabled={busy || cleanupLocked} checked={selected.includes(file.key)} onChange={e => setSelected(xs => e.target.checked ? [...xs,file.key] : xs.filter(k => k !== file.key))}/><img loading="lazy" src={`/api/media/${file.key}`} alt="Unused uploaded photo"/><span>{bytesLabel(file.bytes)}<small>{new Date(file.uploaded).toLocaleDateString("en-NG")}</small></span></label>)}</div>
            <button type="button" className="danger-button" disabled={!selected.length || busy || loading || cleanupLocked} onClick={() => {if (window.confirm(`Permanently delete ${selected.length} unused photos (${bytesLabel(selectedBytes)})? Make sure they are not needed in an open product editor. This cannot be undone.`)) void act("DELETE", {keys:selected});}}><Trash2 size={17}/> Delete {selected.length || "selected"} photos · {bytesLabel(selectedBytes)}</button>
          </> : <p className="storage-empty">No old unused uploads found. Photos attached to products stay protected.</p>}
        </div>
        <div className="storage-tips"><h3>Make your space last longer</h3><ul><li>Use WebP or JPG and aim for 200–500 KB per product photo. Keep details clear; avoid uploading the full camera original.</li><li>Remove extra gallery pictures you no longer need, save the product, then return here after 24 hours to clean them up.</li><li>Archiving hides a product but keeps its photos. Deleting a product can free its unused uploaded photos.</li><li>Old orders usually use little space. Delete only records you no longer need. Database space may be reused internally rather than showing a smaller hosting bill straight away.</li><li>At 75% of your photo budget, review storage. At 90%, contact your developer to confirm and arrange a hosting upgrade.</li></ul></div>
        <div className="storage-cache"><h3>Cache is different from storage</h3><p>Your browser keeps temporary copies to load the shop faster. Clearing them does not free photo storage on the server. Hosting caches and backups are managed by the hosting provider.</p><button type="button" className="try-button" disabled={busy} onClick={async () => {
          setBusy(true);
          try { const names = "caches" in window ? await caches.keys() : []; const appCaches = names.filter(n => n.startsWith("looks-hut-")); await Promise.all(appCaches.map(n => caches.delete(n))); setMessage(appCaches.length ? "Temporary LOOKS HUT app cache cleared on this device. Your bag and saved products were kept." : "No temporary LOOKS HUT app cache found on this device. To clear browser image copies, use your browser’s cached images and files setting. Your bag and saved products were kept."); }
          catch { setMessage("Your browser does not allow app cache cleanup here. Use its cached images and files setting instead."); } finally { setBusy(false); }
        }}><RefreshCw size={17}/> Clear temporary app cache</button></div>
      </>}
    </>}
    {message && <p className="studio-result" role="status">{message}</p>}
  </section>;
}
