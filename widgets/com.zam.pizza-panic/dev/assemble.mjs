// Assembles widgets/com.zam.pizza-panic/widget.html from the part files in
// .pz-build, splicing the three shared blocks (SOUND EFFECTS, the livekit-client
// bundle, ZAM WIDGET API CLIENT) out of the Bumper Links widget so they stay
// byte-identical to every other game widget. Writes LF line endings.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const bl = readFileSync("widgets/com.zam.bumper-links/widget.html", "utf8");

function scriptAround(html, marker) {
    const i = html.indexOf(marker);
    if (i < 0) throw new Error("marker not found: " + marker);
    const start = html.lastIndexOf("<script>", i);
    const end = html.indexOf("</script>", i);
    if (start < 0 || end < 0) throw new Error("script tags not found: " + marker);
    return html.slice(start + "<script>".length, end).trim();
}
const sfx = scriptAround(bl, "SOUND EFFECTS - identical");
const lk = scriptAround(bl, "var LK=");

const cIdx = bl.indexOf("ZAM WIDGET API CLIENT - identical");
if (cIdx < 0) throw new Error("client block not found");
const cStart = bl.lastIndexOf("/*", cIdx);
const cEnd = bl.indexOf("*/", bl.indexOf("END ZAM WIDGET API CLIENT")) + 2;
const client = bl.slice(cStart, cEnd).trim();

const DEV = "widgets/com.zam.pizza-panic/dev/";
const card = JSON.parse(readFileSync(DEV + "card.json", "utf8"));
const cardConst =
    "const INVITE_CARD = " +
    JSON.stringify({ name: card.name, mime: card.mime, w: card.w, h: card.h, data: card.data }) +
    ";";
let game = readFileSync(DEV + "game.js", "utf8").replace(/\r\n/g, "\n");
game = game.replace("/*__INVITE_CARD__*/", cardConst);
if (!game.includes("const INVITE_CARD = {")) throw new Error("invite card placeholder not replaced");
const tune = JSON.parse(readFileSync(DEV + "tune.json", "utf8"));
game = game.replace("/*__TUNE__*/", "const TUNE = " + JSON.stringify(tune) + ";");
if (!game.includes("const TUNE = {")) throw new Error("tune placeholder not replaced");

const head = readFileSync(DEV + "head.html", "utf8").replace(/\r\n/g, "\n").trimEnd();
const body = readFileSync(DEV + "body.html", "utf8").replace(/\r\n/g, "\n").trimEnd();

const out =
    [head, body, "    <script>", sfx, "    </script>", "    <script>", lk, "    </script>", "    <script>", client, game.trimEnd(), "    </script>", "</body>", "</html>", ""].join("\n");

mkdirSync("widgets/com.zam.pizza-panic", { recursive: true });
writeFileSync("widgets/com.zam.pizza-panic/widget.html", out);
copyFileSync(DEV + "icon.png", "widgets/com.zam.pizza-panic/icon.png");
copyFileSync(DEV + "icon.svg", "widgets/com.zam.pizza-panic/icon.svg");
writeFileSync(DEV + "check-main.js", sfx + "\n" + client + "\n" + game);

if (out.includes("\u2014")) throw new Error("em dash in the widget");
console.log("widget.html", out.length, "bytes;", out.split("\n").length, "lines");