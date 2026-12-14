import { describe, expect, it } from "vitest";
import { Resolution } from "./resolution.js";

/** Feeds `count` frames of `ms` each; returns the last change, or null. */
function run(res, ms, count) {
    let last = null;
    for (let i = 0; i < count; i++) last = res.sample(ms) ?? last;
    return last;
}

describe("Resolution", () => {
    it("starts as sharp as the screen, up to 2 device pixels per CSS pixel", () => {
        expect(new Resolution(2.625).ratio).toBe(2);
        expect(new Resolution(1.25).ratio).toBe(1.25);
    });

    it("steps down while frames are slow, never below 1", () => {
        const res = new Resolution(2.625);
        run(res, 30, 40);
        expect(res.ratio).toBe(1.7);
        run(res, 30, 400);
        expect(res.ratio).toBe(1);
    });

    it("ignores pauses such as a hidden tab", () => {
        const res = new Resolution(2);
        run(res, 500, 200);
        expect(res.ratio).toBe(2);
    });

    it("rises again after a run of smooth frames, but not to a resolution that was too slow", () => {
        const res = new Resolution(2);
        run(res, 30, 40); // 2 was too slow: 1.7
        run(res, 30, 40); // 1.7 too: 1.45
        run(res, 16, 40 * 6);
        expect(res.ratio).toBe(1.6);
        run(res, 16, 40 * 12);
        expect(res.ratio).toBe(1.65);
    });
});
