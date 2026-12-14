// Packs invite-card.webp into card.json, which assemble.mjs splices into the widget.
// Run from the repo root after render-art.js has produced a new card.
import { readFileSync, writeFileSync } from "node:fs";

const DEV = "widgets/com.zam.pizza-panic/dev/";
const buf = readFileSync(DEV + "invite-card.webp");
if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") throw new Error("invite-card.webp is not a WebP file");
// VP8X / VP8 / VP8L headers each keep the size in a different place
const kind = buf.toString("ascii", 12, 16);
let w, h;
if (kind === "VP8X") {
    w = 1 + buf.readUIntLE(24, 3);
    h = 1 + buf.readUIntLE(27, 3);
} else if (kind === "VP8 ") {
    w = buf.readUInt16LE(26) & 0x3fff;
    h = buf.readUInt16LE(28) & 0x3fff;
} else if (kind === "VP8L") {
    const b = buf.readUInt32LE(21);
    w = 1 + (b & 0x3fff);
    h = 1 + ((b >> 14) & 0x3fff);
} else throw new Error("unknown WebP chunk " + kind);
const meta = { name: "pizza-panic.webp", mime: "image/webp", w, h, size: buf.length, data: buf.toString("base64") };
writeFileSync(DEV + "card.json", JSON.stringify(meta));
console.log("card", meta.name, w + "x" + h, meta.size, "bytes");
