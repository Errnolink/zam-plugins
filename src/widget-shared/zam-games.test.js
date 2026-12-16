import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// zam-games.js is a classic script: evaluate it with a fake ZamWidget. No DOM
// here (node environment), so the loading bar and leaderboard rendering are
// not covered; the pure parts are.
const SRC = readFileSync(new URL("./zam-games.js", import.meta.url), "utf8");
const REL = "moe.crafty.game";
const MARK = "moe.crafty.game";

function load(zamWidget) {
    return new Function("ZamWidget", "document", SRC + "\nreturn ZamGames;")(
        zamWidget,
        undefined,
    );
}

function fakeWidget(over) {
    return Object.assign(
        {
            readEvents: async () => [],
            readRelations: async () => ({ chunk: [], next: null }),
            readEvent: async () => null,
        },
        over || {},
    );
}

function ev(id, content, ts) {
    return { event_id: id, origin_server_ts: ts || 0, content: content };
}

function v2Genesis(id, ts) {
    return ev(id, { kind: "new", [MARK]: { v: 2, bundle: "b" } }, ts);
}

function v2Move(id, gid, prev, ts, extra) {
    return ev(
        id,
        Object.assign(
            {
                kind: "move",
                game: gid,
                prev_events: prev,
                "m.relates_to": { rel_type: REL, event_id: gid },
                [MARK]: { v: 2, bundle: "b" },
            },
            extra || {},
        ),
        ts,
    );
}

describe("gameIdOf and isGenesis", () => {
    const ZG = load(fakeWidget());

    it("reads v1 games from content.game", () => {
        expect(ZG.gameIdOf(ev("$x", { game: "abc" }, 1))).toBe("abc");
        expect(ZG.isGenesis(ev("$x", { game: "abc" }, 1))).toBe(false);
    });

    it("names a v2 genesis by its own event id", () => {
        const g = v2Genesis("$gen", 1);
        expect(ZG.gameIdOf(g)).toBe("$gen");
        expect(ZG.isGenesis(g)).toBe(true);
    });

    it("names a v2 move by its relation", () => {
        const m = v2Move("$m", "$gen", ["$gen"], 2);
        expect(ZG.gameIdOf(m)).toBe("$gen");
        expect(ZG.isGenesis(m)).toBe(false);
    });

    it("returns null for an event with no game", () => {
        expect(ZG.gameIdOf(ev("$n", { kind: "chat" }, 1))).toBe(null);
        expect(ZG.gameIdOf(null)).toBe(null);
    });

    it("genesis() adds the mark and drops content.game", () => {
        const ZG2 = load(fakeWidget());
        ZG2.configure({ eventType: "moe.crafty.test", bundle: "com.zam.test" });
        const c = ZG2.genesis({ kind: "new", game: "old" });
        expect(c.game).toBeUndefined();
        expect(c[MARK]).toEqual({ v: 2, bundle: "com.zam.test" });
    });
});

describe("link", () => {
    it("points a later event at the game's heads", () => {
        const ZG = load(fakeWidget());
        ZG.note(v2Genesis("$gen", 1));
        const c = ZG.link("$gen", { kind: "move" });
        expect(c.game).toBe("$gen");
        expect(c.prev_events).toEqual(["$gen"]);
        expect(c["m.relates_to"]).toEqual({ rel_type: REL, event_id: "$gen" });
        expect(c[MARK].v).toBe(2);
        expect(c[MARK].over).toBeUndefined();
    });

    it("lists every head sorted, and a single head after they merge", () => {
        const ZG = load(fakeWidget());
        ZG.note(v2Genesis("$gen", 1));
        ZG.note(v2Move("$b", "$gen", ["$gen"], 2));
        ZG.note(v2Move("$a", "$gen", ["$gen"], 2));
        expect(ZG.link("$gen", {}).prev_events).toEqual(["$a", "$b"]);
        ZG.note(v2Move("$c", "$gen", ["$a", "$b"], 3));
        expect(ZG.link("$gen", {}).prev_events).toEqual(["$c"]);
    });

    it("adds over and a filtered result when the game ends", () => {
        const ZG = load(fakeWidget());
        ZG.note(v2Genesis("$gen", 1));
        const c = ZG.link(
            "$gen",
            {},
            { winners: ["@a:x"], scores: { "@a:x": 2, "@b:x": 1.5 } },
        );
        expect(c[MARK].over).toBe(true);
        expect(c[MARK].result.winners).toEqual(["@a:x"]);
        expect(c[MARK].result.scores).toEqual({ "@a:x": 2 });
    });

    it("leaves v1 games with only content.game", () => {
        const ZG = load(fakeWidget());
        const c = ZG.link("abc123", { kind: "move" }, { winners: ["@a:x"] });
        expect(c).toEqual({ kind: "move", game: "abc123" });
    });
});

describe("note and heads", () => {
    it("is idempotent and tracks forks", () => {
        const ZG = load(fakeWidget());
        const gen = v2Genesis("$gen", 1);
        const a = v2Move("$a", "$gen", ["$gen"], 2);
        const b = v2Move("$b", "$gen", ["$gen"], 2);
        ZG.note(gen);
        ZG.note(a);
        ZG.note(a);
        ZG.note(b);
        expect(ZG.link("$gen", {}).prev_events).toEqual(["$a", "$b"]);
    });

    it("ignores events without an event_id", () => {
        const ZG = load(fakeWidget());
        ZG.note({ content: { game: "abc" } });
        expect(ZG.link("$gen", {}).prev_events).toEqual(["$gen"]);
    });

    it("reports the over mark of a known game", () => {
        const ZG = load(fakeWidget());
        ZG.note(v2Genesis("$gen", 1));
        expect(ZG.over("$gen")).toBe(null);
        ZG.note(
            v2Move("$end", "$gen", ["$gen"], 5, {
                [MARK]: {
                    v: 2,
                    bundle: "b",
                    over: true,
                    result: { winners: [] },
                },
            }),
        );
        expect(ZG.over("$gen")).toEqual({
            v: 2,
            bundle: "b",
            over: true,
            result: { winners: [] },
        });
        expect(ZG.over("$other")).toBe(null);
    });
});

describe("order", () => {
    const ZG = load(fakeWidget());

    it("puts every event after its listed prevs", () => {
        const a = v2Genesis("$a", 1);
        const b = v2Move("$b", "$a", ["$a"], 2);
        const c = v2Move("$c", "$a", ["$b"], 3);
        expect(ZG.order([c, a, b]).map((e) => e.event_id)).toEqual([
            "$a",
            "$b",
            "$c",
        ]);
    });

    it("breaks ties by timestamp then event id", () => {
        const x = ev("$2", {}, 5);
        const y = ev("$1", {}, 5);
        const z = ev("$9", {}, 4);
        expect(ZG.order([x, y, z]).map((e) => e.event_id)).toEqual([
            "$9",
            "$1",
            "$2",
        ]);
    });

    it("treats an unknown prev as a root", () => {
        const a = ev("$a", { prev_events: ["$missing"] }, 9);
        const b = ev("$b", { prev_events: ["$a"] }, 1);
        expect(ZG.order([b, a]).map((e) => e.event_id)).toEqual(["$a", "$b"]);
    });

    it("never loops on a cycle and keeps every event", () => {
        const x = ev("$x", { prev_events: ["$y"] }, 2);
        const y = ev("$y", { prev_events: ["$x"] }, 3);
        const z = ev("$z", {}, 9);
        const out = ZG.order([x, y, z]).map((e) => e.event_id);
        expect(out.length).toBe(3);
        expect(out[0]).toBe("$z");
        expect(out.slice(1)).toEqual(["$x", "$y"]);
    });
});

describe("readEvent", () => {
    it("caches results", async () => {
        let calls = 0;
        const ZG = load(
            fakeWidget({
                readEvent: async (id) => {
                    calls += 1;
                    return ev(id, {}, 1);
                },
            }),
        );
        await ZG.readEvent("$x");
        const again = await ZG.readEvent("$x");
        expect(again.event_id).toBe("$x");
        expect(calls).toBe(1);
    });

    it("returns null on other errors and keeps trying", async () => {
        let calls = 0;
        const ZG = load(
            fakeWidget({
                readEvent: async () => {
                    calls += 1;
                    throw new Error("Zam did not answer timeout");
                },
            }),
        );
        expect(await ZG.readEvent("$x")).toBe(null);
        expect(await ZG.readEvent("$x")).toBe(null);
        expect(calls).toBe(2);
    });

    it("stops asking after an unknown-action error", async () => {
        let calls = 0;
        const ZG = load(
            fakeWidget({
                readEvent: async () => {
                    calls += 1;
                    throw new Error("Unknown action moe.crafty.read_event");
                },
            }),
        );
        expect(await ZG.readEvent("$a")).toBe(null);
        expect(await ZG.readEvent("$b")).toBe(null);
        expect(calls).toBe(1);
    });
});

describe("readGame", () => {
    const GID = "$gen";

    it("follows relation pages in order, genesis first", async () => {
        const pages = [];
        const ZG = load(
            fakeWidget({
                readRelations: async (eventId, relType, from, limit) => {
                    pages.push([eventId, relType, from, limit]);
                    if (!from)
                        return {
                            chunk: [v2Move("$a", GID, [GID], 2)],
                            next: "p2",
                        };
                    return {
                        chunk: [v2Move("$b", GID, ["$a"], 3)],
                        next: null,
                    };
                },
                readEvent: async (id) =>
                    id === GID ? v2Genesis(GID, 1) : null,
            }),
        );
        const out = await ZG.readGame(GID);
        expect(out.map((e) => e.event_id)).toEqual([GID, "$a", "$b"]);
        expect(pages[0]).toEqual([GID, REL, null, 100]);
        expect(pages[1][2]).toBe("p2");
    });

    it("fills gaps through readEvent", async () => {
        const fetched = [];
        const ZG = load(
            fakeWidget({
                readRelations: async () => ({
                    chunk: [v2Move("$b", GID, ["$x"], 3)],
                    next: null,
                }),
                readEvent: async (id) => {
                    fetched.push(id);
                    if (id === GID) return v2Genesis(GID, 1);
                    if (id === "$x") return v2Move("$x", GID, [GID], 2);
                    return null;
                },
            }),
        );
        const out = await ZG.readGame(GID);
        expect(out.map((e) => e.event_id)).toEqual([GID, "$x", "$b"]);
        expect(fetched).toContain("$x");
    });

    it("resolves with the known events when readEvent is unsupported", async () => {
        const fetched = [];
        const ZG = load(
            fakeWidget({
                readRelations: async () => ({
                    chunk: [v2Move("$b", GID, ["$x"], 3)],
                    next: null,
                }),
                readEvent: async (id) => {
                    fetched.push(id);
                    throw new Error("unsupported action");
                },
            }),
        );
        const out = await ZG.readGame(GID);
        expect(out.map((e) => e.event_id)).toEqual(["$b"]);
        expect(fetched.length).toBe(1);
    });

    it("resolves with what is known when the relations read fails", async () => {
        const ZG = load(
            fakeWidget({
                readRelations: async () => {
                    throw new Error("boom");
                },
                readEvent: async (id) =>
                    id === GID ? v2Genesis(GID, 1) : null,
            }),
        );
        const out = await ZG.readGame(GID);
        expect(out.map((e) => e.event_id)).toEqual([GID]);
    });
});

describe("loadRoom", () => {
    const GID = "$gen";

    function roomWidget(opts) {
        const calls = [];
        const widget = fakeWidget({
            readEvents: async (type, limit) => {
                calls.push(["readEvents", type, limit]);
                if (opts.failQuick && limit === 100)
                    throw new Error("quick failed");
                if (limit === 100) return [v2Move("$b", GID, ["$gen"], 3)];
                return [
                    v2Genesis(GID, 1),
                    v2Move("$b", GID, ["$gen"], 3),
                    ev("$old", { game: "v1id" }, 0),
                ];
            },
            readRelations: async () => {
                calls.push(["readRelations"]);
                return {
                    chunk: [v2Move("$gen-move", GID, ["$gen"], 2)],
                    next: null,
                };
            },
            readEvent: async (id) => {
                calls.push(["readEvent", id]);
                return id === GID ? v2Genesis(GID, 1) : null;
            },
        });
        return { widget, calls };
    }

    it("runs quick, games, history, done in order", async () => {
        const { widget, calls } = roomWidget({});
        const ZG = load(widget);
        ZG.configure({ eventType: "moe.crafty.test", bundle: "b" });
        const phases = [];
        const emitted = [];
        await ZG.loadRoom({
            onPhase: (p) => phases.push(p),
            onEvents: (list, phase) =>
                emitted.push([phase, list.map((e) => e.event_id)]),
        });
        expect(phases).toEqual(["quick", "games", "history", "done"]);
        expect(emitted.map((x) => x[0])).toEqual(["quick", "games", "history"]);
        // "$b" belongs to a game whose genesis is not in the quick read, so it
        // arrives with that game in the games phase, not on its own.
        expect(emitted[0][1]).toEqual([]);
        expect(emitted[1][1]).toContain("$b");
        expect(calls[0]).toEqual(["readEvents", "moe.crafty.test", 100]);
        expect(calls.some((c) => c[0] === "readEvents" && c[2] === 600)).toBe(
            true,
        );
    });

    it("holds back v1 events whose game started before the quick read", async () => {
        const widget = {
            readEvents: async (type, limit) =>
                limit === 100
                    ? [
                          ev("$n", { game: "aa11", kind: "new" }, 1),
                          ev("$m", { game: "aa11", kind: "move" }, 2),
                          ev("$x", { game: "bb22", kind: "move" }, 3),
                      ]
                    : [],
            readRelations: async () => ({ chunk: [], next: null }),
            readEvent: async () => null,
        };
        const ZG = load(widget);
        ZG.configure({ eventType: "moe.crafty.test", bundle: "b" });
        const emitted = [];
        await ZG.loadRoom({
            onEvents: (list, phase) =>
                emitted.push([phase, list.map((e) => e.event_id)]),
        });
        expect(emitted[0]).toEqual(["quick", ["$n", "$m"]]);
    });

    it("reads a game's events only when its genesis is missing from the quick read", async () => {
        const { widget, calls } = roomWidget({});
        const ZG = load(widget);
        ZG.configure({ eventType: "moe.crafty.test", bundle: "b" });
        await ZG.loadRoom({});
        expect(calls.some((c) => c[0] === "readRelations")).toBe(true);
    });

    it("isolates a failing phase and still runs the next", async () => {
        const { widget } = roomWidget({ failQuick: true });
        const ZG = load(widget);
        ZG.configure({ eventType: "moe.crafty.test", bundle: "b" });
        const phases = [];
        const errors = [];
        await ZG.loadRoom({
            onPhase: (p, err) => {
                phases.push(p);
                if (err) errors.push([p, err.message]);
            },
        });
        expect(phases).toEqual([
            "quick",
            "error:quick",
            "games",
            "history",
            "done",
        ]);
        expect(errors).toEqual([["error:quick", "quick failed"]]);
    });
});

describe("liveGames", () => {
    const ZG = load(fakeWidget());
    const DAY = 24 * 60 * 60 * 1000;
    const now = 100 * DAY;

    it("keeps unfinished games active in the last 7 days, newest first", () => {
        const list = [
            { gid: "$old", players: [], ts: now - 8 * DAY, over: false },
            { gid: "$a", players: [], ts: now - 1 * DAY, over: false },
            { gid: "$done", players: [], ts: now - 1 * DAY, over: true },
            { gid: "$b", players: [], ts: now - 2 * DAY, over: false },
        ];
        expect(ZG.liveGames(list, now).map((g) => g.gid)).toEqual(["$a", "$b"]);
    });
});

describe("leaderboard", () => {
    const ZG = load(fakeWidget());

    it("counts wins, losses and draws and sorts them", () => {
        const rows = ZG.leaderboard([
            { players: ["a", "b"], winners: ["a"], ts: 1 },
            { players: ["a", "b"], winners: [], ts: 2 },
            { players: ["b", "c"], winners: ["b"], ts: 3 },
        ]);
        expect(rows).toEqual([
            { userId: "a", wins: 1, losses: 0, draws: 1, played: 2 },
            { userId: "b", wins: 1, losses: 1, draws: 1, played: 3 },
            { userId: "c", wins: 0, losses: 1, draws: 0, played: 1 },
        ]);
    });

    it("breaks ties by win rate, then games played, then user id", () => {
        const rows = ZG.leaderboard([
            { players: ["x", "y"], winners: ["x"], ts: 1 },
            { players: ["y", "z"], winners: ["y"], ts: 2 },
            { players: ["z", "w"], winners: ["z"], ts: 3 },
            { players: ["w", "x"], winners: ["w"], ts: 4 },
        ]);
        expect(rows.map((r) => r.userId)).toEqual(["w", "x", "y", "z"]);
    });

    it("returns no rows when there are no finished games", () => {
        expect(ZG.leaderboard([])).toEqual([]);
    });
});
