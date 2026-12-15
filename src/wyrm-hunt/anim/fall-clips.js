import * as THREE from "three";
import { falls } from "wyrm-assets";
import { FPS } from "./bake.js";

export function fallClips(base, takes) {
    return takes.map(({ tracks, positions }, index) => {
        const times = Float32Array.from({ length: positions.length / 3 }, (_, i) => i / FPS);
        const channels = base.tracks.map((track) => {
            const values = tracks[track.name.split(".")[0]];
            if (values && track.name.endsWith(".quaternion")) return new THREE.QuaternionKeyframeTrack(track.name, times, values);
            if (track.name === "Root.position") return new THREE.VectorKeyframeTrack(track.name, times, positions);
            return track;
        });
        const clip = new THREE.AnimationClip(index ? base.name + (index + 1) : base.name, times.at(-1), channels);
        clip.userData = base.userData;
        return clip;
    });
}

export function dragonFalls(base) {
    return fallClips(base, falls.dragons);
}
