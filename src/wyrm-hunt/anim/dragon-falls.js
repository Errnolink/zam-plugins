import * as THREE from "three";
import { ease } from "./bake.js";
import { FALL_IMPACT } from "./dragon-clips.js";
import { X, Y, Z } from "./rig.js";

const finishes = [
    [0.18, -0.16, 0.1],
    [-0.16, 0.23, -0.12],
    [-0.25, -0.1, 0.15],
    [0.12, 0.28, -0.18],
];

export function dragonFalls(fall) {
    const rotation = new THREE.Quaternion();
    const turn = new THREE.Quaternion();
    return finishes.map(([head, wing, jaw], index) => {
        const offsets = {
            "SkullControl.quaternion": [Z, head, 0.55],
            "ArmR.quaternion": [X, wing, 0.34],
            "Jaw001.quaternion": [X, jaw, 0.18],
            "Spine009.quaternion": [Y, head * 0.35, 0.45],
        };
        const tracks = fall.tracks.map((track) => {
            const offset = offsets[track.name];
            if (!offset) return track;
            const [axis, angle, lead] = offset;
            const changed = track.clone();
            changed.times.forEach((time, i) => {
                const t = time - FALL_IMPACT;
                const settle = t > 0 ? Math.sin(13 * t) * Math.exp(-5 * t) : 0;
                const amount = ease((t + lead) / (lead + 0.12)) + 0.4 * settle;
                turn.setFromAxisAngle(axis, angle * amount);
                rotation.fromArray(track.values, 4 * i).multiply(turn).toArray(changed.values, 4 * i);
            });
            return changed;
        });
        const clip = new THREE.AnimationClip(`fall${index + 2}`, fall.duration, tracks);
        clip.userData = fall.userData;
        return clip;
    });
}
