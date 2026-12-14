// Screenshots of the game in fixed situations, the same every run: the deal and the computer's
// choices use a seeded random generator, and each scene sets the hands and the pieces itself.
// Output goes to _artifacts/shots/.
//
//   node src/wyrm-hunt/shots.mjs              every scene
//   node src/wyrm-hunt/shots.mjs choice art   the named scenes
//   PROBE='<js>' node src/wyrm-hunt/shots.mjs choice   also prints what the expression returns in the page
//
// The widget must be built first (pnpm build:wyrm-hunt).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright-core";
import { chromiumPath } from "./anim/run.mjs";
import { CARDS } from "./rules.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const out = join(root, "_artifacts", "shots");
const widget = join(root, "widgets", "com.zam.wyrm-hunt", "widget.html");

const DRAGON = 0;
const DWARVES = 1;
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const PHONE = devices["Pixel 7"];

// The two hands used by the scenes, as card specs ("bite 2/move 2": a card with Bite 2 or Move 2).
const DRAGON_HAND = ["bite 2/move 2", "fire 2", "flight", "move 1/guard", "bite 3", "guard"];
const DWARF_HAND = ["strike 1/step 1", "crossbow 1/march 1", "step 1/shield", "rally 1", "net/step 1", "strike 2"];
// The dragon in the middle with the Warden next to it, so Bite and Strike can be played.
const PIECES = { dragon: [0, 0], dwarves: [[-2, 2], [0, 1], [2, -2]] };
const LOG = ["Computer played Step 1 / Shield (Step 1)", "Computer played Crossbow 1 / Step 1 (Crossbow 1): dragon wounded (Armor)", "You drew two cards"];

/**
 * Each scene: the device, the side played, the hand, the pieces, and what to show:
 * "hand" (the cards), "card" (the picked card and its options), "page" (the whole screen)
 * or "art" (every baked card picture). `pick` picks that card; `hover` hovers its first option;
 * `pending` is an attack waiting for the player's answer, and `tapHit` blocks its first hit;
 * `menu` opens the phone's three-dot menu; `tapCard` taps that card last, e.g. to show why it
 * cannot be played.
 */
const SCENES = {
    table: { device: DESKTOP, side: DRAGON, hand: DRAGON_HAND, show: "page" },
    "dragon-hand": { device: DESKTOP, side: DRAGON, hand: DRAGON_HAND, show: "hand" },
    "dwarf-hand": { device: DESKTOP, side: DWARVES, hand: DWARF_HAND, show: "hand" },
    choice: { device: DESKTOP, side: DRAGON, hand: DRAGON_HAND, pick: "bite 2/move 2", show: "card" },
    "choice-hover": { device: DESKTOP, side: DRAGON, hand: DRAGON_HAND, pick: "bite 2/move 2", hover: true, show: "card" },
    "dwarf-choice": { device: DESKTOP, side: DWARVES, hand: DWARF_HAND, pick: "strike 1/step 1", show: "card" },
    // the dragon breathes fire on the Archer; the dwarves may block with a Shield card
    "phone-block": { device: PHONE, side: DWARVES, hand: DWARF_HAND, pending: { attacker: DRAGON, defender: DWARVES, k: "fire", by: [], hits: [{ target: 0, dmg: 2 }], alloc: [] }, tapHit: true, show: "page" },
    "phone-notice": { device: PHONE, side: DWARVES, hand: DWARF_HAND, pending: { attacker: DRAGON, defender: DWARVES, k: "fire", by: [], hits: [{ target: 0, dmg: 2 }], alloc: [] }, tapHit: true, tapCard: "rally 1", show: "page" },
    // at 2x, the software renderer captures a frame from before the notice appeared
    notice: { device: { ...DESKTOP, deviceScaleFactor: 1 }, side: DRAGON, hand: DRAGON_HAND, tapCard: "guard", show: "page" },
    "phone-menu": { device: PHONE, side: DRAGON, hand: DRAGON_HAND, menu: true, show: "page" },
    "phone-choice": { device: PHONE, side: DRAGON, hand: DRAGON_HAND, pick: "bite 2/move 2", show: "page" },
    art: { device: DESKTOP, side: DRAGON, hand: DRAGON_HAND, show: "art" },
};

/** The ids of the cards with these specs, each id used once. */
function cardIds(specs) {
    const used = new Set();
    return specs.map((spec) => {
        const id = CARDS.findIndex((c, i) => !used.has(i) && c.opts.map((o) => o.k + (o.n ? " " + o.n : "")).join("/") === spec);
        if (id === -1) throw new Error("no card " + spec);
        used.add(id);
        return id;
    });
}

/** Serves the built widget on a free local port. */
async function serve() {
    const html = readFileSync(widget);
    const server = createServer((req, res) => {
        res.writeHead(200, { "content-type": "text/html" });
        res.end(html);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    return server;
}

/** Replaces the page's random numbers (the deal's seeds and the computer's choices) with a fixed sequence. */
function seedRandom() {
    let x = 0x2f6b1d;
    const next = () => {
        x = (Math.imul(x, 1103515245) + 12345) >>> 0;
        return x / 4294967296;
    };
    Math.random = next;
    crypto.getRandomValues = (a) => {
        for (let i = 0; i < a.length; i++) a[i] = Math.floor(next() * 256);
        return a;
    };
}

/** Puts the open practice game into the scene's situation: the player's turn, with its hand and pieces. */
function stage({ side, hand, pieces, log, pending }) {
    const w = window.wyrm;
    const g = w.curGame();
    // the computer must not move while the scene is set up
    clearTimeout(g.botTimer);
    g.botTimer = 0;
    // a new state object: the turn machine looks again only at a state it has not seen
    const st = structuredClone(g.state);
    g.state = st;
    Object.assign(st, { phase: "play", turn: side, actionsUsed: 0, actionsMax: 2, dragonFirstDone: true, pending: null, needDiscard: 0, fx: [] });
    st.hands[side] = hand;
    if (pending) {
        st.pending = pending;
        st.turn = pending.attacker;
    }
    st.dragon.pos = pieces.dragon;
    pieces.dwarves.forEach((pos, i) => (st.dwarves[i].pos = pos));
    g.log = log;
    w.refresh();
}

async function shoot(browser, name, scene) {
    const context = await browser.newContext(scene.device);
    await context.addInitScript(seedRandom);
    const page = await context.newPage();
    page.on("pageerror", (e) => console.error(name + ": " + e.message));
    await page.goto(url + "?theme=dark&perf");
    await page.waitForFunction(() => window.wyrmBoard && window.wyrmBoard.artDone, null, { timeout: 240000 });

    if (scene.side === DWARVES) await page.click("text=The Dwarves", { force: true });
    await page.click("text=Practice", { force: true });
    await page.waitForFunction(() => window.wyrm.curGame() && window.wyrm.curGame().state);
    await page.evaluate(stage, { side: scene.side, hand: cardIds(scene.hand), pieces: PIECES, log: LOG, pending: scene.pending });
    // the pieces glide to their places and the cards fly in from the deck
    await page.waitForTimeout(2500);

    if (scene.pick) {
        const spec = cardIds(scene.hand)[scene.hand.indexOf(scene.pick)];
        await page.click(`.hand .card[data-id="${spec}"]`);
        await page.waitForTimeout(600);
    }
    if (scene.menu) {
        await page.click(".tools .more");
        await page.waitForTimeout(300);
    }
    if (scene.tapHit) {
        await page.click(".hit");
        await page.waitForTimeout(600);
    }
    if (scene.tapCard) {
        const spec = cardIds(scene.hand)[scene.hand.indexOf(scene.tapCard)];
        // a click event, since on the phone the card may be scrolled out of the wheel
        await page.$eval(`.hand .card[data-id="${spec}"]`, (el) => el.click());
        await page.waitForTimeout(500);
        // the notice fades after two seconds, sooner than a slow software render can capture it;
        // it is shown at rest
        await page.evaluate(() => document.querySelectorAll(".notice").forEach((el) => el.getAnimations().forEach((a) => a.cancel())));
    }
    if (scene.hover) {
        await page.hover(".card .choice");
        await page.waitForTimeout(400);
    }
    // the mouse rests off the cards unless a scene hovers something
    else await page.mouse.move(5, 5);

    if (process.env.PROBE) console.log(await page.evaluate(process.env.PROBE));
    const file = join(out, name + ".png");
    if (scene.show === "art") await saveArt(page, name);
    else await page.screenshot({ path: file, clip: await clipFor(page, scene.show) });
    console.log(file);
    await context.close();
}

/** The part of the screen a scene shows; undefined for the whole screen. */
async function clipFor(page, show) {
    if (show === "page") return undefined;
    return page.evaluate((show) => {
        const pad = 30;
        const boxes = show === "hand" ? [...document.querySelectorAll(".hand .card")] : [document.querySelector(".card.sel"), document.querySelector(".card.sel .choices")];
        const rects = boxes.filter(Boolean).map((e) => e.getBoundingClientRect());
        const x = Math.max(0, Math.min(...rects.map((r) => r.left)) - pad);
        const y = Math.max(0, Math.min(...rects.map((r) => r.top)) - pad);
        const right = Math.min(innerWidth, Math.max(...rects.map((r) => r.right)) + pad);
        const bottom = Math.min(innerHeight, Math.max(...rects.map((r) => r.bottom)) + pad);
        return { x, y, width: right - x, height: bottom - y };
    }, show);
}

/** Writes every baked card picture side by side on one sheet. */
async function saveArt(page, name) {
    const html = await page.evaluate(() => {
        const cells = Object.entries(window.wyrmBoard.art).map(([kind, src]) => `<figure><img src="${src}"><figcaption>${kind}</figcaption></figure>`);
        return `<body style="margin:0;background:#100f0f;color:#cecdc3;font:15px sans-serif;display:grid;grid-template-columns:repeat(4,320px);gap:8px;padding:8px">${cells.join("")}<style>figure{margin:0}img{width:320px;display:block}</style>`;
    });
    await page.setContent(html);
    await page.screenshot({ path: join(out, name + ".png"), fullPage: true });
}

mkdirSync(out, { recursive: true });
const wanted = process.argv.slice(2);
for (const name of wanted) if (!SCENES[name]) throw new Error("no scene " + name + "; scenes: " + Object.keys(SCENES).join(", "));
const server = await serve();
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: chromiumPath(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
    for (const name of wanted.length ? wanted : Object.keys(SCENES)) await shoot(browser, name, SCENES[name]);
} finally {
    await browser.close();
    server.close();
}
