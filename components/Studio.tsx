"use client";
import { useEffect, useState } from "react";
import {
  Plus,
  ArrowUpRight,
  Save,
  Copy,
  Archive,
  Search,
  Package,
  ShoppingBag,
  SlidersHorizontal,
  LayoutDashboard,
  Download,
  X,
  ArrowLeft,
  RefreshCw,
  Trash2,
  HardDrive,
  Phone,
  Mail,
} from "lucide-react";
import StoragePanel from "./StoragePanel";
import { money, type Product, type Variant } from "@/lib/catalog";
type Order = {
  id: string;
  created_at: string;
  status: string;
  data: {
    name: string;
    phone: string;
    email: string;
    address: string;
    total: number;
    items: { qty: number; name: string; variant: string; unitPrice: number }[];
  };
};
type Settings = {
  whatsapp: string;
  deliveryNote: string;
  returnsNote: string;
  careNote: string;
};
const categories = [
  "Sunglasses",
  "Optical frames",
  "Necklaces",
  "Earrings",
  "Bracelets",
  "Anklets",
  "Watches",
];
const statuses = [
  "requested",
  "contacted",
  "dispatched",
  "completed",
  "cancelled",
];
const statusOf = (p: Product) => p.status || "published";
const blankVariant = (): Variant => ({
  id: crypto.randomUUID(),
  name: "",
  color: "#151515",
  image: "/products/placeholder.svg",
  stock: 0,
});
const blankProduct = (): Product => ({
  id: "piece-" + crypto.randomUUID(),
  name: "",
  category: "Sunglasses",
  price: null,
  description: "",
  included: "",
  shape: "square",
  status: "draft",
  variants: [blankVariant()],
});
const csv = (v: unknown) => '"' + String(v ?? "").replaceAll('"', '""') + '"';
function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function Studio() {
  const [products, setProducts] = useState<Product[]>([]),
    [orders, setOrders] = useState<Order[]>([]);
  const [edit, setEdit] = useState<Product | null>(null),
    [saved, setSaved] = useState("");
  const [tab, setTab] = useState("Overview"),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all");
  const [settings, setSettings] = useState<Settings>({
    whatsapp: "",
    deliveryNote: "",
    returnsNote: "",
    careNote: "",
  });
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [loadError, setLoadError] = useState("");
  const [storageRevision, setStorageRevision] = useState(0);
  const dirty = Boolean(edit && JSON.stringify(edit) !== saved);
  async function load() {
    setLoading(true);
    setLoadError("");
    try {
      const [a, b] = await Promise.all([
        fetch("/api/catalog?manage=1", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
      ]);
      if (!a.ok || !b.ok)
        throw Error("Owner access is required. Sign in again, then refresh.");
      const d = (await a.json()) as {
        admin: boolean;
        products: Product[];
        settings: Partial<Settings>;
      };
      if (!d.admin) throw Error("Sign in with the store owner account.");
      setProducts(d.products);
      setOrders((await b.json()) as Order[]);
      setSettings({
        whatsapp: d.settings.whatsapp || "",
        deliveryNote: d.settings.deliveryNote || "",
        returnsNote: d.settings.returnsNote || "",
        careNote: d.settings.careNote || "",
      });
    } catch (e) {
      setLoadError(
        e instanceof Error
          ? e.message
          : "Could not load your store. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function leave() {
    return !dirty || window.confirm("Discard your unsaved product changes?");
  }
  function select(p: Product) {
    if (!leave()) return;
    const v = structuredClone(p);
    setEdit(v);
    setSaved(JSON.stringify(v));
    setMessage("");
  }
  function navigate(t: string) {
    if (!leave()) return;
    setEdit(null);
    setTab(t);
    setQuery("");
    setFilter("all");
    setMessage("");
  }
  function field<K extends keyof Product>(k: K, v: Product[K]) {
    setEdit((p) => (p ? { ...p, [k]: v } : p));
  }
  function finish(i: number, changes: Partial<Variant>) {
    setEdit((p) =>
      p
        ? {
            ...p,
            variants: p.variants.map((v, k) =>
              k === i ? { ...v, ...changes } : v,
            ),
          }
        : p,
    );
  }
  async function request(url: string, method: string, body: unknown) {
    const r = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const d = (await r
        .json()
        .catch(() => ({ error: "Could not save. Please retry." }))) as {
        error?: string;
      };
      throw Error(d.error || "Could not save. Please retry.");
    }
    return r;
  }
  async function saveProduct(e?: React.FormEvent) {
    e?.preventDefault();
    if (!edit) return;
    setBusy(true);
    setMessage("");
    try {
      const p = structuredClone(edit);
      p.name = p.name.trim();
      if (!p.name) throw Error("Give this product a name.");
      if (p.variants.some((v) => !v.name.trim()))
        throw Error("Name every finish before saving.");
      if (
        p.status === "published" &&
        p.variants.some((v) => v.image === "/products/placeholder.svg")
      )
        throw Error(
          "Add a real product photo for every finish before publishing.",
        );
      await request("/api/catalog", "PUT", p);
      setStorageRevision(x => x + 1);
      setProducts((xs) => {
        const copy = [...xs];
        const i = copy.findIndex((x) => x.id === p.id);
        if (i < 0) copy.push(p);
        else copy[i] = p;
        return copy;
      });
      setEdit(p);
      setSaved(JSON.stringify(p));
      setMessage(
        statusOf(p) === "published"
          ? "Product saved. It is live in the store."
          : "Saved. Customers cannot see this product yet.",
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }
  async function upload(i: number, files: FileList | null, gallery = false) {
    if (!files?.length || !edit) return;
    const productId = edit.id;
    const variantId = edit.variants[i].id;
    setBusy(true);
    setMessage("Uploading photos…");
    try {
      const selected = Array.from(files);
      if (
        gallery &&
        selected.length + (edit.variants[i].gallery?.length || 0) > 8
      )
        throw Error("Use up to eight extra photos per finish.");
      const urls: string[] = [];
      for (const file of selected) {
        if (file.size > 8 * 1024 * 1024)
          throw Error("Each photo must be under 8 MB.");
        const f = new FormData();
        f.append("file", file);
        const r = await fetch("/api/upload", { method: "POST", body: f });
        const d = (await r.json()) as { url: string; error?: string };
        if (!r.ok) throw Error(d.error);
        urls.push(d.url);
      }
      setEdit((p) =>
        p?.id === productId
          ? {
              ...p,
              variants: p.variants.map((v) =>
                v.id === variantId
                  ? gallery
                    ? { ...v, gallery: [...(v.gallery || []), ...urls] }
                    : { ...v, image: urls[0] }
                  : v,
              ),
            }
          : p,
      );
      setStorageRevision(x => x + 1);
      setMessage("Photos ready. Save the product to publish your changes.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  }
  async function changeStatus(o: Order, status: string) {
    setBusy(true);
    try {
      await request("/api/orders", "PATCH", { id: o.id, status });
      setOrders((xs) => xs.map((x) => (x.id === o.id ? { ...x, status } : x)));
      setMessage("Order status updated.");
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Could not update the order.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function deleteProduct() {
    if (!edit || busy) return;
    if (!products.some(p => p.id === edit.id)) {
      if (window.confirm(`Discard the new product “${edit.name}”?`)) { setEdit(null); setSaved(""); }
      return;
    }
    if (!window.confirm(`Permanently delete “${edit.name}”? It will disappear from the shop. Uploaded photos used only by this product will also be removed. Previous orders will stay. This cannot be undone.`)) return;
    setBusy(true);
    try {
      const response = await request("/api/catalog", "DELETE", { id: edit.id });
      const result = await response.json() as { cleanupPending: number };
      setProducts(xs => xs.filter(p => p.id !== edit.id));
      setEdit(null); setSaved("");
      setStorageRevision(x => x + 1);
      setMessage(result.cleanupPending ? "Product deleted. Some uploaded photos could not be cleaned up." : "Product deleted. Unused uploaded photos removed.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not delete product."); }
    finally { setBusy(false); }
  }
  async function deleteOrder(o: Order) {
    if (!window.confirm(`Permanently delete order #${o.id.slice(0, 8).toUpperCase()} for ${o.data.name}? Customer details and the order record will be removed. This does not cancel a payment or refund a customer. This cannot be undone.`)) return;
    setBusy(true);
    try {
      await request("/api/orders", "DELETE", { id: o.id });
      setOrders(xs => xs.filter(x => x.id !== o.id));
      setStorageRevision(x => x + 1);
      setMessage("Order permanently deleted.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not delete order."); }
    finally { setBusy(false); }
  }
  const active = products.filter((p) => statusOf(p) === "published"),
    pending = orders.filter((o) =>
      ["requested", "contacted"].includes(o.status),
    );
  const low = active.flatMap((p) =>
    p.variants
      .filter((v) => v.stock !== null && v.stock <= 3)
      .map((v) => ({ p, v })),
  );
  const list = products.filter(
    (p) =>
      (filter === "all" || statusOf(p) === filter) &&
      (p.name + " " + p.category).toLowerCase().includes(query.toLowerCase()),
  );
  const orderList = orders.filter(
    (o) =>
      (filter === "all" || o.status === filter) &&
      (o.id + o.data.name + o.data.phone + o.data.email)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <main className="studio dashboard">
      <header className="studio-header">
        <div>
          <a href="/" className="eyebrow">
            <ArrowLeft size={16} /> LOOKS HUT / STORE MANAGEMENT
          </a>
          <h1>Manage your store.</h1>
          <p>Add products, update prices and check orders.</p>
        </div>
        <a className="try-button" href="/" target="_blank" rel="noreferrer">
          View store <ArrowUpRight size={16} />
        </a>
      </header>
      <nav className="studio-nav" aria-label="Admin navigation">
        {[
          ["Overview", LayoutDashboard],
          ["Products", Package],
          ["Inventory", SlidersHorizontal],
          ["Order requests", ShoppingBag],
          ["Storage", HardDrive],
          ["Settings", SlidersHorizontal],
        ].map(([name, Icon]) => (
          <button
            key={name as string}
            className={tab === name ? "active" : ""}
            onClick={() => navigate(name as string)}
          >
            <Icon size={16} />
            {name as string}
          </button>
        ))}
      </nav>
      <div role="status" aria-live="polite">
        {message && <p className="studio-result">{message}</p>}
      </div>
      {loading ? (
        <p className="studio-empty">Opening your store…</p>
      ) : loadError ? (
        <div className="studio-empty">
          <h2>Let’s get you back in.</h2>
          <p>{loadError}</p>
          <button className="try-button" onClick={() => void load()}>
            <RefreshCw size={16} />
            Try again
          </button>
          <a href="/signin-with-chatgpt?return_to=%2Flooks-hut-admin">Sign in</a>
        </div>
      ) : (
        <>
          {tab === "Storage" && <StoragePanel revision={storageRevision} cleanupLocked={dirty} />}
          {tab === "Overview" && (
            <>
              <StoragePanel compact revision={storageRevision} onOpen={() => navigate("Storage")} />
              <section className="admin-stats">
                {[
                  ["Live products", active.length],
                  ["Order requests to follow up", pending.length],
                  ["Finishes low or out of stock", low.length],
                  [
                    "Draft products",
                    products.filter((p) => statusOf(p) === "draft").length,
                  ],
                ].map(([label, value]) => (
                  <article key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </article>
                ))}
              </section>
              <section className="admin-overview">
                <article className="admin-panel">
                  <p className="eyebrow">ADD TO YOUR SHOP</p>
                  <h2>Add your next product.</h2>
                  <p>
                    Add a product, upload its photos, and save a draft before it
                    goes live.
                  </p>
                  <button
                    className="dark-button"
                    onClick={() => {
                      setTab("Products");
                      setEdit(blankProduct());
                      setSaved("");
                    }}
                  >
                    <Plus size={18} />
                    Add a product
                  </button>
                </article>
                <article className="admin-panel">
                  <p className="eyebrow">STORE CHECK-IN</p>
                  <h2>A few details to keep close.</h2>
                  <p>
                    Order requests need your confirmation. They do not collect
                    payment or reserve inventory.
                  </p>
                  <button
                    className="text-link"
                    onClick={() => navigate("Order requests")}
                  >
                    Review requests <ArrowUpRight size={16} />
                  </button>
                  <button
                    className="text-link"
                    onClick={() => navigate("Inventory")}
                  >
                    Check stock <ArrowUpRight size={16} />
                  </button>
                </article>
              </section>
              <section className="admin-panel">
                <h2>Recent requests</h2>
                {orders.slice(0, 4).map((o) => (
                  <button
                    className="admin-order-row"
                    key={o.id}
                    onClick={() => {
                      navigate("Order requests");
                      setQuery(o.id);
                    }}
                  >
                    <span>
                      {o.data.name}
                      <small>
                        {new Date(o.created_at).toLocaleDateString("en-NG")}
                      </small>
                    </span>
                    <span>{money(o.data.total)}</span>
                    <span className="status-pill">{o.status}</span>
                  </button>
                ))}
                {!orders.length && (
                  <p>No requests yet. Your first one will appear here.</p>
                )}
              </section>
            </>
          )}
          {tab === "Products" && (
            <>
              <div className="admin-toolbar">
                <label className="admin-search">
                  <Search size={17} />
                  <input
                    aria-label="Search products"
                    placeholder="Find a product…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <select
                  aria-label="Product visibility filter"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {["all", "published", "draft", "archived"].map((x) => (
                    <option key={x} value={x}>
                      {x === "all" ? "All products" : x}
                    </option>
                  ))}
                </select>
                <button
                  className="try-button"
                  disabled={busy}
                  onClick={() => {
                    if (leave()) {
                      setEdit(blankProduct());
                      setSaved("");
                    }
                  }}
                >
                  <Plus size={16} />
                  Add product
                </button>
                <button
                  className="try-button"
                  onClick={() =>
                    download(
                      "looks-hut-catalogue.json",
                      JSON.stringify(products, null, 2),
                      "application/json",
                    )
                  }
                >
                  <Download size={16} />
                  Backup catalogue
                </button>
              </div>
              <div className="studio-grid">
                <aside className="studio-products" aria-label="Product list">
                  {list.map((p) => (
                    <button
                      disabled={busy}
                      key={p.id}
                      className={p.id === edit?.id ? "active" : ""}
                      onClick={() => select(p)}
                    >
                      <img src={p.variants[0].image} alt="" />
                      <span>
                        {p.name}
                        <small>
                          {money(p.price || 0)} · {statusOf(p)}
                        </small>
                      </span>
                    </button>
                  ))}
                  {!list.length && <p>No products match this filter.</p>}
                </aside>
                {edit ? (
                  <form onSubmit={saveProduct} className="admin-editor">
                    <div className="admin-editor-heading">
                      <div>
                        <span className="status-pill">{statusOf(edit)}</span>
                        <h2>{edit.name || "New product"}</h2>
                      </div>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label="Close product editor"
                        onClick={() => {
                          if (leave()) setEdit(null);
                        }}
                      >
                        <X size={20} />
                      </button>
                    </div>
                    <div className="admin-form-grid">
                      <label>
                        Product name
                        <input
                          value={edit.name}
                          onChange={(e) => field("name", e.target.value)}
                          required
                          maxLength={100}
                          placeholder="Product name"
                        />
                      </label>
                      <label>
                        Category
                        <select
                          value={edit.category}
                          onChange={(e) => field("category", e.target.value)}
                        >
                          {categories.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Price in naira
                        <input
                          type="number"
                          min={1}
                          step={1}
                          placeholder="Leave blank for price on enquiry"
                          value={edit.price ?? ""}
                          onChange={(e) =>
                            field(
                              "price",
                              e.target.value ? Number(e.target.value) : null,
                            )
                          }
                        />
                      </label>
                      <label>
                        Visibility
                        <select
                          value={statusOf(edit)}
                          onChange={(e) =>
                            field("status", e.target.value as Product["status"])
                          }
                        >
                          <option value="published">
                            Published · visible to customers
                          </option>
                          <option value="draft">
                            Draft · only in this dashboard
                          </option>
                          <option value="archived">
                            Archived · hidden from customers
                          </option>
                        </select>
                      </label>
                    </div>
                    <label className="admin-checkbox">
                      <input
                        type="checkbox"
                        checked={Boolean(edit.featured)}
                        onChange={(e) => field("featured", e.target.checked)}
                      />
                      Show on homepage (up to four products)
                    </label>
                    <label>
                      Description
                      <textarea
                        value={edit.description}
                        onChange={(e) => field("description", e.target.value)}
                        maxLength={1500}
                        rows={3}
                      />
                    </label>
                    <label>
                      Included packaging & care note
                      <textarea
                        value={edit.included}
                        onChange={(e) => field("included", e.target.value)}
                        maxLength={500}
                      />
                    </label>
                    <fieldset className="admin-fieldset">
                      <legend>Optional packaging add-on</legend>
                      <label className="admin-checkbox">
                        <input
                          type="checkbox"
                          checked={Boolean(edit.addon)}
                          onChange={(e) =>
                            field(
                              "addon",
                              e.target.checked
                                ? { name: "Presentation box", price: 5000 }
                                : undefined,
                            )
                          }
                        />
                        Offer an extra packaging option
                      </label>
                      {edit.addon && (
                        <div className="admin-form-grid">
                          <label>
                            Add-on name
                            <input
                              required
                              value={edit.addon.name}
                              onChange={(e) =>
                                field("addon", {
                                  ...edit.addon!,
                                  name: e.target.value,
                                })
                              }
                            />
                          </label>
                          <label>
                            Extra price in naira
                            <input
                              required
                              type="number"
                              min={1}
                              step={1}
                              value={edit.addon.price}
                              onChange={(e) =>
                                field("addon", {
                                  ...edit.addon!,
                                  price: Number(e.target.value),
                                })
                              }
                            />
                          </label>
                        </div>
                      )}
                    </fieldset>
                    <fieldset className="admin-fieldset">
                      <legend>Finishes, photos & stock</legend>
                      <p className="admin-note">Photo uploads: JPG, PNG or WebP under 8 MB each. Aim for 200–500 KB to save space. Check the Storage tab for usage and cleanup.</p>
                      <p>
                        Every finish has its own photo and quantity. Blank stock
                        means you will confirm availability; zero marks it sold
                        out.
                      </p>
                      {edit.variants.map((v, i) => (
                        <article className="admin-finish" key={v.id}>
                          <div className="admin-finish-head">
                            <h3>Finish {i + 1}</h3>
                            {edit.variants.length > 1 && (
                              <button
                                type="button"
                                className="text-link"
                                disabled={busy}
                                onClick={() =>
                                  field(
                                    "variants",
                                    edit.variants.filter((_, k) => k !== i),
                                  )
                                }
                              >
                                Remove finish <X size={14} />
                              </button>
                            )}
                          </div>
                          <div className="admin-finish-grid">
                            <img
                              className="admin-cover"
                              src={v.image}
                              alt={v.name || "New finish"}
                            />
                            <div>
                              <label>
                                Finish name
                                <input
                                  required
                                  maxLength={100}
                                  value={v.name}
                                  onChange={(e) =>
                                    finish(i, { name: e.target.value })
                                  }
                                  placeholder="e.g. Black / gold"
                                />
                              </label>
                              <div className="admin-form-grid">
                                <label>
                                  Colour swatch
                                  <input
                                    type="color"
                                    value={v.color}
                                    onChange={(e) =>
                                      finish(i, { color: e.target.value })
                                    }
                                  />
                                </label>
                                <label>
                                  Quantity in stock
                                  <input
                                    type="number"
                                    min={0}
                                    step={1}
                                    value={v.stock ?? ""}
                                    onChange={(e) =>
                                      finish(i, {
                                        stock:
                                          e.target.value === ""
                                            ? null
                                            : Number(e.target.value),
                                      })
                                    }
                                  />
                                </label>
                              </div>
                              <label className="upload">
                                Cover photo · JPG, PNG or WebP, up to 8 MB
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  disabled={busy}
                                  onChange={(e) =>
                                    void upload(i, e.target.files)
                                  }
                                />
                              </label>
                            </div>
                          </div>
                          <div className="admin-gallery">
                            {(v.gallery || []).map((src, k) => (
                              <div key={src + k}>
                                <img src={src} alt={`Extra view ${k + 1}`} />
                                <button
                                  type="button"
                                  aria-label={`Remove extra photo ${k + 1} from finish ${i + 1}`}
                                  onClick={() =>
                                    finish(i, {
                                      gallery: v.gallery!.filter(
                                        (_, n) => n !== k,
                                      ),
                                    })
                                  }
                                >
                                  <X size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    finish(i, {
                                      image: src,
                                      gallery: [
                                        v.image,
                                        ...v.gallery!.filter((_, n) => n !== k),
                                      ],
                                    })
                                  }
                                >
                                  Use as cover
                                </button>
                              </div>
                            ))}
                          </div>
                          <label className="upload">
                            Add more angles · up to 8 extra photos
                            <input
                              type="file"
                              multiple
                              accept="image/jpeg,image/png,image/webp"
                              disabled={busy}
                              onChange={(e) =>
                                void upload(i, e.target.files, true)
                              }
                            />
                          </label>
                        </article>
                      ))}
                      <button
                        type="button"
                        className="try-button"
                        disabled={edit.variants.length >= 30 || busy}
                        onClick={() =>
                          field("variants", [...edit.variants, blankVariant()])
                        }
                      >
                        <Plus size={16} />
                        Add finish
                      </button>
                    </fieldset>
                    <details className="admin-fieldset">
                      <summary>Product measurements & preview</summary>
                      <label>
                        Preview silhouette
                        <select
                          value={edit.shape}
                          onChange={(e) => field("shape", e.target.value)}
                        >
                          {[
                            "square",
                            "cat",
                            "geometric",
                            "shield",
                            "necklace",
                            "earrings",
                            "spiral",
                            "anklet",
                            "watch",
                          ].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                      {["Sunglasses", "Optical frames"].includes(
                        edit.category,
                      ) && (
                        <>
                          <p>
                            Copy the dimensions printed inside the arm.
                            Millimetres only; leave unknown values blank.
                          </p>
                          <div className="admin-form-grid">
                            {(["lens", "bridge", "temple"] as const).map(
                              (k) => (
                                <label key={k}>
                                  {k} width / length (mm)
                                  <input
                                    type="number"
                                    step="0.5"
                                    min={
                                      k === "lens"
                                        ? 20
                                        : k === "bridge"
                                          ? 5
                                          : 80
                                    }
                                    max={
                                      k === "lens"
                                        ? 90
                                        : k === "bridge"
                                          ? 40
                                          : 200
                                    }
                                    value={edit.measurements?.[k] ?? ""}
                                    onChange={(e) =>
                                      field("measurements", {
                                        lens: null,
                                        bridge: null,
                                        temple: null,
                                        ...edit.measurements,
                                        [k]: e.target.value
                                          ? Number(e.target.value)
                                          : null,
                                      })
                                    }
                                  />
                                </label>
                              ),
                            )}
                          </div>
                          <p>
                            Photos and measurements are the product reference.
                            Preview geometry still needs checking against
                            physical stock.
                          </p>
                        </>
                      )}
                    </details>
                    <div className="admin-savebar">
                      <span>
                        {dirty ? "Unsaved changes" : "All changes saved"}
                      </span>
                      <button className="dark-button" disabled={busy}>
                        <Save size={17} />
                        {busy ? "Working…" : "Save product"}
                      </button>
                    </div>
                    <div className="admin-editor-actions">
                      <button type="button" className="danger-button" disabled={busy} onClick={() => void deleteProduct()}><Trash2 size={17} /> Delete product</button>
                      <button
                        type="button"
                        className="try-button"
                        disabled={busy}
                        onClick={() => {
                          if (leave()) {
                            const copy = {
                              ...structuredClone(edit),
                              id: "piece-" + crypto.randomUUID(),
                              name: edit.name + " (copy)",
                              status: "draft" as const,
                            };
                            setEdit(copy);
                            setSaved("");
                          }
                        }}
                      >
                        <Copy size={15} />
                        Duplicate as draft
                      </button>
                      <button
                        type="button"
                        className="try-button"
                        onClick={() =>
                          field(
                            "status",
                            statusOf(edit) === "archived"
                              ? "draft"
                              : "archived",
                          )
                        }
                      >
                        <Archive size={15} />
                        {statusOf(edit) === "archived"
                          ? "Restore to draft"
                          : "Archive product"}
                      </button>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Discard unsaved changes to this product?",
                            )
                          ) {
                            const original = products.find(
                              (p) => p.id === edit.id,
                            );
                            if (original) {
                              setEdit(structuredClone(original));
                              setSaved(JSON.stringify(original));
                            } else setEdit(null);
                          }
                        }}
                      >
                        Discard changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="admin-panel admin-select">
                    <Package size={40} />
                    <h2>Choose a product.</h2>
                    <p>
                      Pick a product on the left to edit its details, or add
                      something new.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
          {tab === "Inventory" && (
            <>
              <div className="admin-toolbar">
                <h2>Your stock.</h2>
                <button
                  className="try-button"
                  onClick={() =>
                    download(
                      "looks-hut-stock.csv",
                      [
                        "Product,Finish,Stock,Visibility",
                        ...products.flatMap((p) =>
                          p.variants.map((v) =>
                            [
                              p.name,
                              v.name,
                              v.stock ?? "Confirm availability",
                              statusOf(p),
                            ]
                              .map(csv)
                              .join(","),
                          ),
                        ),
                      ].join("\n"),
                      "text/csv",
                    )
                  }
                >
                  <Download size={16} />
                  Export stock
                </button>
              </div>
              <p className="admin-note">
                Stock changes when you update it here. Order requests do not
                automatically reduce or reserve quantities.
              </p>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product / finish</th>
                      <th>Stock</th>
                      <th>Visibility</th>
                      <th>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.flatMap((p) =>
                      p.variants.map((v) => (
                        <tr key={p.id + v.id}>
                          <td>
                            <div className="admin-inventory-piece">
                              <img src={v.image} alt="" />
                              <span>
                                {p.name}
                                <small>{v.name}</small>
                              </span>
                            </div>
                          </td>
                          <td>
                            <span
                              className={`status-pill ${v.stock === 0 ? "stock-out" : v.stock !== null && v.stock <= 3 ? "stock-low" : ""}`}
                            >
                              {v.stock === null
                                ? "Confirm availability"
                                : v.stock === 0
                                  ? "Sold out"
                                  : v.stock + " available"}
                            </span>
                          </td>
                          <td>{statusOf(p)}</td>
                          <td>
                            <button
                              className="text-link"
                              onClick={() => {
                                setTab("Products");
                                select(p);
                              }}
                            >
                              Edit stock <ArrowUpRight size={15} />
                            </button>
                          </td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {tab === "Order requests" && (
            <>
              <div className="admin-toolbar">
                <label className="admin-search">
                  <Search size={17} />
                  <input
                    aria-label="Search order requests"
                    placeholder="Name, phone or order reference…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <select
                  aria-label="Order status filter"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {["all", ...statuses].map((x) => (
                    <option key={x} value={x}>
                      {x === "all" ? "All requests" : x}
                    </option>
                  ))}
                </select>
                <button className="try-button" onClick={() => void load()}>
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>
              <p className="admin-note">
                These are requests awaiting your confirmation, not paid sales.
                Contact the customer to confirm availability, delivery and
                payment.
              </p>
              {orderList.length ? (
                orderList.map((o) => (
                  <article className="studio-order" key={o.id}>
                    <div className="admin-order-heading">
                      <div>
                        <p className="eyebrow">
                          #{o.id.slice(0, 8).toUpperCase()} ·{" "}
                          {new Date(o.created_at).toLocaleString("en-NG", {
                            timeZone: "Africa/Lagos",
                          })}
                        </p>
                        <h3>{o.data.name}</h3>
                      </div>
                      <strong>{money(o.data.total)}</strong>
                    </div>
                    <p>
                      {o.data.phone} {o.data.email && " · " + o.data.email}
                      <br />
                      {o.data.address}
                    </p>
                    <ul>
                      {o.data.items.map((i, k) => (
                        <li key={k}>
                          {i.qty} × {i.name} · {i.variant}{" "}
                          <span>{money(i.qty * i.unitPrice)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="admin-toolbar">
                      <label>
                        Request status
                        <select
                          disabled={busy}
                          value={o.status}
                          onChange={(e) => void changeStatus(o, e.target.value)}
                        >
                          {statuses.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                      <a
                        className="try-button"
                        href={`tel:${o.data.phone.replace(/[^+\d]/g, "")}`}
                      >
                        <Phone size={17} /> Call customer
                      </a>
                      {o.data.email && (
                        <a
                          className="try-button"
                          href={`mailto:${o.data.email}`}
                        >
                          <Mail size={17} /> Email customer
                        </a>
                      )}
                    </div>
                    <button type="button" className="danger-button" disabled={busy} onClick={() => void deleteOrder(o)}><Trash2 size={17} /> Delete order</button>
                    <details>
                      <summary>Full order reference</summary>
                      <p>{o.id}</p>
                    </details>
                  </article>
                ))
              ) : (
                <div className="studio-empty">No requests match this view.</div>
              )}
            </>
          )}
          {tab === "Settings" && (
            <form
              className="admin-settings admin-panel"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await request("/api/catalog", "POST", settings);
                  setMessage("Store settings saved.");
                } catch (e) {
                  setMessage(
                    e instanceof Error ? e.message : "Could not save.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              <h2>Store settings.</h2>
              <label>
                Business WhatsApp number
                <input
                  pattern="[0-9]{10,15}"
                  value={settings.whatsapp}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsapp: e.target.value })
                  }
                  placeholder="2349021785188"
                  required
                />
              </label>
              <label>
                Delivery information
                <textarea
                  maxLength={500}
                  rows={4}
                  value={settings.deliveryNote}
                  onChange={(e) =>
                    setSettings({ ...settings, deliveryNote: e.target.value })
                  }
                />
              </label>
              <label>
                Returns & exchanges policy
                <textarea
                  maxLength={1500}
                  rows={4}
                  value={settings.returnsNote}
                  onChange={(e) =>
                    setSettings({ ...settings, returnsNote: e.target.value })
                  }
                />
              </label>
              <label>
                Additional product care advice
                <textarea
                  maxLength={1500}
                  rows={4}
                  value={settings.careNote}
                  onChange={(e) =>
                    setSettings({ ...settings, careNote: e.target.value })
                  }
                />
              </label>
              <button className="dark-button" disabled={busy}>
                <Save size={17} />
                Save settings
              </button>
              <section className="admin-note">
                <h3>Owner access</h3>
                <p>
                  Only approved owner accounts can manage products, orders and store settings. Sign in using your approved email.
                </p>
                <h3>Payments</h3>
                <p>
                  Requests are enabled. Online payment collection can be
                  connected when the business merchant account is ready.
                </p>
              </section>
            </form>
          )}
        </>
      )}
    </main>
  );
}
