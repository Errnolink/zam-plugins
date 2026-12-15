import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { DRAGON_CLIPS, BITE_FROM_REAR, BREATHE_FROM_INHALE } from "./dragon-clips.js";
import { dragonPlayer } from "./dragon-player.js";

function setup() {
    const root = new THREE.Object3D();
    const clips = DRAGON_CLIPS.map(({ name, duration, loop }, i) => {
        const clip = new THREE.AnimationClip(name, duration, [new THREE.NumberKeyframeTrack(".position[x]", [0, duration], [i + 1, i + 1])]);
        clip.userData = { loop };
        return clip;
    });
    return { root, ...dragonPlayer(new THREE.AnimationMixer(root), clips) };
}

describe("dragon playback", () => {
    it("keeps the displayed pose when a reaction interrupts a fade", () => {
        const { root, states, update } = setup();
        update(0);
        states.send("roar");
        update(0.05);
        const before = root.position.x;
        expect(before).toBeGreaterThan(1);
        states.send("hurt");
        update(0);
        expect(root.position.x).toBeCloseTo(before);
        update(0.71);
        update(0.21);
        expect(states.current).toBe("idle");
        expect(root.position.x).toBeCloseTo(1);
    });

    it.each([["rear", "bite", BITE_FROM_REAR], ["rear", "biteBlocked", BITE_FROM_REAR], ["inhale", "breathe", BREATHE_FROM_INHALE]])("skips the wind-up for %s to %s", (hold, strike, skip) => {
        const { states, actions, update } = setup();
        states.send(hold);
        update(0.06);
        states.send(strike);
        update(0.1);
        expect(actions[strike].time).toBeCloseTo(skip + 0.1);
        expect(actions[strike].getEffectiveWeight()).toBeCloseTo(1);
        update(actions[strike].getClip().duration - skip - 0.09);
        expect(states.current).toBe("idle");
    });

    it("does not let the end of a short takeoff override the landing", () => {
        const { states, actions, update } = setup();
        states.send("takeoff");
        update(actions.takeoff.getClip().duration - 0.05);
        states.send("land");
        update(0.1);
        expect(states.current).toBe("land");
        update(actions.land.getClip().duration - 0.09);
        expect(states.current).toBe("idle");
    });

    it("snaps a reopened game straight to the final pose and clears it on a new game", () => {
        const { states, root, actions, update, snap } = setup();
        states.send("takeoff");
        update(0.1);
        snap("fall");
        expect(actions.fall.time).toBeCloseTo(actions.fall.getClip().duration);
        expect(states.current).toBe("fall");
        snap("idle");
        expect(root.position.x).toBeCloseTo(1);
        expect(states.current).toBe("idle");
        expect(actions.fall.isScheduled()).toBe(false);
    });

    it("holds the final frame until reset", () => {
        const { states, root, update } = setup();
        states.send("fall");
        update(4);
        const fallen = root.position.x;
        update(1);
        expect(states.current).toBe("fall");
        expect(root.position.x).toBe(fallen);
        states.send("reset");
        update(0.25);
        expect(root.position.x).toBeCloseTo(1);
    });
});
