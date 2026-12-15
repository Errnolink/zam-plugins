import { Vector3 } from "three";
import { smooth, turnAngle } from "../board/geometry.js";
import { falls } from "wyrm-assets";
import { FPS } from "./bake.js";
import { fallClips } from "./fall-clips.js";

export function dwarfClips(clips, index) {
    const death = clips.find((clip) => clip.name === "Death_A");
    return [...clips.filter((clip) => clip !== death), ...fallClips(death, falls.dwarves[index])];
}

export function dwarfFall(d, from, now, variant) {
    const takes = falls.dwarves[d.index];
    variant ??= Math.floor(Math.random() * takes.length);
    const { positions, roll, pitch, pivot } = takes[variant];
    const offset = d.figure.position.clone().sub(from);
    const sector = Math.PI / 3;
    const angle = Math.round(Math.atan2(offset.x, offset.z) / sector) * sector;
    const away = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    const tangent = new Vector3(away.z, 0, -away.x);
    const yaw = Math.atan2(tangent.x, tangent.z);
    const startYaw = d.root.rotation.y;
    const start = d.root.position.clone();
    const startTilt = d.root.rotation.x;
    const startRoll = d.root.rotation.z;
    const last = roll.length - 1;
    d.player.play(variant ? "Death_A" + (variant + 1) : "Death_A", { hold: true, snap: now });
    const local = offset;
    return () => {
        const t = d.player.current.time;
        const frame = Math.min(last, t * FPS);
        const i = Math.floor(frame);
        const j = Math.min(i + 1, last);
        const k = frame - i;
        const turn = pivot[i] + k * (pivot[j] - pivot[i]);
        d.yaw = turnAngle(startYaw, yaw, turn);
        const tilt = roll[i] + k * (roll[j] - roll[i]);
        const lean = pitch[i] + k * (pitch[j] - pitch[i]);
        d.root.rotation.set(startTilt * (1 - turn) + lean, d.yaw, startRoll * (1 - turn) + tilt);
        d.base.position.y = -0.12 * smooth((t - 0.17) / 0.42);
        d.base.visible = t < 0.59;
        local.fromArray(positions, i * 3);
        const x = local.x + k * (positions[j * 3] - local.x);
        const y = local.y + k * (positions[j * 3 + 1] - local.y);
        const z = local.z + k * (positions[j * 3 + 2] - local.z);
        const transfer = smooth((t - 0.12) / 0.29);
        d.root.position.copy(start).multiplyScalar(1 - transfer).addScaledVector(away, -x).addScaledVector(tangent, z);
        d.root.position.y = y;
        return frame >= last;
    };
}
