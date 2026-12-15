import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { dwarfPlayer } from "./dwarf-player.js";

function setup() {
    const root = new THREE.Object3D();
    const clips = ["Idle", "Block", "Hit_A", "Death_A", "Throw"].map((name, i) =>
        new THREE.AnimationClip(name, 1, [new THREE.NumberKeyframeTrack(".position[x]", [0, 1], [i, i + 1])]),
    );
    return { root, player: dwarfPlayer(new THREE.AnimationMixer(root), clips, "Idle") };
}

describe("dwarf playback", () => {
    it("keeps a raised guard until release, without accelerating the next reaction", () => {
        const { root, player } = setup();
        player.play("Block", { hold: true, speed: 1.6 });
        player.update(0.75);
        player.update(2);
        expect(root.position.x).toBeCloseTo(2);
        player.play("Hit_A");
        player.update(0.7);
        expect(root.position.x).toBeCloseTo(2.7);
        player.update(0.4);
        player.update(0.2);
        expect(root.position.x).toBeLessThan(1);
    });

    it("does not replay a queued throw or accept a late hit after death", () => {
        const { root, player } = setup();
        player.play("Block", { then: "Throw" });
        player.update(0.93);
        player.play("Death_A");
        player.update(0.12);
        player.play("Hit_A");
        player.update(1);
        expect(root.position.x).toBeCloseTo(4);
        player.reset();
        expect(root.position.x).toBeLessThanOrEqual(1);
    });

    it("restores the same last frame as the animated fall", () => {
        const { root, player } = setup();
        player.play("Death_A", { snap: true });
        expect(root.position.x).toBeCloseTo(4);
        player.update(2);
        expect(root.position.x).toBeCloseTo(4);
    });
});
