import { readFile, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
const files = [
  {
    "name": "vision_wasm_internal.wasm",
    "sha": "458f0f00aeabf1800f0ef77cf8b5a6b3b1c01a6f"
  },
  {
    "name": "vision_wasm_module_internal.wasm",
    "sha": "cf0b6ac78f3dc2cf9c59f283527c24b35775deb1"
  }
];
for (const file of files) {
  const target = new URL("../public/vision/" + file.name, import.meta.url);
  const compressed = new URL(target.href + ".gz");
  const data = gunzipSync(await readFile(compressed));
  const hash = createHash("sha1").update("blob " + data.length + "\0").update(data).digest("hex");
  if (hash !== file.sha) throw new Error("Camera asset integrity check failed: " + file.name);
  await writeFile(target, data);
}
console.log("Camera assets restored and verified.");
