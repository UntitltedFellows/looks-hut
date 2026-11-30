# Repository status

The complete application source, product photographs, fonts and camera models are now in this repository. Storefront and owner administration share one codebase. The Vercel routing deployment is preserved in `deploy/vercel`; it serves the existing Sites/Cloudflare application and is not a native Vercel backend migration. The public `/looks-hut-admin` entry redirects to the protected origin dashboard so sign-in keeps working. Her admin email remains pending.

The two large camera WebAssembly files are committed as lossless `.wasm.gz` files. `npm run dev` and `npm run build` restore and verify their exact original bytes automatically. To restore them separately, run `node scripts/prepare-vision.mjs`.

---

# LOOKS HUT

Immersive Oxblood Seal storefront with product photography, interactive Three.js displays, and a browser camera mirror.

## Run

Use Node 22.13 or newer. Install with `npm ci`, then run `npm run dev`. Run `npm run build` for the production Worker bundle. The app uses Vinext, React, Three.js, MediaPipe, Cloudflare D1 and R2.

The hosting project is declared in `.openai/hosting.json`. D1 stores product overrides, settings and order requests. R2 stores new product photos. Generated schema migrations live in `drizzle/` and are applied by the hosting workflow. Local migrations follow the starter D1 instructions and use `.wrangler/state`.

## Store management

`/looks-hut-admin` provides product uploads, prices, finishes, stock editing, order requests and the WhatsApp/delivery settings. Its API authorizes the configured store owner email server-side. Set `ADMIN_EMAILS` to a comma-separated list of verified management account emails when adding the business owner. Visitor access is controlled separately through the hosting access policy.

WhatsApp is set to the business number supplied in this conversation. Product prices and included packaging are transcribed from the supplied WhatsApp screenshots. Shield sunglasses remain price-on-enquiry because no exact price was supplied. Product quantities are initially unknown and need confirmation. Setting stock to zero marks a variant sold out.

Orders are saved as requests. They do not charge a card or reserve stock. Merchant payments, final delivery rates and return terms require the owner's setup. Completing or dispatching a request does not automatically change stock, so stock must be updated in the product editor for website and WhatsApp sales.

## 3D and camera

Hero, shelf and product views use procedural 3D representations. The camera mirror uses locally hosted MediaPipe face, hand or pose models and a Three.js overlay. Camera frames stay in the browser. Camera access is opt-in and tracks stop when the mirror closes, the camera is switched off, or the page is hidden.

The models are approximate visual representations drawn from photographs. They are not measured digital twins. Per-SKU geometry, real dimensions, lens tint, frame materials, chain drape and limb occlusion need physical-product validation before making exact-fit claims. Necklace previews represent their heart motifs and spiral cuffs represent their stone finishes, with remaining detail differences to validate against physical stock. Runtime camera framing varies by category. Photographs remain the source of truth.

The original spherical face occluder has been replaced with the tracked face tessellation. Eyewear now anchors at the eye line, and acetate material colours are independent of lens/temple swatches. `node --experimental-strip-types scripts/verify-try-on.mjs` checks the material and alignment regressions.

The verification browser disables WebGL and has no usable camera, so rendered 3D and live fit have not been visually validated there. Photo fallbacks and the storefront shopping flow were verified. Test the mirror on real Android and iPhone devices before a public launch.

## Verification

Run `npx tsc --noEmit` and `npm run build`. Browser checks cover product/finish selection, packaging price addition, cart totals, order request validation and confirmation. API checks should include management authorization and valid/invalid request handling. Use test records only in the local preview database.

## Assets

Product photography comes from the supplied uploads. Brand logos and fonts come from the approved LOOKS HUT asset kit. Fonts retain their supplied license in `public/brand/`. The hero fallback may include an AI-isolated product image based on the supplied After Hours frame photograph. Keep the original product photographs available for comparison.

## Shop and store management

The homepage shows four featured products. `/shop` has category filters, search, sorting and pages of 12 products. A 205-product render check confirms the homepage stays short and the shop spans 18 pages. Product names, descriptions and shopping instructions use simple English.

`/looks-hut-admin` now includes an overview, searchable catalogue, drafts, published and archived products, duplicate-to-draft, per-finish stock, cover photos, up to eight extra photos per finish, optional packaging charges, frame measurement fields, order status management and store delivery/return/care settings. Archived products can be restored; they are not permanently deleted. Public catalogue responses and order validation exclude drafts and archived items. The owner can download catalogue and inventory backups. Uploaded photos are saved to R2 and only become attached to the storefront after product save. Her admin email is still pending, so no new account was granted access.

The camera mirror is glasses-only. It starts and resets to the minimum 70% fit for every product and finish. Frame silhouettes, hardware and lens gradients have been refined against the supplied photos; these remain reconstructed models, not scanned or measured exact replicas. Ask the owner for front/side product references and printed dimensions before claiming exact fit or an exact physical copy. Only face tracking is loaded.

Scroll reveals use IntersectionObserver, with short row-based staggering; native page transitions, button feedback and modal entry/exit animations respect reduced motion.

Additional checks: `node --experimental-vm-modules scripts/verify-store.mjs` and `node scripts/verify-shop.mjs`. Store tests use isolated in-memory bindings and never write to live customer records. Local preview routing was unavailable in the verification session; live camera fit and owner dashboard browser interactions still require real-device/account confirmation.

## GitHub and Vercel hosting

Source repository: https://github.com/UntitltedFellows/looks-hut. Storefront and administration share this repository. `/looks-hut-admin` is the canonical protected owner dashboard; `/studio` redirects there. Her verified admin email is still pending.

Vercel project root is `deploy/vercel`. It intentionally deploys a routing gateway, with no framework build or install, rather than attempting to run the Cloudflare Worker on Node. Public routes proxy to the existing live Sites origin, including shopping, images, camera assets and public order requests. Admin routes redirect to the canonical Sites origin so its verified sign-in cookie and protected upload/catalog/order APIs stay on the same origin. This is not a native Vercel backend migration. Database records and uploaded photos remain in the existing D1/R2 resources. No customer records or credentials are committed to GitHub.

Vercel Git deployments update the routing configuration. Application source changes still need the Sites source/build/publish workflow to update the origin; a GitHub push alone does not rebuild that Cloudflare application. To migrate it fully to Vercel later, replace Cloudflare storage bindings and Sites authentication with independently provisioned database, media storage and authentication services, then migrate existing records and uploads before switching traffic.
