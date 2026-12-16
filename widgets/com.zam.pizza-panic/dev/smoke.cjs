// Headless smoke test: loads the widget's main script against a stubbed DOM and
// exercises the station loop, order matching, mistakes and standings.
const fs = require("fs");
const vm = require("vm");

const code = fs.readFileSync("widgets/com.zam.pizza-panic/dev/check-main.js", "utf8");

const ctxStub = new Proxy(
    {},
    {
        get(t, p) {
            if (p in t) return t[p];
            if (p === "measureText") return () => ({ width: 42 });
            return () => {};
        },
        set(t, p, v) {
            t[p] = v;
            return true;
        },
    },
);
function mkEl(id) {
    return {
        id,
        hidden: false,
        textContent: "",
        className: "",
        title: "",
        type: "",
        checked: true,
        value: "",
        style: {},
        dataset: {},
        children: [],
        appendChild(c) {
            this.children.push(c);
            return c;
        },
        addEventListener() {},
        removeEventListener() {},
        setAttribute(k, v) {
            this[k] = v;
        },
        getAttribute(k) {
            return this[k];
        },
        getBoundingClientRect() {
            return { width: 800, height: 500, left: 0, top: 0 };
        },
        focus() {},
        getContext() {
            return ctxStub;
        },
        classList: { add() {}, remove() {} },
    };
}
const els = new Map();
const sandbox = {
    console,
    performance,
    crypto,
    TextEncoder,
    TextDecoder,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    setInterval,
    btoa,
    atob,
    File,
    Blob,
    Math,
    JSON,
    Promise,
    Map,
    Set,
    Array,
    Object,
    Number,
    String,
    Boolean,
    Error,
    RegExp,
    Uint8Array,
    ResizeObserver: class {
        observe() {}
    },
    requestAnimationFrame: () => 0,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.document = {
    readyState: "complete",
    getElementById: (id) => {
        if (!els.has(id)) els.set(id, mkEl(id));
        return els.get(id);
    },
    createElement: (tag) => mkEl(tag),
    documentElement: {
        getAttribute: () => "light",
        setAttribute() {},
    },
    querySelectorAll: () => [],
    head: { prepend() {}, appendChild() {} },
    addEventListener() {},
};
sandbox.location = { search: "?userId=@a:x&roomId=!r:x&parentUrl=" };
sandbox.localStorage = { getItem: () => null, setItem() {} };
sandbox.addEventListener = () => {};
vm.createContext(sandbox);
vm.runInContext(
    code +
        "\n;globalThis.__t = { EVENT_TYPE, LIVE_TYPE, ingest, openNet, resetStation, stationStep, paintSauce, applyIngredient, undoDrop, SHIP_X, ENTER_X, validSnap, advanceBelt, draw, crossMs, isDone, mistake, standings, maybeDone, canPlay, elapsed, levelOf, makeRecipe, mulberry32, matchesOrder, neededCounts, spotFor, get st() { return st; }, get net() { return net; }, get games() { return games; }, get spect() { return spect; } };",
    sandbox,
);
const T = sandbox.__t;
let failures = 0;
function ok(cond, label) {
    if (cond) console.log("pass  " + label);
    else {
        failures++;
        console.log("FAIL  " + label);
    }
}

// ---- Round lifecycle through room events ----
const now = Date.now();
const gid = "abcd1234abcd1234";
let g = T.ingest({ type: T.EVENT_TYPE, sender: "@a:x", event_id: "$1", origin_server_ts: now, content: { v: 1, kind: "new", game: gid, lt: 3, mode: "round", secs: 180 } });
ok(g && g.phase === "lobby" && g.players.length === 1, "new round creates a lobby");
T.ingest({ type: T.EVENT_TYPE, sender: "@b:x", event_id: "$2", origin_server_ts: now, content: { v: 1, kind: "join", game: gid, lt: 1 } });
ok(g.players.length === 2, "second player joins");
T.ingest({ type: T.EVENT_TYPE, sender: "@a:x", event_id: "$3", origin_server_ts: now, content: { v: 1, kind: "start", game: gid, players: ["@a:x", "@b:x"], lt: [3, 1], mode: "round", secs: 180, seed: 7 } });
ok(g.phase === "play" && g.seed === 7, "start flips the round to play");
T.ingest({ type: T.EVENT_TYPE, sender: "@b:x", event_id: "$4", origin_server_ts: now, content: { v: 1, kind: "start", game: gid, players: ["@a:x"], seed: 7 } });
ok(g.players.length === 2, "a second start from a non-creator is ignored");

// ---- The station ----
function buildTo(slot, rec) {
    T.paintSauce(slot, rec.s, 900);
    if (rec.cheese) T.applyIngredient("cheese", 0, slot);
    if (rec.a >= 0) for (let i = 0; i < rec.an; i++) T.applyIngredient("tray", rec.a, slot);
    if (rec.b >= 0) for (let i = 0; i < rec.bn; i++) T.applyIngredient("tray", rec.b, slot);
}
const openRecs = () => T.st.tickets.filter((t) => !t.filled).map((t) => t.rec);
T.openNet(g);
ok(T.net && T.net.mySlot === 0, "the creator's device opens the net as player 0");
T.net.t0 -= 4000; // skip the countdown
T.stationStep(4000);
ok(T.st.tickets.length === 3 && T.st.pizzas.length === 3, "a round fills the belt with three orders and three pizzas");
ok(T.st.pizzas.map((p) => p.slot).join(",") === "0,1,2", "the pizzas sit in the three slots");
const rec = T.st.tickets[0].rec;
ok(rec.s >= 0 && (rec.cheese === 0 || rec.cheese === 1) && (rec.a === -1 || rec.a >= 0), "the recipe is well formed: " + JSON.stringify(rec));
T.paintSauce(2, rec.s, 300);
ok(!T.matchesOrder(rec, T.st.pizzas[2]), "sauce under the mark does not count");
buildTo(2, rec);
ok(T.st.made === 1 && T.st.streak === 1 && T.st.tickets.length === 2 && T.st.pizzas.length === 2, "a correct lead pizza ships itself");
const need = [0, 0, 0, 0];
if (rec.a >= 0) need[rec.a] = rec.an;
if (rec.b >= 0) need[rec.b] = rec.bn;
ok(T.matchesOrder(rec, { sauce: rec.s, cov: 100, cheese: rec.cheese, counts: need }), "matchesOrder accepts an exact build");
ok(T.matchesOrder(rec, { sauce: rec.s, cov: 100, cheese: 1, counts: need.map((n) => n + 1) }), "matchesOrder accepts extras: the order is a minimum");
T.stationStep(T.st.lastEl + 10);
ok(T.st.tickets.length === 3 && T.st.pizzas.length === 3, "the round belt refills");
ok(T.st.pizzas.map((p) => p.slot).join(",") === "0,1,2", "resupply enters at the left slot and the belt stays ordered");
buildTo(1, openRecs()[0]);
ok(T.st.made === 1 && T.isDone(T.st.pizzas[1]) && T.st.pizzas.length === 3, "a ready pizza waits for the lead one");
try {
    T.draw();
    ok(true, "draw runs over a round board");
} catch (e) {
    ok(false, "draw runs over a round board (" + e.message + ")");
}
buildTo(2, openRecs()[0]);
ok(T.st.made === 3 && T.st.tickets.length === 1 && T.st.pizzas.length === 1, "shipping chains through the ready pizzas behind it");
// an expired ticket is a mistake
T.stationStep(T.st.lastEl + 10);
const t0 = T.st.tickets.find((t) => !t.filled);
t0.pat = 5;
T.stationStep(t0.born + 20);
ok(T.st.misses === 1 && T.st.streak === 0 && T.st.made === 3, "an expired ticket is a mistake");
// undo takes the last ingredient back
T.stationStep(T.st.lastEl + 10);
const p3 = T.st.pizzas.findIndex((p) => p.sauce === -1);
T.applyIngredient("tray", 0, p3);
ok(T.st.pizzas[p3].counts[0] === 1, "a topping lands on the pizza");
T.undoDrop();
ok(T.st.pizzas[p3].drops.length === 0 && T.st.pizzas[p3].counts.every((c) => c === 0), "undo removes the last drop");
// three mistakes fire the chef
T.mistake();
ok(!T.st.out && T.st.misses === 2, "the second mistake keeps the shift going");
T.mistake();
ok(T.st.out === true && T.st.misses === 3, "the third mistake fires the chef");
ok(T.canPlay() === false, "a fired chef can no longer play");

// ---- Spectator snapshots ----
T.net.t0 -= 0;
const snap = { k: "snap", to: "@c:x", made: 2, misses: 0, lvl: 1, out: 0, el: 1000, q: [rec.s, rec.cheese, rec.a, rec.an, rec.b, rec.bn, 5000, 9000, rec.s, 100, rec.cheese, rec.an, 0, 0, 0, 120, 0, 0] };
ok(snap.q.length === 18, "a snapshot row is 17 integers");
ok(T.validSnap(snap) !== null, "snapshots validate");
ok(T.validSnap(Object.assign({}, snap, { q: snap.q.slice(0, 16) })) === null, "a ragged snapshot row is rejected");
T.ingest({ type: T.EVENT_TYPE, sender: "@b:x", event_id: "$5", origin_server_ts: now, content: { v: 1, kind: "result", game: gid, made: 3, misses: 1, best: 2, out: 0, surv: 90000 } });
T.ingest({ type: T.EVENT_TYPE, sender: "@a:x", event_id: "$6", origin_server_ts: now, content: { v: 1, kind: "result", game: gid, made: 5, misses: 3, best: 4, out: 1, surv: 120000 } });
ok(g.phase === "done", "the round ends once every chef reported");
const rows = T.standings(g);
ok(rows[0].u === "@a:x" && rows[0].res.made === 5, "round mode ranks by pizzas made");
// survival mode ranks survivors first
const sg = T.ingest({ type: T.EVENT_TYPE, sender: "@a:x", event_id: "$7", origin_server_ts: now, content: { v: 1, kind: "new", game: "1111222233334444", lt: 3, mode: "survival", secs: 0 } });
T.ingest({ type: T.EVENT_TYPE, sender: "@a:x", event_id: "$8", origin_server_ts: now, content: { v: 1, kind: "start", game: "1111222233334444", players: ["@a:x"], lt: [3], mode: "survival", secs: 0, seed: 3 } });
T.ingest({ type: T.EVENT_TYPE, sender: "@a:x", event_id: "$9", origin_server_ts: now, content: { v: 1, kind: "result", game: "1111222233334444", made: 4, misses: 3, best: 3, out: 1, surv: 60000 } });
const srows = T.standings(sg);
ok(srows[0].u === "@a:x" && sg.phase === "done", "a lone survival round ends when its chef reports");
// any position fills any matching order, the most urgent one first
const fg = T.ingest({ type: T.EVENT_TYPE, sender: '@a:x', event_id: '', origin_server_ts: now, content: { v: 1, kind: 'new', game: '5555666677778888', lt: 3, mode: 'round', secs: 180 } });
T.ingest({ type: T.EVENT_TYPE, sender: '@a:x', event_id: '', origin_server_ts: now, content: { v: 1, kind: 'start', game: '5555666677778888', players: ['@a:x'], lt: [3], mode: 'round', secs: 180, seed: 11 } });
T.openNet(fg);
T.net.t0 -= 4000;
T.stationStep(4000);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
ok(T.st.tickets.length === 3, 'the fill game fills its belt');
const dup = T.st.tickets[0].rec;
T.st.tickets[0].filled = 1; // its own order already taken
T.st.tickets[1].rec = dup;
T.st.tickets[1].born -= 5000;
T.paintSauce(0, dup.s, 900);
if (dup.cheese) T.applyIngredient('cheese', 0, 0);
if (dup.a >= 0) for (let i = 0; i < dup.an; i++) T.applyIngredient('tray', dup.a, 0);
if (dup.b >= 0) for (let i = 0; i < dup.bn; i++) T.applyIngredient('tray', dup.b, 0);
ok(T.st.tickets[1].filled === 1, 'the open identical order is served when its own is taken');
T.st.tickets[2].rec = { s: (dup.s + 1) % 2, cheese: 1, a: dup.a >= 0 ? (dup.a + 1) % 4 : 0, an: 1, b: -1, bn: 0 };
T.paintSauce(2, dup.s, 900);
if (dup.cheese) T.applyIngredient('cheese', 0, 2);
if (dup.a >= 0) for (let i = 0; i < dup.an; i++) T.applyIngredient('tray', dup.a, 2);
if (dup.b >= 0) for (let i = 0; i < dup.bn; i++) T.applyIngredient('tray', dup.b, 2);
ok(T.st.made === 1 && T.st.tickets.length === 2 && !T.isDone(T.st.pizzas[0]), 'the lead takes the order from the pizza behind it, which then waits');
// two identical orders: filling both must not mark a third pizza done
const hh = T.ingest({ type: T.EVENT_TYPE, sender: '@a:x', event_id: '$40', origin_server_ts: now, content: { v: 1, kind: 'new', game: '3333444455556666', lt: 3, mode: 'round', secs: 180 } });
T.ingest({ type: T.EVENT_TYPE, sender: '@a:x', event_id: '$41', origin_server_ts: now, content: { v: 1, kind: 'start', game: '3333444455556666', players: ['@a:x'], lt: [3], mode: 'round', secs: 180, seed: 21 } });
T.openNet(hh);
T.net.t0 -= 4000;
T.stationStep(4000);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
ok(T.st.tickets.length === 3, 'the duplicate game fills its belt');
const rx = { s: 0, cheese: 1, a: 0, an: 1, b: -1, bn: 0 };
T.st.tickets[0].rec = rx;
T.st.tickets[1].rec = rx;
T.st.tickets[2].rec = { s: 1, cheese: 1, a: 1, an: 1, b: -1, bn: 0 };
buildTo(0, rx);
buildTo(1, rx);
ok(T.st.tickets.filter((t) => t.filled).length === 2, 'both identical orders are served');
ok(T.st.pizzas.filter((p) => T.isDone(p)).length === 2, 'only the finished pizzas are done');
ok(T.st.made === 0, 'nothing ships while the lead is open');
// the reported case: X Y X, finishing Y and the rightmost X
const hk = T.ingest({ type: T.EVENT_TYPE, sender: '@a:x', event_id: '$50', origin_server_ts: now, content: { v: 1, kind: 'new', game: '2222333344445555', lt: 3, mode: 'round', secs: 180 } });
T.ingest({ type: T.EVENT_TYPE, sender: '@a:x', event_id: '$51', origin_server_ts: now, content: { v: 1, kind: 'start', game: '2222333344445555', players: ['@a:x'], lt: [3], mode: 'round', secs: 180, seed: 31 } });
T.openNet(hk);
T.net.t0 -= 4000;
T.stationStep(4000);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
ok(T.st.tickets.length === 3, 'the X Y X game fills its belt');
T.st.tickets[0].rec = rx;
T.st.tickets[1].rec = { s: 1, cheese: 1, a: 1, an: 1, b: -1, bn: 0 };
T.st.tickets[2].rec = rx;
buildTo(1, T.st.tickets[1].rec);
buildTo(2, rx);
ok(T.st.made === 2, 'the two finished pizzas ship');
ok(T.st.tickets.length === 1 && T.st.tickets[0].filled === 0, 'the untouched identical order stays open');
// a loaded pizza takes a plain order the plain lead needed: tickets are reassigned
const hr = T.ingest({ type: T.EVENT_TYPE, sender: '@a:x', event_id: '$90', origin_server_ts: now, content: { v: 1, kind: 'new', game: 'feed0000feed0000', lt: 3, mode: 'round', secs: 180 } });
T.ingest({ type: T.EVENT_TYPE, sender: '@a:x', event_id: '$91', origin_server_ts: now, content: { v: 1, kind: 'start', game: 'feed0000feed0000', players: ['@a:x'], lt: [3], mode: 'round', secs: 180, seed: 41 } });
T.openNet(hr);
T.net.t0 -= 4000;
T.stationStep(4000);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
const olive = { s: 0, cheese: 1, a: 3, an: 1, b: -1, bn: 0 };
const plain = { s: 0, cheese: 1, a: -1, an: 0, b: -1, bn: 0 };
T.st.tickets[0].rec = olive;
T.st.tickets[1].rec = plain;
T.st.tickets[2].rec = { s: 0, cheese: 1, a: 1, an: 1, b: -1, bn: 0 };
buildTo(1, olive); // the olive pizza grabs the plain order first (its own slot)
buildTo(2, plain); // the plain lead matches nothing open until the olive one moves over
ok(T.st.made === 2, 'the plain lead and the olive pizza both ship');
ok(T.st.tickets.length === 1 && T.st.tickets[0].rec.a === 1, 'only the mushroom order is left');
// two plain pizzas, one plain order: the one behind finishes first, the lead still gets it
const hs = T.ingest({ type: T.EVENT_TYPE, sender: '@a:x', event_id: '$92', origin_server_ts: now, content: { v: 1, kind: 'new', game: 'feed1111feed1111', lt: 3, mode: 'round', secs: 180 } });
T.ingest({ type: T.EVENT_TYPE, sender: '@a:x', event_id: '$93', origin_server_ts: now, content: { v: 1, kind: 'start', game: 'feed1111feed1111', players: ['@a:x'], lt: [3], mode: 'round', secs: 180, seed: 43 } });
T.openNet(hs);
T.net.t0 -= 4000;
T.stationStep(4000);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
const hot = { s: 1, cheese: 0, a: -1, an: 0, b: -1, bn: 0 };
T.st.tickets[0].rec = { s: 0, cheese: 1, a: -1, an: 0, b: -1, bn: 0 };
T.st.tickets[1].rec = { s: 1, cheese: 0, a: 2, an: 1, b: -1, bn: 0 };
T.st.tickets[2].rec = hot;
buildTo(1, hot);
ok(T.isDone(T.st.pizzas[1]) && T.st.made === 0, 'the pizza behind takes the one plain order');
buildTo(2, hot);
ok(T.st.made === 1, 'the lead takes the order over and ships');
ok(!T.isDone(T.st.pizzas[T.st.pizzas.length - 1]) && T.st.tickets.length === 2, 'the other plain pizza waits for an order');
// survival: the belt carries pizzas to the box
const sg1 = T.ingest({ type: T.EVENT_TYPE, sender: "@a:x", event_id: "$20", origin_server_ts: now, content: { v: 1, kind: "new", game: "4444555566667777", lt: 3, mode: "survival", secs: 0 } });
T.ingest({ type: T.EVENT_TYPE, sender: "@a:x", event_id: "$21", origin_server_ts: now, content: { v: 1, kind: "start", game: "4444555566667777", players: ["@a:x"], lt: [3], mode: "survival", secs: 0, seed: 3 } });
T.openNet(sg1);
T.net.t0 -= 4000;
T.stationStep(4000);
ok(T.st.tickets.length === 1 && T.st.pizzas.length === 1, "survival spawns its first order and pizza");
const p0 = T.st.pizzas[0];
ok(p0.x < 0, "a new pizza starts off the left edge");
p0.x = T.SHIP_X;
T.advanceBelt(1);
ok(T.st.misses === 0 && T.st.pizzas.length === 1, "an unfinished pizza still on screen is not lost yet");
p0.x = 5000;
T.advanceBelt(1);
ok(T.st.misses === 1 && T.st.pizzas.length === 0, "an unfinished pizza is lost once it leaves the screen");
const sg2 = T.ingest({ type: T.EVENT_TYPE, sender: "@a:x", event_id: "$30", origin_server_ts: now, content: { v: 1, kind: "new", game: "7777888899990000", lt: 3, mode: "survival", secs: 0 } });
T.ingest({ type: T.EVENT_TYPE, sender: "@a:x", event_id: "$31", origin_server_ts: now, content: { v: 1, kind: "start", game: "7777888899990000", players: ["@a:x"], lt: [3], mode: "survival", secs: 0, seed: 5 } });
T.openNet(sg2);
T.net.t0 -= 4000;
T.stationStep(4000);
T.st.nextSpawn = 0;
T.stationStep(T.st.lastEl + 10);
ok(T.st.tickets.length === 2, "survival keeps spawning");
const rs = T.st.tickets[1].rec;
T.paintSauce(1, rs.s, 900);
if (rs.cheese) T.applyIngredient("cheese", 0, 1);
if (rs.a >= 0) for (let i = 0; i < rs.an; i++) T.applyIngredient("tray", rs.a, 1);
if (rs.b >= 0) for (let i = 0; i < rs.bn; i++) T.applyIngredient("tray", rs.b, 1);
ok(T.st.made === 1 && T.st.tickets.length === 1, "a finished pizza speeds off wherever it rides");
ok(T.crossMs(1) > T.crossMs(4) && T.crossMs(8) >= 3500, "the survival belt speeds up per level");

// ---- Recipes are deterministic per seed ----
function stream(seed) {
    const rng = T.mulberry32(seed);
    const out = [];
    for (let i = 0; i < 12; i++) out.push(JSON.stringify(T.makeRecipe(rng, 5)));
    return out.join("|");
}
ok(stream(42) === stream(42) && stream(42) !== stream(43), "the order stream is seeded and reproducible");

// ---- Pacing ramps with level ----
ok(T.levelOf({ made: 0 }, 0) === 1 && T.levelOf({ made: 20 }, 120000) === 7, "level rises with pizzas and time");

process.exit(failures ? 1 : 0);