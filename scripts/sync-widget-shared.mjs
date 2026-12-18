// Copies src/widget-shared/zam-games.js into every game widget that carries the
// ZAM GAMES markers, and writes the ES module copy for src/wyrm-hunt.
// Usage, from the repo root: pnpm sync:widgets
//
// A widget.html is changed only between the banner line (the "/* ===" line
// above "ZAM GAMES - identical") and the "END ZAM GAMES" line; the new block is
// re-indented to the indentation of that banner. Widgets without the markers
// are skipped and listed. A widget whose widget.html is assembled from
// dev/ (widgets/<id>/dev/assemble.mjs) gets its dev/game.js synced instead,
// and the assembler must be run to rebuild widget.html.
import {
    existsSync,
    readdirSync,
    readFileSync,
    statSync,
    writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcPath = join(root, "src", "widget-shared", "zam-games.js");
const wyrmPath = join(root, "src", "wyrm-hunt", "zam-games.js");
const START = "ZAM GAMES - identical in every game widget";
const END = "END ZAM GAMES";

const source = readFileSync(srcPath, "utf8")
    .replace(/\r\n/g, "\n")
    .replace(/\n*$/, "\n");
if (source.includes("</script"))
    throw new Error("zam-games.js must not contain a closing script tag");

function rel(p) {
    return relative(root, p).split("\\").join("/");
}

// Returns the updated text, or null when the markers are absent.
function spliceBlock(text, body) {
    const crlf = text.includes("\r\n");
    const lines = text.split(/\r?\n/);
    const s = lines.findIndex((l) => l.includes(START));
    if (s < 0) return null;
    const start = s - 1;
    if (start < 0 || !lines[start].includes("/* ====")) {
        throw new Error(
            "the line above the ZAM GAMES banner is not a /* ==== line",
        );
    }
    let end = -1;
    for (let i = s + 1; i < lines.length; i += 1) {
        if (lines[i].includes(END)) {
            end = i;
            break;
        }
    }
    if (end < 0) throw new Error("END ZAM GAMES line not found");
    const indent = lines[start].match(/^\s*/)[0];
    const block = body
        .replace(/\n$/, "")
        .split("\n")
        .map((l) => (l ? indent + l : l));
    const out = lines.slice(0, start).concat(block, lines.slice(end + 1));
    return out.join(crlf ? "\r\n" : "\n");
}

const changed = [];
const unchanged = [];
const skipped = [];
const failed = [];

const widgetsDir = join(root, "widgets");
for (const folder of readdirSync(widgetsDir).sort()) {
    const dir = join(widgetsDir, folder);
    if (!statSync(dir).isDirectory()) continue;
    const assembled = existsSync(join(dir, "dev", "assemble.mjs"));
    const target = assembled
        ? join(dir, "dev", "game.js")
        : join(dir, "widget.html");
    if (!existsSync(target)) {
        skipped.push(rel(target) + " (no file)");
        continue;
    }
    const text = readFileSync(target, "utf8");
    let next;
    try {
        next = spliceBlock(text, source);
    } catch (err) {
        failed.push(rel(target) + ": " + err.message);
        continue;
    }
    if (next === null) {
        skipped.push(rel(target));
        continue;
    }
    if (next === text) {
        unchanged.push(rel(target));
        continue;
    }
    writeFileSync(target, next);
    changed.push(
        rel(target) +
            (assembled
                ? "  (run node widgets/" +
                  folder +
                  "/dev/assemble.mjs to rebuild widget.html)"
                : ""),
    );
}

// src/wyrm-hunt is an ES module: the same code, imported and exported.
const wyrmText =
    'import { ZamWidget } from "./widget-api.js";\n\n' +
    source +
    "\nexport { ZamGames };\n";
const wyrmOld = existsSync(wyrmPath) ? readFileSync(wyrmPath, "utf8") : null;
if (wyrmOld !== wyrmText) {
    writeFileSync(wyrmPath, wyrmText);
    changed.push(rel(wyrmPath) + " (ES module copy)");
} else {
    unchanged.push(rel(wyrmPath));
}

for (const line of changed) console.log("changed   " + line);
for (const line of unchanged) console.log("unchanged " + line);
for (const line of skipped)
    console.log("skipped   " + line + " (no ZAM GAMES markers)");
for (const line of failed) console.log("FAILED    " + line);
if (failed.length) process.exitCode = 1;
