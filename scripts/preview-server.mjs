// Tiny static server for the local widget preview: node scripts/preview-server.mjs [dir] [port]
// Serves the widget folder so the preview page and widget.html share an http origin
// (the widget needs a real parent origin to talk to its fake host over postMessage).
import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(process.argv[2] || "widgets/com.zam.pizza-panic");
const port = Number(process.argv[3] || process.env.PORT || 55917);
const MIME = {
    ".html": "text/html; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json",
    ".css": "text/css; charset=utf-8",
};

createServer((req, res) => {
    let path = normalize(decodeURIComponent((req.url || "/").split("?")[0]));
    if (path === "/" || path === "\\") path = "/preview.html";
    const file = join(root, path);
    try {
        const st = statSync(file);
        if (!st.isFile()) throw new Error("not a file");
        const body = readFileSync(file);
        res.writeHead(200, { "content-type": MIME[extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
        res.end(body);
    } catch (_) {
        res.writeHead(404, { "content-type": "text/plain" });
        res.end("not found");
    }
}).listen(port, "127.0.0.1", () => {
    console.log("preview on http://127.0.0.1:" + port + "/preview.html (serving " + root + ")");
});