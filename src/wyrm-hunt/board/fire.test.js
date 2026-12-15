import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { CARDS, applyAct, initialState, legalActions, sha256 } from "../rules.js";
import { FireBurst, fireReactions } from "./fire.js";

const FIRE = CARDS.findIndex((c) => c.opts.length === 1 && c.opts[0].k === "fire");
const SHIELD = CARDS.findIndex((c) => c.opts.length === 1 && c.opts[0].k === "shield");

/** The dragon at the west edge about to breathe fire east, with `lined` dwarves in the line and `shields` Shield cards in the dwarves' hand. */
function fireAt(lined, shields) {
    let st = applyAct(applyAct(initialState(sha256("fire")), { t: "keep" }), { t: "place", pos: [[2, 0], [0, 2], [-2, 2]] });
    st = JSON.parse(JSON.stringify(st));
    st.dragon.pos = [-2, 0];
    // the dwarves not in the line stand off it, south of the board's centre row
    st.dwarves.forEach((d, i) => (d.pos = i < lined ? [i - 1, 0] : [i - 2, 2]));
    st.hands[0] = [FIRE];
    st.hands[1] = Array.from({ length: shields }, (_, k) => SHIELD + k);
    return applyAct(st, { t: "play", card: FIRE, opt: 0, dir: 0 });
}

describe("fire through a line of dwarves", () => {
    it("ducks every blocking dwarf with someone behind him, and the last blocker turns the fire aside", () => {
        // every combination of one to three dwarves in a row and which of them block
        const cases = {
            "-": ["hit"],
            B: ["deflect"],
            "--": ["hit", "hit"],
            "B-": ["duck", "hit"],
            "-B": ["hit", "deflect"],
            BB: ["duck", "deflect"],
            "---": ["hit", "hit", "hit"],
            "B--": ["duck", "hit", "hit"],
            "-B-": ["hit", "duck", "hit"],
            "--B": ["hit", "hit", "deflect"],
            "BB-": ["duck", "duck", "hit"],
            "B-B": ["duck", "hit", "deflect"],
            "-BB": ["hit", "duck", "deflect"],
            BBB: ["duck", "duck", "deflect"],
        };
        for (const [line, want] of Object.entries(cases)) expect(fireReactions([...line].map((c) => c === "B")), line).toEqual(want);
    });

    it("lets the dwarves block any of the hits, as many as they hold Shields, nearest dwarf first", () => {
        for (let lined = 1; lined <= 3; lined++) {
            for (let shields = 0; shields <= 3; shields++) {
                const st = fireAt(lined, shields);
                if (shields === 0) {
                    // nothing to block with: every dwarf in the line is hit at once
                    expect(st.pending).toBe(null);
                    expect(st.fx.filter((f) => f.t === "hit").map((f) => f.target)).toEqual([0, 1, 2].slice(0, lined));
                    continue;
                }
                expect(st.pending.hits.map((h) => h.target)).toEqual([0, 1, 2].slice(0, lined));
                const answers = legalActions(st).map((a) => a.block.join(""));
                const masks = [];
                for (let mask = 0; mask < 1 << lined; mask++) {
                    const block = [0, 1, 2].filter((i) => mask & (1 << i));
                    if (block.length <= shields) masks.push(block.join(""));
                }
                expect(answers.sort()).toEqual(masks.sort());
                for (const a of legalActions(st)) {
                    const next = applyAct(st, a);
                    const outcome = next.fx.filter((f) => f.t === "hit" || f.t === "block");
                    expect(outcome.map((f) => f.target)).toEqual([0, 1, 2].slice(0, lined));
                    expect(outcome.map((f) => f.t === "block")).toEqual([0, 1, 2].slice(0, lined).map((i) => a.block.includes(i)));
                }
            }
        }
    });
});

describe("flame front", () => {
    const mouth = new THREE.Vector3(0, 0.8, 1.1);
    const far = new THREE.Vector3(0, 0.76, 5.2);
    const shield = new THREE.Vector3(0, 0.68, 1.45);

    it("splits at the shield and dies out before the next hex", () => {
        const fire = new FireBurst(new THREE.Scene(), null);
        fire.seeds[0] = [0, -0.2, 0];
        fire.seeds[1] = [0, 0.2, 0];
        fire.start(mouth, far, shield);
        fire.tick(fire.arrival(shield));
        const contact = fire.pos.slice(0, 6);
        fire.tick(0.07);
        for (const i of [0, 3]) {
            const dx = fire.pos[i] - contact[i];
            const dz = fire.pos[i + 2] - contact[i + 2];
            expect(dx * (i === 0 ? 1 : -1)).toBeGreaterThan(0.3);
            expect(dz).toBeGreaterThan(0);
            expect(THREE.MathUtils.radToDeg(Math.atan2(Math.abs(dx), dz))).toBeGreaterThanOrEqual(45);
            expect(THREE.MathUtils.radToDeg(Math.atan2(Math.abs(dx), dz))).toBeLessThanOrEqual(50);
        }
        fire.tick(0.06);
        expect(fire.size[0]).toBe(0);
        expect(fire.size[1]).toBe(0);
    });

    it("keeps an oblique stream straight from the first frame even as the dragon recovers", () => {
        const fire = new FireBurst(new THREE.Scene(), null);
        const origin = new THREE.Vector3(-1, 0.98, -1);
        const direction = far.clone().sub(origin).normalize();
        fire.seeds[0] = [0, 0, 0];
        fire.start(origin, far, null);
        const first = origin.clone();
        origin.y += 0.9;
        for (const dt of [0.01, 0.04, 0.16, 0.25, 0.3]) {
            fire.tick(dt);
            const delta = new THREE.Vector3().fromArray(fire.pos).sub(first);
            expect(delta.cross(direction).length()).toBeLessThan(1e-6);
        }
    });

    it("reaches the last dwarf after the first two duck and clears on reset", () => {
        const fire = new FireBurst(new THREE.Scene(), null);
        fire.seeds[0] = [0, 0, 0];
        fire.start(mouth, far, null);
        fire.tick(fire.arrival(far));
        expect(fire.pos[2]).toBeCloseTo(far.z);
        expect(fire.pos[1]).toBeGreaterThan(0.6);
        expect(fire.size[0]).toBeGreaterThan(0);
        fire.stop();
        fire.tick(0.1);
        expect(fire.points.visible).toBe(false);
    });
});
