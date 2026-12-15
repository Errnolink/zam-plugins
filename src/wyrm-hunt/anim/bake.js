// Bakes a clip definition (see dragon-clips.js) into a three.js AnimationClip: it poses the
// rig frame by frame with the definition's pose function and records every bone.
import * as THREE from "three";
import { DragonRig } from "./rig.js";

export const FPS = 30;

/** Smooth ease in and out between 0 and 1. */
export function ease(t) {
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
}

/**
 * A value that moves through keys `[[time, value], ...]`, easing in and out between each
 * pair. Before the first key it holds the first value, after the last the last. Values may
 * be numbers or arrays of numbers.
 */
export function keys(t, list) {
    if (t <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) {
        const [t1, v1] = list[i];
        if (t > t1) continue;
        const [t0, v0] = list[i - 1];
        const k = ease((t - t0) / (t1 - t0));
        return Array.isArray(v0) ? v0.map((x, j) => x + (v1[j] - x) * k) : v0 + (v1 - v0) * k;
    }
    return list[list.length - 1][1];
}

export function smoothTurns(values, passes) {
    const previous = new THREE.Quaternion();
    const current = new THREE.Quaternion();
    const middle = new THREE.Quaternion();
    for (let pass = 0; pass < passes; pass++) {
        let changed = false;
        previous.fromArray(values);
        for (let i = 4; i < values.length - 4; i += 4) {
            current.fromArray(values, i);
            middle.fromArray(values, i + 4).slerp(previous, 0.5);
            if (Math.abs(current.dot(middle)) < 0.999995) {
                middle.slerp(current, 0.4).toArray(values, i);
                changed = true;
            }
            previous.copy(current);
        }
        if (!changed) break;
    }
}

/**
 * Bakes clip definition `def` ({ name, duration, loop, airborne, speed, pose(t, rig) }) on `dragon`
 * (from buildDragon, standing at the origin). A looping clip runs once unrecorded first, so
 * its springs have settled and the end meets the start. Leaves the dragon in its rest pose.
 */
export function bakeClip(dragon, def) {
    const rig = new DragonRig(dragon);
    const frames = Math.round(def.duration * FPS);
    const times = [];
    const values = rig.bones.map(() => []);
    const rootPos = [];
    const pass = (record) => {
        for (let f = 0; f <= frames; f++) {
            // a loop's last frame is its first one again, so it plays back without a seam
            const time = (def.duration * f) / frames;
            const t = def.loop && f === frames ? 0 : time;
            rig.reset();
            def.pose(t, rig);
            rig.settle();
            if (!record) continue;
            times.push(time);
            rig.bones.forEach((bone, i) => values[i].push(...bone.quaternion.toArray()));
            rootPos.push(...rig.B.Root.position.toArray());
        }
    };
    if (def.loop) pass(false);
    pass(true);
    rig.reset();
    if (!def.loop) {
        rig.bones.forEach((bone, i) => {
            if (/^(Spine00[5-9]|SkullControl)/.test(bone.name)) smoothTurns(values[i], 14);
            else if (def.airborne || def.name === "roar" || def.name === "fall" || /^(Jaw|Tail)/.test(bone.name)) smoothTurns(values[i], 9);
        });
    }
    const tracks = rig.bones.map((bone, i) => new THREE.QuaternionKeyframeTrack(bone.name + ".quaternion", times, values[i]));
    tracks.push(new THREE.VectorKeyframeTrack("Root.position", times, rootPos));
    const clip = new THREE.AnimationClip(def.name, def.duration, tracks);
    clip.userData = { airborne: !!def.airborne, speed: def.speed || 0, loop: !!def.loop };
    return clip;
}
