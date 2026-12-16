// Fills in `sha256` and `size` for every item (and its thumbnail) of a
// Profile Decorations store index, from the files next to it, and checks the
// index for the mistakes the plugin would reject.
// usage: node scripts/decorations-index.mjs [path/to/index.json]   (default: decorations/index.json)
import { createHash } from "node:crypto";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const indexPath = process.argv[2] ?? "decorations/index.json";
const root = dirname(indexPath);
const index = JSON.parse(readFileSync(indexPath, "utf8"));

const SLOTS = new Set(["avatarDecoration", "profileEffect", "frameTop", "frameBottom", "nameplate"]);
const MIMES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".jxl": "image/jxl",
  ".svg": "image/svg+xml",
  ".webm": "video/webm",
};
const THUMB_MIMES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_THUMB_BYTES = 256 * 1024;

const problems = [];
const ids = new Set();
const mimeOf = (path) => MIMES[path.slice(path.lastIndexOf(".")).toLowerCase()];
const hash = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

if (index.format !== 1) problems.push(`format must be 1`);
if (typeof index.name !== "string" || !index.name.trim()) problems.push(`name is required`);
for (const [n, item] of (index.items ?? []).entries()) {
  const at = `items[${n}] (${item.id ?? "?"})`;
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(item.id ?? "")) problems.push(`${at}: id must be lowercase letters, digits and dashes`);
  if (ids.has(item.id)) problems.push(`${at}: duplicate id`);
  ids.add(item.id);
  if (!SLOTS.has(item.slot)) problems.push(`${at}: slot must be one of ${[...SLOTS].join(", ")}`);
  if (typeof item.name !== "string" || !item.name.trim()) problems.push(`${at}: name is required`);
  item.rev ??= 1;
  for (const [key, max, allowed] of [
    ["file", MAX_BYTES, null],
    ["thumb", MAX_THUMB_BYTES, THUMB_MIMES],
  ]) {
    const rel = item[key];
    if (rel === undefined && key === "thumb") continue;
    if (typeof rel !== "string" || rel.startsWith("/") || rel.includes("..") || rel.includes("://")) {
      problems.push(`${at}: ${key} must be a path relative to the index`);
      continue;
    }
    const mime = mimeOf(rel);
    if (!mime || (allowed && !allowed.has(mime))) problems.push(`${at}: ${key} has an unsupported type`);
    if (key === "file") {
      if (mime === "video/webm" && item.slot !== "nameplate") problems.push(`${at}: only nameplates can be WebM`);
      item.mime = mime;
    }
    const path = join(root, rel);
    let size;
    try {
      size = statSync(path).size;
    } catch {
      problems.push(`${at}: ${rel} not found`);
      continue;
    }
    if (size > max) problems.push(`${at}: ${rel} is over ${max} bytes`);
    item[key === "file" ? "sha256" : "thumbSha256"] = hash(path);
    if (key === "file") item.size = size;
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
writeFileSync(indexPath, JSON.stringify(index, null, 2) + "\n");
console.log(`${index.items.length} items OK, ${indexPath} updated`);
