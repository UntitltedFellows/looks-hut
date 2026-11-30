import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
const outfile = path.resolve(".sites-runtime/shop-render.cjs");
await build({
  entryPoints: ["components/Store.tsx"],
  outfile,
  bundle: true,
  platform: "node",
  format: "cjs",
  packages: "external",
  logLevel: "silent",
});
const require = createRequire(import.meta.url);
const Store = require(outfile).default;
const sample = Array.from({ length: 205 }, (_, i) => ({
  id: "test-" + i,
  name: "Product " + i,
  category: "Sunglasses",
  price: 5000 + i,
  description: "Test product",
  included: "Case",
  shape: "square",
  variants: [
    {
      id: "v",
      name: "Black",
      color: "#151515",
      image: "/products/placeholder.svg",
      stock: 10,
    },
  ],
}));
for (const [shopPage, count] of [
  [false, 4],
  [true, 12],
]) {
  const markup = renderToStaticMarkup(
    React.createElement(Store, { shopPage, initialProducts: sample }),
  );
  assert.equal(
    (markup.match(/class="product-card"/g) || []).length,
    count,
    shopPage
      ? "shop renders 12 products per page"
      : "homepage stays at four featured products",
  );
  if (shopPage) {
    assert.ok(markup.includes("Page 1 of 18"));
    assert.ok(markup.includes("Search shop"));
  } else {
    assert.ok(markup.includes("See all products"));
    assert.ok(!markup.includes("Product 204"));
  }
}
await fs.rm(outfile);
const mirrorOut = path.resolve(".sites-runtime/mirror-render.cjs");
await build({
  entryPoints: ["components/Mirror.tsx"],
  outfile: mirrorOut,
  bundle: true,
  platform: "node",
  format: "cjs",
  packages: "external",
  logLevel: "silent",
});
const Mirror = require(mirrorOut).default;
const jewelry = {
  ...sample[0],
  id: "jewel",
  name: "Necklace",
  category: "Necklaces",
};
const markup = renderToStaticMarkup(
  React.createElement(Mirror, {
    products: [sample[0], jewelry],
    product: sample[0],
    variant: sample[0].variants[0],
    onSelect() {},
    onClose() {},
    onAdd() {},
  }),
);
assert.ok(markup.includes('min="0.7"'));
assert.ok(
  markup.includes('value="0.7"'),
  "initial fit starts at the slider minimum",
);
assert.ok(
  !markup.includes("Try Necklace"),
  "jewelry is excluded from the mirror",
);
await fs.rm(mirrorOut);
console.log(
  "Passed 205-product render checks: four homepage products, 12 per shop page, 18 pages, search and shop links.",
);
