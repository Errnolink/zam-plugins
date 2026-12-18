import { ZamWidget } from "./widget-api.js";

/* ============================================================================
 * ZAM GAMES - identical in every game widget. Edit src/widget-shared/zam-games.js
 * and run pnpm sync:widgets; never edit a copy.
 * Game events v2 (widgets/GAMES.md): a game is named by its genesis event id,
 * every event links to the game's heads (prev_events, a DAG), and one game can
 * be read on its own. Also the room loading phases, the loading bar, the
 * live-games list and the leaderboard. Needs the ZAM WIDGET API CLIENT block
 * (the global ZamWidget) and document.
 * ========================================================================== */
const ZamGames = (() => {
    const REL = "moe.crafty.game";
    const MARK = "moe.crafty.game";
    const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
    const MAX_GAP_FETCHES = 200;
    const MAX_RELATION_PAGES = 50;
    const GAME_CONCURRENCY = 4;

    const CSS = [
        ".zg-loading{position:absolute;top:0;left:0;right:0;z-index:5;pointer-events:none;opacity:0;transition:opacity .2s ease;font:600 11px/16px system-ui,sans-serif;color:inherit}",
        ".zg-loading.zg-on{opacity:1}",
        ".zg-track{position:absolute;top:0;left:0;right:0;height:2px;overflow:hidden;background:var(--zg-track,rgba(127,127,127,.25))}",
        ".zg-stripe{position:absolute;top:0;bottom:0;left:-40%;width:40%;background:var(--zg-accent,currentColor);opacity:.8;animation:zg-slide 1.1s linear infinite}",
        ".zg-label{position:absolute;top:5px;left:8px;opacity:.8;white-space:nowrap}",
        "@keyframes zg-slide{from{left:-40%}to{left:100%}}",
        "@media (prefers-reduced-motion:reduce){.zg-loading{transition:none}.zg-track{display:none}.zg-stripe{animation:none}}",
        ".zg-board{list-style:none;margin:0;padding:0}",
        ".zg-row{display:flex;align-items:center;gap:8px;padding:4px 0;font-size:13px}",
        ".zg-rank{width:1.6em;flex:none;text-align:right;opacity:.6;font-variant-numeric:tabular-nums}",
        ".zg-avatar{flex:none;width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center}",
        ".zg-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
        ".zg-record{flex:none;font-variant-numeric:tabular-nums;opacity:.8}",
        ".zg-empty{font-size:13px;opacity:.7;padding:4px 0}",
    ].join("\n");

    let eventType = "";
    let bundle = "";
    // gid -> { events: Map(event_id -> event), heads: Set(event_id), named: Set(event_id) }
    // named is every id some known event lists in prev_events.
    const games = new Map();
    const readCache = new Map();
    let readSupported = true;
    let cssDone = false;
    const bars = new WeakMap();

    function configure(opts) {
        const o = opts || {};
        if (typeof o.eventType === "string") eventType = o.eventType;
        if (typeof o.bundle === "string") bundle = o.bundle;
    }

    function isV2Id(gid) {
        return typeof gid === "string" && gid.charAt(0) === "$";
    }

    function tsOf(ev) {
        return ev && typeof ev.origin_server_ts === "number"
            ? ev.origin_server_ts
            : 0;
    }

    function uniq(list) {
        const out = [];
        (Array.isArray(list) ? list : []).forEach((x) => {
            if (typeof x === "string" && out.indexOf(x) < 0) out.push(x);
        });
        return out;
    }

    function prevOf(ev) {
        const c = (ev && ev.content) || {};
        return Array.isArray(c.prev_events)
            ? c.prev_events.filter((p) => typeof p === "string")
            : [];
    }

    function gameIdOf(ev) {
        if (!ev || typeof ev !== "object") return null;
        const c = ev.content || {};
        const rel = c["m.relates_to"];
        if (rel && rel.rel_type === REL && typeof rel.event_id === "string")
            return rel.event_id;
        const mark = c[MARK];
        if (
            mark &&
            mark.v === 2 &&
            typeof c.game !== "string" &&
            typeof ev.event_id === "string"
        ) {
            return ev.event_id;
        }
        if (typeof c.game === "string") return c.game;
        return null;
    }

    function isGenesis(ev) {
        if (!ev || typeof ev.event_id !== "string" || !ev.content) return false;
        const c = ev.content;
        const mark = c[MARK];
        return (
            !!mark &&
            mark.v === 2 &&
            typeof c.game !== "string" &&
            gameIdOf(ev) === ev.event_id
        );
    }

    function genesis(content) {
        content[MARK] = { v: 2, bundle: bundle };
        delete content.game;
        return content;
    }

    function note(ev) {
        if (!ev || typeof ev.event_id !== "string") return;
        const gid = gameIdOf(ev);
        if (!gid) return;
        let g = games.get(gid);
        if (!g) {
            g = { events: new Map(), heads: new Set(), named: new Set() };
            games.set(gid, g);
        }
        if (g.events.has(ev.event_id)) return;
        g.events.set(ev.event_id, ev);
        prevOf(ev).forEach((p) => {
            g.named.add(p);
            g.heads.delete(p);
        });
        if (g.named.has(ev.event_id)) return;
        if (!isV2Id(gid)) {
            // Version 1 games have no prev_events: the newest event is the only head.
            let cur = null;
            g.heads.forEach((id) => {
                cur = g.events.get(id) || cur;
            });
            if (!cur || tsOf(ev) >= tsOf(cur)) {
                g.heads.clear();
                g.heads.add(ev.event_id);
            }
            return;
        }
        g.heads.add(ev.event_id);
    }

    function link(gid, content, end) {
        const c = content || {};
        c.game = gid;
        if (!isV2Id(gid)) return c;
        const g = games.get(gid);
        const heads = g ? Array.from(g.heads).sort() : [];
        c.prev_events = heads.length ? heads : [gid];
        c["m.relates_to"] = { rel_type: REL, event_id: gid };
        const mark = { v: 2, bundle: bundle };
        if (end) {
            mark.over = true;
            const result = { winners: uniq(end.winners) };
            if (end.scores && typeof end.scores === "object") {
                const scores = {};
                Object.keys(end.scores).forEach((k) => {
                    const v = end.scores[k];
                    if (
                        typeof v === "number" &&
                        isFinite(v) &&
                        Math.floor(v) === v
                    )
                        scores[k] = v;
                });
                result.scores = scores;
            }
            mark.result = result;
        }
        c[MARK] = mark;
        return c;
    }

    // Kahn's algorithm over prev_events with a min-heap ordered by
    // origin_server_ts, then event_id, then input position.
    function cmpNode(a, b) {
        if (a.ts !== b.ts) return a.ts - b.ts;
        const x = a.id || "";
        const y = b.id || "";
        if (x < y) return -1;
        if (x > y) return 1;
        return a.i - b.i;
    }

    function heapPush(h, n) {
        h.push(n);
        let i = h.length - 1;
        while (i > 0) {
            const p = (i - 1) >> 1;
            if (cmpNode(h[i], h[p]) >= 0) break;
            const t = h[i];
            h[i] = h[p];
            h[p] = t;
            i = p;
        }
    }

    function heapPop(h) {
        const top = h[0];
        const last = h.pop();
        if (h.length) {
            h[0] = last;
            let i = 0;
            for (;;) {
                const l = 2 * i + 1;
                const r = l + 1;
                let m = i;
                if (l < h.length && cmpNode(h[l], h[m]) < 0) m = l;
                if (r < h.length && cmpNode(h[r], h[m]) < 0) m = r;
                if (m === i) break;
                const t = h[i];
                h[i] = h[m];
                h[m] = t;
                i = m;
            }
        }
        return top;
    }

    function order(events) {
        const nodes = [];
        const idx = new Map();
        (Array.isArray(events) ? events : []).forEach((ev) => {
            if (!ev) return;
            const id = typeof ev.event_id === "string" ? ev.event_id : null;
            if (id !== null && idx.has(id)) return;
            const node = {
                ev: ev,
                id: id,
                ts: tsOf(ev),
                i: nodes.length,
                indeg: 0,
                kids: [],
                done: false,
            };
            if (id !== null) idx.set(id, node);
            nodes.push(node);
        });
        nodes.forEach((n) => {
            const seen = new Set();
            prevOf(n.ev).forEach((p) => {
                if (p === n.id || seen.has(p)) return;
                seen.add(p);
                const parent = idx.get(p);
                if (!parent) return; // unknown prev: treated as a root
                n.indeg += 1;
                parent.kids.push(n);
            });
        });
        const heap = [];
        nodes.forEach((n) => {
            if (n.indeg === 0) heapPush(heap, n);
        });
        const out = [];
        while (heap.length) {
            const n = heapPop(heap);
            n.done = true;
            out.push(n.ev);
            n.kids.forEach((k) => {
                k.indeg -= 1;
                if (k.indeg === 0) heapPush(heap, k);
            });
        }
        if (out.length < nodes.length) {
            // Cycles: whatever is left goes in plain timestamp order.
            nodes
                .filter((n) => !n.done)
                .sort(cmpNode)
                .forEach((n) => out.push(n.ev));
        }
        return out;
    }

    function over(gid) {
        const g = games.get(gid);
        if (!g) return null;
        let best = null;
        let bestTs = -Infinity;
        g.events.forEach((ev) => {
            const m = (ev.content || {})[MARK];
            if (!m || m.over !== true) return;
            const t = tsOf(ev);
            if (best === null || t >= bestTs) {
                best = m;
                bestTs = t;
            }
        });
        return best;
    }

    function isUnsupported(err) {
        const msg = String((err && err.message) || err || "");
        return /unknown|unsupported|not supported|unrecogni[sz]ed|no such action/i.test(
            msg,
        );
    }

    function readEvent(id) {
        if (!readSupported || typeof id !== "string" || !id)
            return Promise.resolve(null);
        if (typeof ZamWidget.readEvent !== "function") {
            readSupported = false;
            return Promise.resolve(null);
        }
        const cached = readCache.get(id);
        if (cached) return cached;
        const p = Promise.resolve()
            .then(() => ZamWidget.readEvent(id))
            .then(
                (ev) => {
                    if (!ev) readCache.delete(id);
                    return ev || null;
                },
                (err) => {
                    readCache.delete(id);
                    if (isUnsupported(err)) readSupported = false;
                    return null;
                },
            );
        readCache.set(id, p);
        return p;
    }

    function eventsOf(gid) {
        const g = games.get(gid);
        if (!g) return [];
        const list = order(Array.from(g.events.values()));
        const i = list.findIndex((ev) => ev.event_id === gid);
        if (i > 0) {
            const gen = list[i];
            list.splice(i, 1);
            list.unshift(gen);
        }
        return list;
    }

    function countOf(gid) {
        const g = games.get(gid);
        return g ? g.events.size : 0;
    }

    function missingPrevs(gid) {
        const g = games.get(gid);
        if (!g) return [];
        const out = new Set();
        g.events.forEach((ev) => {
            prevOf(ev).forEach((p) => {
                if (!g.events.has(p)) out.add(p);
            });
        });
        return Array.from(out);
    }

    async function fetchRelations(gid, onProgress) {
        let from = null;
        for (let page = 0; page < MAX_RELATION_PAGES; page += 1) {
            const res = await ZamWidget.readRelations(gid, REL, from, 100);
            const chunk = res && Array.isArray(res.chunk) ? res.chunk : [];
            chunk.forEach((ev) => note(ev));
            if (onProgress) onProgress(countOf(gid));
            const next = res && res.next ? res.next : null;
            if (!next || next === from) return;
            from = next;
        }
    }

    async function fillGaps(gid, onProgress) {
        const tried = new Set();
        let budget = MAX_GAP_FETCHES;
        for (;;) {
            const missing = missingPrevs(gid).filter((id) => !tried.has(id));
            if (!missing.length || budget <= 0) return;
            let progressed = false;
            for (const id of missing) {
                if (budget <= 0) break;
                budget -= 1;
                tried.add(id);
                const ev = await readEvent(id);
                if (ev) {
                    note(ev);
                    progressed = true;
                    if (onProgress) onProgress(countOf(gid));
                }
            }
            if (!progressed) return;
        }
    }

    function readGame(gid, opts) {
        const o = opts || {};
        const onProgress =
            typeof o.onProgress === "function" ? o.onProgress : null;
        if (!isV2Id(gid)) return Promise.resolve(eventsOf(gid));
        return (async () => {
            try {
                await fetchRelations(gid, onProgress);
            } catch (_) {
                // Keep whatever is known; the genesis and gap reads may still work.
            }
            const g = games.get(gid);
            if (!g || !g.events.has(gid)) {
                const gen = await readEvent(gid);
                if (gen) note(gen);
            }
            await fillGaps(gid, onProgress);
            return eventsOf(gid);
        })();
    }

    function sortByTs(list) {
        return (Array.isArray(list) ? list : [])
            .filter((ev) => !!ev)
            .sort((a, b) => tsOf(a) - tsOf(b));
    }

    async function loadRoom(opts) {
        const o = opts || {};
        const quickLimit = o.quickLimit || 100;
        const fullLimit = o.fullLimit || 600;
        const onEvents = typeof o.onEvents === "function" ? o.onEvents : null;
        const onPhase = typeof o.onPhase === "function" ? o.onPhase : null;
        const phase = (name, err) => {
            if (onPhase) onPhase(name, err);
        };

        phase("quick");
        let quick = [];
        try {
            quick = sortByTs(await ZamWidget.readEvents(eventType, quickLimit));
            quick.forEach((ev) => note(ev));
            // A v2 game whose genesis is not in the quick read arrives whole in
            // the games phase, in DAG order. Its later events are held back
            // here: a widget that saw them before their game would drop them.
            // A v1 game cut off by the quick window arrives in the history phase.
            const quickIds = new Set(quick.map((ev) => ev.event_id));
            const v1Started = new Set();
            quick.forEach((ev) => {
                const gid = gameIdOf(ev);
                if (
                    gid &&
                    !isV2Id(gid) &&
                    ev.content &&
                    ev.content.kind === "new"
                )
                    v1Started.add(gid);
            });
            const whole = quick.filter((ev) => {
                const gid = gameIdOf(ev);
                if (!gid) return true;
                return isV2Id(gid) ? quickIds.has(gid) : v1Started.has(gid);
            });
            if (onEvents) onEvents(whole, "quick");
        } catch (err) {
            quick = [];
            phase("error:quick", err);
        }

        phase("games");
        try {
            const quickIds = new Set(quick.map((ev) => ev.event_id));
            const seen = new Set();
            const gids = [];
            quick.forEach((ev) => {
                const gid = gameIdOf(ev);
                if (!gid || !isV2Id(gid) || seen.has(gid) || quickIds.has(gid))
                    return;
                seen.add(gid);
                gids.push(gid);
            });
            let next = 0;
            const worker = async () => {
                while (next < gids.length) {
                    const gid = gids[next];
                    next += 1;
                    try {
                        const evs = await readGame(gid);
                        if (onEvents) onEvents(evs, "games");
                    } catch (err) {
                        phase("error:games", err);
                    }
                }
            };
            const workers = [];
            for (
                let i = 0;
                i < Math.min(GAME_CONCURRENCY, gids.length);
                i += 1
            ) {
                workers.push(worker());
            }
            await Promise.all(workers);
        } catch (err) {
            phase("error:games", err);
        }

        phase("history");
        try {
            const hist = sortByTs(
                await ZamWidget.readEvents(eventType, fullLimit),
            );
            hist.forEach((ev) => note(ev));
            if (onEvents) onEvents(hist, "history");
        } catch (err) {
            phase("error:history", err);
        }
        phase("done");
    }

    function injectCss() {
        if (cssDone || typeof document === "undefined") return;
        cssDone = true;
        const style = document.createElement("style");
        style.setAttribute("data-zg", "");
        style.textContent = CSS;
        (document.head || document.documentElement).appendChild(style);
    }

    function loadingBar(parent) {
        if (bars.has(parent)) return bars.get(parent);
        injectCss();
        const el = document.createElement("div");
        el.className = "zg-loading";
        el.setAttribute("role", "status");
        el.setAttribute("aria-live", "polite");
        const track = document.createElement("div");
        track.className = "zg-track";
        const stripe = document.createElement("div");
        stripe.className = "zg-stripe";
        track.appendChild(stripe);
        const label = document.createElement("div");
        label.className = "zg-label";
        el.appendChild(track);
        el.appendChild(label);
        if (getComputedStyle(parent).position === "static")
            parent.style.position = "relative";
        parent.insertBefore(el, parent.firstChild);
        const api = {
            el: el,
            set(text) {
                if (text === null || text === undefined) {
                    el.classList.remove("zg-on");
                    return;
                }
                label.textContent = String(text);
                el.classList.add("zg-on");
            },
        };
        bars.set(parent, api);
        return api;
    }

    function liveGames(list, now) {
        const cutoff = (typeof now === "number" ? now : Date.now()) - WEEK_MS;
        return (Array.isArray(list) ? list : [])
            .filter(
                (g) =>
                    g && !g.over && typeof g.ts === "number" && g.ts >= cutoff,
            )
            .sort((a, b) => b.ts - a.ts);
    }

    function leaderboard(results) {
        const rows = new Map();
        const rowOf = (id) => {
            let r = rows.get(id);
            if (!r) {
                r = { userId: id, wins: 0, losses: 0, draws: 0, played: 0 };
                rows.set(id, r);
            }
            return r;
        };
        (Array.isArray(results) ? results : []).forEach((game) => {
            if (!game) return;
            const winners = uniq(game.winners);
            const all = uniq(uniq(game.players).concat(winners));
            all.forEach((id) => {
                const r = rowOf(id);
                r.played += 1;
                if (!winners.length) r.draws += 1;
                else if (winners.indexOf(id) >= 0) r.wins += 1;
                else r.losses += 1;
            });
        });
        const rate = (r) => (r.played ? r.wins / r.played : 0);
        return Array.from(rows.values()).sort((a, b) => {
            if (b.wins !== a.wins) return b.wins - a.wins;
            const ra = rate(a);
            const rb = rate(b);
            if (ra !== rb) return rb - ra;
            if (b.played !== a.played) return b.played - a.played;
            if (a.userId < b.userId) return -1;
            if (a.userId > b.userId) return 1;
            return 0;
        });
    }

    function span(cls, text) {
        const s = document.createElement("span");
        s.className = cls;
        s.textContent = text === null || text === undefined ? "" : String(text);
        return s;
    }

    function renderLeaderboard(container, rows, nameOf, avatarEl) {
        injectCss();
        container.textContent = "";
        const list = Array.isArray(rows) ? rows : [];
        if (!list.length) {
            const empty = document.createElement("div");
            empty.className = "zg-empty";
            empty.textContent = "No finished games yet.";
            container.appendChild(empty);
            return;
        }
        const ol = document.createElement("ol");
        ol.className = "zg-board";
        list.forEach((row, i) => {
            const li = document.createElement("li");
            li.className = "zg-row";
            li.appendChild(span("zg-rank", String(i + 1) + "."));
            if (typeof avatarEl === "function") {
                const av = avatarEl(row.userId);
                if (av) {
                    const wrap = span("zg-avatar", "");
                    wrap.appendChild(av);
                    li.appendChild(wrap);
                }
            }
            const name = typeof nameOf === "function" ? nameOf(row.userId) : "";
            li.appendChild(span("zg-name", name || row.userId));
            li.appendChild(
                span(
                    "zg-record",
                    row.wins + "-" + row.losses + "-" + row.draws,
                ),
            );
            ol.appendChild(li);
        });
        container.appendChild(ol);
    }

    return {
        REL: REL,
        MARK: MARK,
        configure: configure,
        gameIdOf: gameIdOf,
        isGenesis: isGenesis,
        genesis: genesis,
        note: note,
        link: link,
        isV2Id: isV2Id,
        order: order,
        over: over,
        readEvent: readEvent,
        readGame: readGame,
        loadRoom: loadRoom,
        loadingBar: loadingBar,
        liveGames: liveGames,
        leaderboard: leaderboard,
        renderLeaderboard: renderLeaderboard,
    };
})();
/* ============================ END ZAM GAMES ================================ */

export { ZamGames };
