"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Plus,
  Minus,
  ShoppingBag,
  Search,
  Menu,
  X,
  Heart,
  ScanFace,
  Box,
  Check,
  MoveUpRight,
  Camera,
  ChevronDown,
  Home, Glasses, Gem, Watch, Truck, Sparkles, ShieldCheck, MessageCircle, Settings, Music2, ArrowUp,
} from "lucide-react";
import { catalog, money, type Product, type Variant } from "@/lib/catalog";
import Product3D from "./Product3D";
import Modal from "./Modal";
import dynamic from "next/dynamic";
const Shelf = dynamic(() => import("./Shelf"), { ssr: false });
const Mirror = dynamic(() => import("./Mirror"), { ssr: false });
type BagItem = {
  productId: string;
  variantId: string;
  qty: number;
  addon: boolean;
};
export default function Store({
  shopPage = false,
  initialProducts = catalog,
}: {
  shopPage?: boolean;
  initialProducts?: Product[];
}) {
  const [products, setProducts] = useState(initialProducts);
  const heroProduct = products.find((p) => p.id === "cat-eye") || products[0];
  const [settings, setSettings] = useState<Record<string, string>>({
    whatsapp: "2349021785188",
  });
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("featured");
  const [photo, setPhoto] = useState<string | null>(null);
  const [active, setActive] = useState("All products");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [variant, setVariant] = useState<Variant | null>(null);
  useEffect(() => setPhoto(null), [selected?.id, variant?.id]);
  const [view, setView] = useState("photo");
  const [addon, setAddon] = useState(false);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [likes, setLikes] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const [ready, setReady] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [info, setInfo] = useState("");
  const [order, setOrder] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [qty, setQty] = useState(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const orderKey = useRef("");
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("looks-bag") || "[]");
      if (Array.isArray(stored))
        setBag(
          stored.filter(
            (i) =>
              initialProducts.some(
                (p) =>
                  p.id === i.productId &&
                  p.variants.some((v) => v.id === i.variantId),
              ) &&
              Number.isInteger(i.qty) &&
              i.qty > 0 &&
              i.qty <= 10,
          ),
        );
      const saved = JSON.parse(localStorage.getItem("looks-likes") || "[]");
      if (Array.isArray(saved))
        setLikes(saved.filter((i) => typeof i === "string"));
    } catch {}
    setReady(true);
    const params = new URLSearchParams(window.location.search);
    if (params.get("category")) setActive(params.get("category")!);
    if (params.get("q")) setQuery(params.get("q")!);
    fetch("/api/catalog")
      .then(
        (r) =>
          r.json() as Promise<{
            products?: Product[];
            settings?: Record<string, string>;
            admin?: boolean;
          }>,
      )
      .then((d) => {
        if (d.products) setProducts(d.products);
        setSettings(d.settings || {});
        setAdmin(Boolean(d.admin));
      })
      .catch(() => {});
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem("looks-bag", JSON.stringify(bag));
  }, [bag, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem("looks-likes", JSON.stringify(likes));
  }, [likes, ready]);
  function notify(message: string) {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 3200);
  }
  function open(p: Product) {
    setSelected(p);
    setVariant(p.variants[0]);
    setQty(1);
    setAddon(false);
    setView("photo");
    setError("");
  }
  function like(id: string) {
    setLikes((xs) =>
      xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id],
    );
  }
  function add() {
    if (!selected || !variant || variant.stock === 0) return;
    const existing = bag.find(
      (i) =>
        i.productId === selected.id &&
        i.variantId === variant.id &&
        i.addon === addon,
    );
    const total = (existing?.qty || 0) + qty;
    if (total > 10 || (variant.stock !== null && total > variant.stock)) {
      notify("That quantity is unavailable.");
      return;
    }
    setBag((xs) =>
      existing
        ? xs.map((i) => (i === existing ? { ...i, qty: total } : i))
        : [
            ...xs,
            { productId: selected.id, variantId: variant.id, qty, addon },
          ],
    );
    notify("Added to your bag.");
  }
  function changeQty(index: number, delta: number) {
    setBag((xs) =>
      xs.flatMap((i, k) => {
        if (k !== index) return [i];
        const p = products.find((p) => p.id === i.productId),
          v = p?.variants.find((v) => v.id === i.variantId);
        const next = i.qty + delta;
        if (next <= 0) return [];
        if (
          next > 10 ||
          (v?.stock !== null && v?.stock !== undefined && next > v.stock)
        )
          return [i];
        return [{ ...i, qty: next }];
      }),
    );
  }
  const rows = bag.flatMap((i, index) => {
    const p = products.find((p) => p.id === i.productId),
      v = p?.variants.find((v) => v.id === i.variantId);
    return p && v ? [{ ...i, p, v, index }] : [];
  });
  const total = rows.reduce(
    (s, i) =>
      s + ((i.p.price || 0) + (i.addon ? i.p.addon?.price || 0 : 0)) * i.qty,
    0,
  );
  const count = bag.reduce((s, i) => s + i.qty, 0);
  const categories = [
    "All products",
    "Sunglasses",
    "Optical frames",
    "Jewelry",
    "Watches",
    "Saved",
  ];
  const filtered = products.filter(
    (p) =>
      (active === "All products" ||
        (active === "Saved"
          ? likes.includes(p.id)
          : active === "Jewelry"
            ? ["Bracelets", "Anklets", "Necklaces", "Earrings"].includes(
                p.category,
              )
            : p.category === active)) &&
      `${p.name} ${p.category} ${p.description}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const sorted = [...filtered].sort((a, b) =>
    sort === "low"
      ? (a.price ?? Infinity) - (b.price ?? Infinity)
      : sort === "high"
        ? (b.price ?? -1) - (a.price ?? -1)
        : sort === "name"
          ? a.name.localeCompare(b.name)
          : 0,
  );
  const pageCount = Math.max(1, Math.ceil(sorted.length / 12));
  const shown = shopPage
    ? sorted.slice(
        (Math.min(page, pageCount) - 1) * 12,
        Math.min(page, pageCount) * 12,
      )
    : [
        ...products.filter((p) => p.featured),
        ...products.filter((p) => !p.featured),
      ].slice(0, 4);
  useEffect(() => {
    setPage(1);
  }, [active, query, sort]);
  function whatsapp(text: string) {
    if (!settings.whatsapp) {
      setInfo("contact");
      return;
    }
    window.open(
      `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setPending(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (!orderKey.current) orderKey.current = crypto.randomUUID();
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, key: orderKey.current, items: bag }),
      });
      const value = (await res.json()) as { id: string; error?: string };
      if (!res.ok) throw Error(value.error);
      setOrder(value.id);
      setBag([]);
      orderKey.current = "";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setPending(false);
    }
  }
  function shop(category = "All products") {
    if (!shopPage) {
      window.location.href = "/shop?category=" + encodeURIComponent(category);
      return;
    }
    setActive(category);
    setMenu(false);
    document.getElementById("collection")?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <>
      <div className="announcement">
        LAGOS TO EVERYWHERE IN NIGERIA <span>THE FINISHING TOUCH.</span>
        <a
          href="https://www.instagram.com/looks_hut1/"
          target="_blank"
          rel="noreferrer"
        >
          @looks_hut1 <ArrowUpRight size={12} />
        </a>
      </div>
      <header className="nav">
        <a className="logo" href="/" aria-label="LOOKS HUT home">
          <img src="/brand/wordmark.svg" alt="LOOKS HUT" />
        </a>
        <nav className="desktop-nav" aria-label="Shop navigation">
          <a href="/" title="Home" aria-label="Home"><Home size={19} /><span>Home</span></a>
          <button title="Shop" aria-label="Shop" onClick={() => shop()}><ShoppingBag size={19} /><span>Shop</span></button>
          <button title="Glasses" aria-label="Glasses" onClick={() => shop("Sunglasses")}><Glasses size={19} /><span>Glasses</span></button>
          <button title="Jewelry" aria-label="Jewelry" onClick={() => shop("Jewelry")}><Gem size={19} /><span>Jewelry</span></button>
          <button title="Watches" aria-label="Watches" onClick={() => shop("Watches")}><Watch size={19} /><span>Watches</span></button>
        </nav>
        <div className="nav-actions">
          <button
            className="mirror-nav"
            onClick={() => {
              const eyewear = products.find((p) =>
                ["Sunglasses", "Optical frames"].includes(p.category),
              );
              if (eyewear) {
                open(eyewear);
                setMirror(true);
              }
            }}
          >
            <ScanFace size={17} /> The mirror
          </button>
          <button
            className="icon-button"
            aria-label="Search collection"
            onClick={() => {
              if (!shopPage) window.location.href = "/shop";
              else setSearch(!search);
            }}
          >
            <Search size={20} />
          </button>
          <button
            className="bag-button"
            onClick={() => {
              setCheckout(false);
              setOrder("");
              setBagOpen(true);
            }}
            aria-label={`Shopping bag, ${count} items`}
          >
            <ShoppingBag size={19} />
            <span>{count}</span>
          </button>
          <button
            className="mobile-menu icon-button"
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            aria-controls="mobile-navigation"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {menu && (
        <nav id="mobile-navigation" className="mobile-panel" aria-label="Mobile shop navigation">
          {categories.slice(0, -1).map((c) => (
            <button key={c} onClick={() => shop(c)}>
              {c === "Watches" ? <Watch size={20} /> : c === "Jewelry" ? <Gem size={20} /> : c === "All products" ? <ShoppingBag size={20} /> : <Glasses size={20} />}<span>{c}</span>
              <ArrowUpRight />
            </button>
          ))}
          <button
            onClick={() => {
              setMenu(false);
              const eyewear = products.find((p) =>
                ["Sunglasses", "Optical frames"].includes(p.category),
              );
              if (eyewear) {
                open(eyewear);
                setMirror(true);
              }
            }}
          >
            <ScanFace size={20} /> Try on glasses
            <ScanFace />
          </button>
        </nav>
      )}
      {search && (
        <div className="search-panel">
          <Search size={19} />
          <input
            autoFocus
            placeholder="Search for glasses, jewelry or watches"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              document.getElementById("collection")?.scrollIntoView();
            }}
            aria-label="Search products"
          />
          <button
            className="icon-button"
            aria-label="Close search"
            onClick={() => {
              setSearch(false);
              setQuery("");
            }}
          >
            <X />
          </button>
        </div>
      )}
      <main>
        {!shopPage && (
          <>
            {products.length > 0 && (
              <section className="hero">
                <div className="hero-grain" />
                <div className="hero-topline">
                  <span>GOOD LOOKS LIVE HERE.</span>
                  <span>EST. LAGOS</span>
                </div>
                <div className="hero-copy">
                  <p className="eyebrow">A LITTLE DETAIL. A WHOLE LOOK.</p>
                  <h1>
                    THE
                    <br />
                    FINISHING
                    <br />
                    <span>TOUCH.</span>
                  </h1>
                  <p className="hero-description">
                    Glasses, jewelry and watches.
                    <br />
                    Good prices. Delivery across Nigeria.
                  </p>
                  <button className="cream-button" onClick={() => shop()}>
                    Shop now <ArrowUpRight size={19} />
                  </button>
                </div>
                <div className="hero-stage">
                  <span className="stage-halo" />
                  <Product3D
                    product={
                      products.find((p) => p.id === "cat-eye") || products[0]
                    }
                    variant={
                      (products.find((p) => p.id === "cat-eye") || products[0])
                        .variants[0]
                    }
                    hero
                  />
                  <div className="hero-object-label">
                    <span>{heroProduct.name}</span>
                    <span>
                      {heroProduct.price === null
                        ? "Ask for price"
                        : money(heroProduct.price)}
                    </span>
                  </div>
                  <button
                    className="rotate-pill"
                    onClick={() => {
                      open(
                        products.find((p) => p.id === "cat-eye") || products[0],
                      );
                      setView("3d");
                    }}
                  >
                    <Box size={14} /> SEE IN 3D <ArrowUpRight size={14} />
                  </button>
                </div>
                <div className="hero-bottom">
                  <span>SCROLL TO FIND YOURS ↓</span>
                  <span>YOUR LOOK. YOUR RULES.</span>
                  <span>01 / THE COLLECTION</span>
                </div>
              </section>
            )}
            <div className="ticker" aria-hidden="true">
              <div>
                GOOD LOOKS LIVE HERE <span>✳</span> THE DETAILS MAKE THE
                DIFFERENCE <span>✳</span> LOOKS HUT <span>✳</span> GOOD LOOKS
                LIVE HERE <span>✳</span> THE DETAILS MAKE THE DIFFERENCE{" "}
                <span>✳</span>
              </div>
            </div>
            <section className="home-categories section-space">
              <div className="section-heading">
                <h2>What are you shopping for?</h2>
                <a className="text-link" href="/shop">
                  Shop all <ArrowUpRight size={18} />
                </a>
              </div>
              <div className="home-category-grid">
                {[
                  ["Sunglasses", 56],
                  ["Optical frames", 47],
                  ["Jewelry", 57],
                  ["Watches", 34],
                ].map(([name, n]) => (
                  <a
                    key={name}
                    href={"/shop?category=" + encodeURIComponent(String(name))}
                  >
                    <img
                      src={
                        "/products/IMG-20261126-WA" +
                        String(n).padStart(4, "0") +
                        ".webp"
                      }
                      alt={String(name)}
                      loading="lazy"
                    />
                    <span>
                      {name}
                      <ArrowUpRight size={18} />
                    </span>
                  </a>
                ))}
              </div>
            </section>
          </>
        )}

        <section className="collection section-space" id="collection">
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                {shopPage ? "LOOKS HUT SHOP" : "A FEW TO START WITH"}
              </p>
              {shopPage ? (
                <h1>Shop all products.</h1>
              ) : (
                <h2>Popular products.</h2>
              )}
            </div>
            {shopPage ? (
              <p>Find your glasses, jewelry and watches here.</p>
            ) : (
              <a className="text-link" href="/shop">
                See all products <ArrowUpRight size={18} />
              </a>
            )}
          </div>
          {shopPage && (
            <div className="shop-tools">
              <label>
                <Search size={18} />
                <input
                  aria-label="Search shop"
                  value={query}
                  placeholder="Search products…"
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">Recommended</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          )}
          {shopPage && (
            <>
              <div
                className="filters"
                role="group"
                aria-label="Filter collection"
              >
                {categories.map((c) => (
                  <button
                    className={active === c ? "active" : ""}
                    key={c}
                    onClick={() => setActive(c)}
                  >
                    {c}
                    {c === "Saved" && likes.length > 0
                      ? ` (${likes.length})`
                      : ""}
                  </button>
                ))}
                <span className="pieces-count">{filtered.length} PRODUCTS</span>
              </div>
            </>
          )}
          <div className="product-grid">
            {shown.map((p, index) => (
              <article className="product-card" key={p.id}>
                <div className="card-image">
                  <button
                    className="card-open"
                    onClick={() => open(p)}
                    aria-label={`View ${p.name}`}
                  >
                    <img
                      src={p.variants[0].image}
                      alt={`${p.name} in ${p.variants[0].name}`}
                      loading="lazy"
                    />
                    <span className="card-discover">
                      View product <ArrowUpRight size={18} />
                    </span>
                  </button>
                  {index === 0 && active === "All products" && (
                    <span className="card-tag">POPULAR</span>
                  )}
                  <button
                    className={`save-button ${likes.includes(p.id) ? "saved" : ""}`}
                    onClick={() => like(p.id)}
                    aria-label={`${likes.includes(p.id) ? "Unsave" : "Save"} ${p.name}`}
                    aria-pressed={likes.includes(p.id)}
                  >
                    <Heart
                      size={18}
                      fill={likes.includes(p.id) ? "currentColor" : "none"}
                    />
                  </button>
                  <button
                    className="quick-add"
                    aria-label={`Choose options for ${p.name}`}
                    onClick={() => open(p)}
                  >
                    <Plus size={20} />
                  </button>
                </div>
                <div className="card-meta">
                  <div>
                    <span className="category-label">{p.category}</span>
                    <button className="product-title" onClick={() => open(p)}>
                      {p.name}
                    </button>
                    <span className="variant-count">
                      {p.variants.length}{" "}
                      {p.id === "necklace" || p.id === "anklet"
                        ? "designs"
                        : "finishes"}
                    </span>
                  </div>
                  <span className="price">
                    {p.price === null ? "Ask for price" : money(p.price)}
                  </span>
                </div>
                <div className="card-swatches">
                  {p.variants.map((v) => (
                    <button
                      key={v.id}
                      style={{ background: v.color }}
                      aria-label={`View ${p.name} in ${v.name}`}
                      title={v.name}
                      onClick={() => {
                        open(p);
                        setVariant(v);
                      }}
                    />
                  ))}
                </div>
              </article>
            ))}
          </div>
          {shown.length === 0 && (
            <div className="empty-state">
              <Heart size={32} />
              <h3>
                {active === "Saved"
                  ? "No saved products yet."
                  : "Let’s try another search."}
              </h3>
              <p>
                {active === "Saved"
                  ? "Tap a product’s heart to save it here."
                  : "Try a different name or category."}
              </p>
              <button
                className="dark-button"
                onClick={() => {
                  setQuery("");
                  setActive("All products");
                }}
              >
                See all products <ArrowRight size={17} />
              </button>
            </div>
          )}
          {shopPage && (
            <nav className="shop-pagination" aria-label="Shop pages">
              <span>
                {sorted.length} products · Page {Math.min(page, pageCount)} of{" "}
                {pageCount}
              </span>
              <button
                className="try-button"
                disabled={page <= 1}
                onClick={() => {
                  setPage((p) => p - 1);
                  document.getElementById("collection")?.scrollIntoView();
                }}
              >
                Previous
              </button>
              <button
                className="try-button"
                disabled={page >= pageCount}
                onClick={() => {
                  setPage((p) => p + 1);
                  document.getElementById("collection")?.scrollIntoView();
                }}
              >
                Next
              </button>
            </nav>
          )}
          {!shopPage && (
            <a className="dark-button home-shop-link" href="/shop">
              Shop all products <ArrowRight size={18} />
            </a>
          )}
        </section>
        {!shopPage && (
          <>
            <section className="mirror-story">
              <div className="mirror-photo">
                <img
                  src="/products/IMG-20261126-WA0059.webp"
                  alt="Black square sunglasses displayed on a sculptural mannequin"
                  loading="lazy"
                />
                <span className="photo-caption">
                  A NEW WAY TO FIND YOUR LOOK.
                </span>
                <span className="photo-cross top">+</span>
                <span className="photo-cross bottom">+</span>
              </div>
              <div className="mirror-story-copy">
                <p className="eyebrow">THE LOOKS HUT MIRROR</p>
                <h2>
                  Looks good.
                  <br />
                  Now see it
                  <br />
                  <em>on you.</em>
                </h2>
                <p>
                  See how our glasses look on you. Choose a pair and open your
                  camera.
                </p>
                <button
                  className="cream-button"
                  onClick={() => {
                    const eyewear = products.find((p) =>
                      ["Sunglasses", "Optical frames"].includes(p.category),
                    );
                    if (eyewear) {
                      open(eyewear);
                      setMirror(true);
                    }
                  }}
                >
                  Try on glasses <ScanFace size={20} />
                </button>
                <span className="mirror-note">
                  Camera preview · No app download
                </span>
              </div>
            </section>
            <section className="service-strip">
              <div>
                <span>01</span>
                <h3>Easy to shop.</h3>
                <p>Choose a product and place your order.</p>
              </div>
              <div>
                <span>02</span>
                <h3>Delivery across Nigeria.</h3>
                <p>Delivery across Nigeria.</p>
              </div>
              <div>
                <span>03</span>
                <h3>Need help?</h3>
                <p>Message us on WhatsApp.</p>
              </div>
            </section>
          </>
        )}
      </main>
      <footer>
        <div className="footer-top">
          <h2>
            GOOD LOOKS
            <br />
            LIVE HERE.
          </h2>
          <a
            href="https://www.instagram.com/looks_hut1/"
            target="_blank"
            rel="noreferrer"
            className="footer-follow"
          >
            Follow us on Instagram <Camera size={20} />
          </a>
        </div>
        <div className="footer-links">
          <p>
            LOOKS HUT
            <br />
            <small>The Finishing Touch.</small>
          </p>
          <div>
            <a href="/shop"><ShoppingBag size={20} /> Shop all products</a>
            <button onClick={() => setInfo("delivery")}>
              <Truck size={20} /> Delivery & returns
            </button>
            <button onClick={() => setInfo("care")}><Sparkles size={20} /> Care guide</button>
            <button onClick={() => setInfo("privacy")}><ShieldCheck size={20} /> Privacy & camera</button>
            <button onClick={() => setInfo("contact")}><MessageCircle size={20} /> Contact us</button>
            {admin && (
              <a href="/looks-hut-admin">
                <Settings size={20} /> Manage store
              </a>
            )}
          </div>
          <div>
            <a
              href="https://www.instagram.com/looks_hut1/"
              target="_blank"
              rel="noreferrer"
            >
              <Camera size={20} /> Instagram <ArrowUpRight size={14} />
            </a>
            <a
              href="https://www.tiktok.com/@looks_hut"
              target="_blank"
              rel="noreferrer"
            >
              <Music2 size={20} /> TikTok <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} LOOKS HUT</span>
          <span>MADE FOR YOUR KIND OF STYLE.</span>
          <a href="#"><ArrowUp size={18} /> Back to top</a>
        </div>
      </footer>
      {selected && variant && !mirror && (
        <Modal label={selected.name} onClose={() => setSelected(null)} wide>
          <div className="product-detail">
            <div className="detail-visual">
              {view === "photo" ? (
                <img
                  className="detail-photo"
                  src={photo || variant.image}
                  alt={`${selected.name}, ${variant.name}`}
                />
              ) : (
                <Product3D product={selected} variant={variant} />
              )}
              <div className="view-toggle">
                <button
                  className={view === "photo" ? "active" : ""}
                  onClick={() => setView("photo")}
                >
                  Photo
                </button>
                <button
                  className={view === "3d" ? "active" : ""}
                  onClick={() => setView("3d")}
                >
                  <Box size={14} /> 3D view
                </button>
              </div>
              {view === "3d" && (
                <span className="model-note">
                  Visual model · Drag to rotate · Scale to be confirmed
                </span>
              )}
            </div>
            <div className="detail-copy">
              <span className="eyebrow">{selected.category}</span>
              <h2>{selected.name}</h2>
              <div className="detail-price">
                {selected.price === null
                  ? "Ask for price"
                  : money(selected.price)}
              </div>
              <p>{selected.description}</p>
              {(variant.gallery?.length || 0) > 0 && (
                <div className="detail-gallery" aria-label="Product photos">
                  {[variant.image, ...(variant.gallery || [])].map((src, i) => (
                    <button
                      key={src + i}
                      aria-label={`View photo ${i + 1}`}
                      className={
                        (photo || variant.image) === src ? "chosen" : ""
                      }
                      onClick={() => {
                        setPhoto(src);
                        setView("photo");
                      }}
                    >
                      <img src={src} alt={`Product view ${i + 1}`} />
                    </button>
                  ))}
                </div>
              )}
              <div className="variant-label">
                {selected.id === "necklace" || selected.id === "anklet"
                  ? "Design"
                  : "Finish"}{" "}
                <strong>{variant.name}</strong>
              </div>
              <div className="variant-options">
                {selected.variants.map((v) => (
                  <button
                    className={variant.id === v.id ? "chosen" : ""}
                    aria-label={v.name}
                    title={v.name}
                    key={v.id}
                    onClick={() => {
                      setVariant(v);
                      setQty(1);
                    }}
                  >
                    <img src={v.image} alt={v.name} />
                  </button>
                ))}
              </div>
              {selected.addon && (
                <label className="addon">
                  <input
                    type="checkbox"
                    checked={addon}
                    onChange={(e) => setAddon(e.target.checked)}
                  />{" "}
                  Add {selected.addon.name.toLowerCase()}{" "}
                  <span>+{money(selected.addon.price)}</span>
                </label>
              )}
              <div className="detail-stock">
                {variant.stock === null
                  ? "Availability confirmed with your order"
                  : variant.stock === 0
                    ? "Currently sold out"
                    : `${variant.stock} available`}
              </div>
              <div className="add-row">
                {selected.price !== null && (
                  <div className="quantity">
                    <button
                      aria-label="Decrease quantity"
                      onClick={() => setQty(Math.max(1, qty - 1))}
                    >
                      <Minus size={14} />
                    </button>
                    <span>{qty}</span>
                    <button
                      aria-label="Increase quantity"
                      onClick={() =>
                        setQty(Math.min(10, variant.stock ?? 10, qty + 1))
                      }
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                )}
                <button
                  className="dark-button"
                  disabled={variant.stock === 0}
                  onClick={() =>
                    selected.price === null
                      ? whatsapp(
                          `Hi LOOKS HUT, What is the price of ${selected.name} in ${variant.name}.`,
                        )
                      : add()
                  }
                >
                  {variant.stock === 0
                    ? "Sold out"
                    : selected.price === null
                      ? "Ask us on WhatsApp"
                      : "Add to bag"}
                  <ShoppingBag size={18} />
                </button>
              </div>
              {["Sunglasses", "Optical frames"].includes(selected.category) && (
                <button className="try-button" onClick={() => setMirror(true)}>
                  <ScanFace size={20} /> Try it in the mirror{" "}
                  <ArrowUpRight size={18} />
                </button>
              )}
              <div className="detail-included">
                <Check size={16} />
                {selected.included}
              </div>
              <button
                className="detail-help text-link"
                onClick={() =>
                  whatsapp(
                    `Hi LOOKS HUT, I have a question about ${selected.name} in ${variant.name}.`,
                  )
                }
              >
                Have a question? Chat with us <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
        </Modal>
      )}
      {mirror && selected && variant && (
        <Mirror
          products={products}
          product={selected}
          variant={variant}
          onSelect={(p, v) => {
            setSelected(p);
            setVariant(v);
            setQty(1);
            setAddon(false);
          }}
          onClose={() => setMirror(false)}
          onAdd={() => {
            add();
            setMirror(false);
          }}
        />
      )}
      {bagOpen && (
        <Modal label="Your shopping bag" onClose={() => setBagOpen(false)}>
          <div className="bag-content">
            {order ? (
              <div className="order-success">
                <Check size={40} />
                <p className="eyebrow">REQUEST RECEIVED</p>
                <h2>
                  We have your
                  <br />
                  order request.
                </h2>
                <p>
                  Your request is saved. We will contact you to confirm stock,
                  delivery and payment.
                </p>
                <span className="order-reference">
                  Reference {order.slice(0, 8).toUpperCase()}
                </span>
                <p>No payment has been taken.</p>
                <button
                  className="dark-button"
                  onClick={() => setBagOpen(false)}
                >
                  Continue shopping <ArrowRight />
                </button>
              </div>
            ) : checkout ? (
              <>
                <button
                  className="text-link"
                  onClick={() => setCheckout(false)}
                >
                  ← Back to your bag
                </button>
                <h2>Your details.</h2>
                <p className="checkout-intro">
                  Send your order request. We’ll confirm delivery and arrange
                  payment with you.
                </p>
                <form onSubmit={submit} className="checkout-form">
                  <label>
                    Full name
                    <input
                      name="name"
                      autoComplete="name"
                      required
                      minLength={2}
                    />
                  </label>
                  <label>
                    Phone / WhatsApp
                    <input
                      name="phone"
                      autoComplete="tel"
                      type="tel"
                      required
                    />
                  </label>
                  <label>
                    Email (optional)
                    <input name="email" autoComplete="email" type="email" />
                  </label>
                  <label>
                    Delivery address
                    <textarea
                      name="address"
                      autoComplete="street-address"
                      required
                      minLength={8}
                    />
                  </label>
                  <div className="bag-total">
                    <span>Items subtotal</span>
                    <strong>{money(total)}</strong>
                  </div>
                  <p className="fine-print">
                    Delivery fee and availability will be confirmed before
                    payment. Your request doesn’t reserve stock.
                  </p>
                  {error && (
                    <p role="alert" className="error">
                      {error}
                    </p>
                  )}
                  <button className="dark-button" disabled={pending}>
                    {pending ? "Sending…" : "Send order request"}
                    <ArrowRight size={18} />
                  </button>
                </form>
              </>
            ) : (
              <>
                <p className="eyebrow">YOUR SHOPPING BAG</p>
                <h2>
                  The bag <span>({count})</span>
                </h2>
                {!rows.length ? (
                  <div className="empty-state">
                    <ShoppingBag size={40} />
                    <p>Your bag is empty.</p>
                    <button
                      className="dark-button"
                      onClick={() => {
                        setBagOpen(false);
                        shop();
                      }}
                    >
                      See all products <ArrowRight />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="bag-items">
                      {rows.map((i) => (
                        <div
                          className="bag-item"
                          key={`${i.productId}-${i.variantId}-${i.addon}`}
                        >
                          <img src={i.v.image} alt={i.p.name} />
                          <div>
                            <h3>{i.p.name}</h3>
                            <p>
                              {i.v.name}
                              {i.addon ? ` + ${i.p.addon?.name}` : ""}
                            </p>
                            <div className="quantity">
                              <button
                                aria-label={`Remove one ${i.p.name}`}
                                onClick={() => changeQty(i.index, -1)}
                              >
                                <Minus size={13} />
                              </button>
                              <span>{i.qty}</span>
                              <button
                                aria-label={`Add one ${i.p.name}`}
                                onClick={() => changeQty(i.index, 1)}
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                          </div>
                          <strong>
                            {money(
                              ((i.p.price || 0) +
                                (i.addon ? i.p.addon?.price || 0 : 0)) *
                                i.qty,
                            )}
                          </strong>
                        </div>
                      ))}
                    </div>
                    <div className="bag-total">
                      <span>Subtotal</span>
                      <strong>{money(total)}</strong>
                    </div>
                    <p className="fine-print">
                      Delivery and availability confirmed with your order.
                    </p>
                    <button
                      className="dark-button"
                      onClick={() => setCheckout(true)}
                    >
                      Continue to order <ArrowRight size={18} />
                    </button>
                    <button
                      className="try-button"
                      onClick={() =>
                        whatsapp(
                          `Hi LOOKS HUT! I'd like to order:\n${rows.map((i) => `${i.qty} × ${i.p.name} (${i.v.name})${i.addon ? " + " + i.p.addon?.name : ""}`).join("\n")}\nItems subtotal: ${money(total)}.`,
                        )
                      }
                    >
                      Order on WhatsApp <ArrowUpRight size={17} />
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </Modal>
      )}
      {info && (
        <Modal label={info} onClose={() => setInfo("")}>
          <div className="info-content">
            <p className="eyebrow">LOOKS HUT · HERE TO HELP</p>
            {info === "contact" ? (
              <>
                <h2>Contact us.</h2>
                <p>
                  Send us a message for styling help, availability, or an update
                  on your order.
                </p>
                <a
                  className="dark-button"
                  href="https://www.instagram.com/looks_hut1/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Message @looks_hut1 <Camera size={18} />
                </a>
                {settings.whatsapp && (
                  <a
                    className="try-button"
                    href={`https://wa.me/${settings.whatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Chat on WhatsApp <ArrowUpRight size={18} />
                  </a>
                )}
              </>
            ) : info === "delivery" ? (
              <>
                <h2>
                  From Lagos,
                  <br />
                  with love.
                </h2>
                <p>
                  {settings.deliveryNote ||
                    "We deliver across Nigeria. Tell us your location when you order and we’ll confirm the delivery fee and estimated arrival before payment."}
                </p>
                <h3>Returns & exchanges</h3>
                <p>
                  {settings.returnsNote ||
                    "Contact us with your order reference if you need help. We will confirm return and exchange terms before you pay."}
                </p>
              </>
            ) : info === "care" ? (
              <>
                <h2>How to care for your products.</h2>
                {settings.careNote && <p>{settings.careNote}</p>}
                <h3>Eyewear</h3>
                <p>
                  Use a clean lens cloth, store frames in their case, and avoid
                  heat or abrasive cleaners. Ask us for lens-specific care
                  advice.
                </p>
                <h3>Jewelry & watches</h3>
                <p>
                  Keep pieces dry and separate when stored. Avoid direct contact
                  with perfume and cleaning products. Confirm water resistance
                  and material care for your specific model before use.
                </p>
              </>
            ) : (
              <>
                <h2>
                  Your camera.
                  <br />
                  Your control.
                </h2>
                <p>
                  The mirror asks for permission before opening your camera.
                  Face tracking runs in your browser. Camera images are not sent
                  to our server or stored.
                </p>
                <p>
                  The mirror shows an approximate visual preview. Final scale,
                  finish and fit should be checked against the physical product.
                </p>
                <p>
                  Your bag and saved pieces stay in this browser. Order contact
                  details are stored so the shop can respond and fulfil your
                  request. Contact us to request removal.
                </p>
              </>
            )}
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button
            onClick={() => {
              setToast("");
              setSelected(null);
              setBagOpen(true);
            }}
          >
            View bag <ArrowUpRight size={14} />
          </button>
        </div>
      )}
    </>
  );
}
