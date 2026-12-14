// How sharp the board renders. Its cost grows with the number of pixels drawn, and a phone
// screen has two to three device pixels per CSS pixel: the board starts as sharp as the
// screen (up to 2 device pixels per CSS pixel) and steps down while frames come too slowly.

/** Frames per measurement; the median of each batch decides. */
const BATCH = 40;
/** A batch whose median frame is slower than this (about 45 frames a second) lowers the resolution. */
const SLOW_MS = 22;
/** A batch at the screen's own rate (60 frames a second or more) counts towards raising it again. */
const SMOOTH_MS = 17.5;
/** Smooth batches in a row before the resolution rises. */
const SMOOTH_BATCHES = 6;
/** Frames longer than this are pauses (a hidden tab, card pictures baking), not the board's own cost. */
const PAUSE_MS = 120;

export class Resolution {
    constructor(devicePixelRatio) {
        this.max = Math.min(devicePixelRatio || 1, 2);
        this.min = Math.min(1, this.max);
        this.ratio = this.max;
        // a resolution that once ran too slowly is not tried again
        this.ceiling = this.max;
        this.frames = [];
        this.smooth = 0;
    }

    /** Records one frame's length; returns the new pixel ratio when it should change, otherwise null. */
    sample(ms) {
        if (ms > PAUSE_MS) return null;
        this.frames.push(ms);
        if (this.frames.length < BATCH) return null;

        const median = this.frames.sort((a, b) => a - b)[BATCH >> 1];
        this.frames.length = 0;
        if (median > SLOW_MS && this.ratio > this.min) {
            this.ceiling = this.ratio - 0.05;
            this.smooth = 0;
            return this.set(this.ratio * 0.85);
        }
        if (median > SMOOTH_MS) {
            this.smooth = 0;
            return null;
        }
        this.smooth++;
        if (this.smooth < SMOOTH_BATCHES || this.ratio >= this.ceiling) return null;
        this.smooth = 0;
        return this.set(this.ratio * 1.1);
    }

    set(ratio) {
        const next = Math.round(Math.max(this.min, Math.min(this.ceiling, this.max, ratio)) * 20) / 20;
        if (next === this.ratio) return null;
        this.ratio = next;
        return next;
    }
}
