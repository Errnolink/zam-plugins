import { gunzipSync } from "node:zlib";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Quaternion, Vector3 } from "three";
import { cachedModelBytes } from "../model-source.mjs";
import { buildDragon, buildDwarfBody } from "../board/models.js";
import { aimBone } from "../board/geometry.js";
import { bakeClip, ease, FPS, smoothTurns } from "./bake.js";
import { fall } from "./dragon-clips.js";
import { Hinge, footprint } from "./ragdoll.mjs";
import { turn, X, Y, Z } from "./rig.js";

const dt = 1 / FPS;
const round = (x) => Math.round(x * 100000) / 100000;
const vector = (x, y, z) => new Vector3(x, y, z).normalize();

function sample(bones, clip) {
    const channels = clip.tracks.map((track) => {
        const [bone, property] = track.name.split(".");
        return [bones[bone][property], track.createInterpolant()];
    });
    return (time) => {
        for (const [target, sampler] of channels) target.fromArray(sampler.evaluate(time));
    };
}

function record(tracks, bone) {
    const values = tracks[bone.name] ??= [];
    const q = bone.quaternion;
    values.push(round(q.x), round(q.y), round(q.z), round(q.w));
}

function dragonTake(dragon, pose, variant) {
    const B = dragon.bones;
    const bias = (variant - 2) / 2;
    const lowerWing = new Hinge(B.ArmL, B.ForearmL, Z, 0, 0.39, 4, 0.28);
    const upperWing = new Hinge(B.ArmR, B.ForearmR, vector(0.28, 0, 1), 0, 1.41 + 0.08 * bias, 5.6, 1.6);
    const joints = [
        [1.75, lowerWing],
        [1.61, new Hinge(B.Spine005, B.SkullControl, X, -0.15, 0.27, 5.5)],
        [1.72, new Hinge(B.Spine008, B.Jaw002, X, -0.12, 0.25 + 0.06 * bias, 4)],
        [1.88, upperWing],
        [1.86, new Hinge(B.ThighR, B.ShinR, vector(0, -0.91, 1), 0, 0.78 + 0.07 * bias, 6)],
        [2.18, new Hinge(B.ShinR, B.FootR, Z, 0, 0.37, 8)],
        [1.98, new Hinge(B.ThighL, B.FootL, vector(0, -0.64, 1), 0, 0.6, 7)],
        [2.06, new Hinge(B.Tail004, B.Tail007, Z, -0.1, 0.07, 8)],
    ];
    const wings = [
        [lowerWing, B.ForearmL, 0.18, 0.17, 1.78],
        [upperWing, B.ForearmR, 0.89, 0.42, 1.69],
    ];
    const tracks = {};
    const positions = [];
    const frames = Math.round(fall.duration * FPS);
    for (let frame = 0; frame <= frames; frame++) {
        const t = frame * dt;
        pose(t);
        dragon.model.updateMatrixWorld(true);
        lowerWing.min = 0.36 * ease((t - 1.78) / 0.5);
        for (const [release, joint] of joints) {
            if (t >= release + bias * 0.035) joint.step(dt, 0.13);
        }
        for (const [joint, forearm, counter, sweep, start] of wings) {
            turn(forearm, joint.axis, -joint.angle * counter);
            turn(joint.bone, Y, sweep * ease((t - start) / (2.28 - start)));
            record(tracks, forearm);
        }
        for (const [, joint] of joints) record(tracks, joint.bone);
    }
    const channels = Object.entries(tracks).map(([name, values]) => {
        smoothTurns(values, 6);
        return [B[name], values];
    });
    const world = new Vector3();
    let height = 0, velocity = 0;
    for (let frame = 0; frame <= frames; frame++) {
        const t = frame * dt;
        pose(t);
        if (t >= 1.9) {
            for (const [bone, values] of channels) bone.quaternion.fromArray(values, frame * 4);
            const contact = 0.096 - footprint(dragon.model).floor;
            velocity -= 9.81 * dt;
            height += velocity * dt;
            if (height < contact) {
                height = contact;
                velocity = Math.max(0, -velocity * 0.13);
            }
            B.Root.getWorldPosition(world);
            world.y += height;
            B.Root.position.copy(B.Root.parent.worldToLocal(world));
        }
        positions.push(...B.Root.position.toArray().map(round));
    }
    return { tracks, positions };
}

function restingPitch(root, spine) {
    let low = -0.55, high = 0.65;
    const centre = new Vector3();
    for (let pass = 0; pass < 8; pass++) {
        root.rotation.x = (low + high) / 2;
        const { floorZ } = footprint(root);
        if (floorZ < spine.getWorldPosition(centre).z) low = root.rotation.x;
        else high = root.rotation.x;
    }
    return (low + high) / 2;
}

function dwarfTake(body, pose, variant) {
    const { root, bones: B } = body;
    const side = variant % 2 ? -1 : 1;
    const bias = (variant - 2) / 2;
    const joints = [
        [0.15, new Hinge(B.spine, B.chest, X, -0.21, 0.12, 7)],
        [0.22, new Hinge(B.chest, B.head, X, -0.12, 0.2, 7)],
        [0.32, new Hinge(B.upperlegl, B.lowerlegl, X, -0.15, 0.32, 6)],
        [0.34, new Hinge(B.upperlegr, B.lowerlegr, X, -0.14, 0.27, 6)],
        [0.38, new Hinge(B.lowerlegl, B.footl, X, -0.26, 0.24, 6)],
        [0.43, new Hinge(B.lowerlegr, B.footr, X, -0.22, 0.32, 6)],
    ];
    const tracks = {};
    const positions = [];
    const roll = [];
    const pitch = [];
    const pivot = [];
    const support = [];
    const heel = side > 0 ? B.footr : B.footl;
    const shoulder = side > 0 ? B.upperarmr : B.upperarml;
    const frames = Math.round(1.5 * FPS);
    let angle = 0, speed = 0;
    const limit = 1.14 + bias * 0.12;
    const archer = !!root.getObjectByName("2H_Crossbow");
    const gear = [B.handslotl, B.handslotr].flatMap((slot) => slot.children.filter((m) => m.isMesh).map((mesh) => {
        mesh.geometry.computeBoundingBox();
        mesh.updateMatrix();
        const local = mesh.geometry.boundingBox.getCenter(new Vector3()).applyMatrix4(mesh.matrix).normalize();
        return { slot, local };
    }));
    for (let frame = 0; frame <= frames; frame++) {
        const t = frame * dt;
        pose(t);
        const loose = ease((t - 0.14) / 0.42);
        if (t > 0.14) {
            speed += (20 * Math.cos(angle) - 3.1 * speed) * dt;
            angle += speed * dt;
            if (angle > limit) {
                angle = limit;
                speed *= -0.24;
            }
        }
        root.rotation.set(0, 0, side * angle);
        root.position.set(0, 0, 0);
        root.updateMatrixWorld(true);
        for (const [release, joint] of joints) {
            if (t >= release + bias * 0.025) joint.step(dt, -0.055);
        }
        turn(B.head, Y, side * (0.23 + 0.08 * bias) * loose);
        const settle = ease((t - 0.29) / 0.35);
        for (const s of ["l", "r"]) {
            const sign = s === "l" ? 1 : -1;
            const thigh = B["upperleg" + s], shin = B["lowerleg" + s];
            aimBone(thigh, shin, vector(sign * 0.16, -0.55, 1), settle * 0.7);
            aimBone(shin, B["foot" + s], vector(sign * 0.1, -0.68, 1), settle * 0.85);
        }
        for (const [, joint] of joints) record(tracks, joint.bone);
        record(tracks, B.head);
        for (const s of ["l", "r"]) {
            const sign = s === "l" ? 1 : -1;
            const arm = B["upperarm" + s], elbow = B["lowerarm" + s], hand = B["wrist" + s];
            aimBone(arm, elbow, vector(sign * 0.42, -0.25, 1).applyQuaternion(root.quaternion), loose);
            aimBone(elbow, hand, vector(-sign * 0.2, 0.4, 1).applyQuaternion(root.quaternion), loose);
            record(tracks, arm);
            record(tracks, elbow);
        }
        for (const { slot, local } of gear) {
            const q = slot.getWorldQuaternion(new Quaternion());
            const hand = slot.getWorldPosition(new Vector3());
            const dir = vector(-hand.x * 0.55, 0.1 - hand.y, 0.45);
            const delta = new Quaternion().setFromUnitVectors(local.clone().applyQuaternion(q), dir);
            const goal = slot.parent.getWorldQuaternion(new Quaternion()).invert().multiply(delta).multiply(q);
            slot.quaternion.slerp(goal, archer ? 1 : loose);
            record(tracks, slot);
        }
        roll.push(round(side * angle));
    }
    const restPitch = restingPitch(root, B.spine);
    const channels = Object.entries(tracks).map(([name, values]) => [B[name], values]);
    let edge, centre, y = 0.09, vy = 0;
    for (let frame = 0; frame <= frames; frame++) {
        const t = frame * dt;
        pose(t);
        for (const [bone, values] of channels) bone.quaternion.fromArray(values, frame * 4);
        pitch.push(round(restPitch * ease((t - 0.32) / 0.33)));
        root.rotation.set(pitch[frame], 0, roll[frame]);
        const { floor, left, right, front, back } = footprint(root);
        if (frame === frames) {
            edge = Math.max(0.64 + (left + right) / 2, 0.433 + right);
            centre = bias * 0.04 - (front + back) / 2;
        }
        const sink = ease((t - 0.17) / 0.42);
        const ground = 0.09 * (1 - sink) + 0.006 - floor;
        vy -= 9.81 * dt;
        y += vy * dt;
        if (y < ground) {
            y = ground;
            vy = Math.max(0, -vy * 0.12);
        }
        pivot.push(round(ease((t - 0.1) / 0.43)));
        const twist = (1 - pivot[frame]) * Math.PI / 2;
        const foot = heel.getWorldPosition(new Vector3()).applyAxisAngle(Y, twist);
        const arm = shoulder.getWorldPosition(new Vector3()).applyAxisAngle(Y, twist);
        support.push({ foot, arm, y });
    }
    const anchor = support[0].foot;
    const rest = support[frames].arm;
    const drop = support[0].arm.y - anchor.y;
    const landed = rest.y - support[frames].foot.y;
    let load = 0;
    for (const { foot, arm, y } of support) {
        const descent = (drop - (arm.y - foot.y)) / (drop - landed);
        load = Math.max(load, ease((descent - 0.12) / 0.88));
        const x = (anchor.x - foot.x) * (1 - load) + (rest.x - arm.x - edge) * load;
        const z = (anchor.z - foot.z) * (1 - load) + (rest.z - arm.z + centre) * load;
        positions.push(round(x), round(y), round(z));
    }
    return { tracks, positions, roll, pitch, pivot };
}

export async function bakeFalls(cached) {
    const bytes = cachedModelBytes(cached);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    loader.register((parser) => ({
        name: "pose-only",
        beforeRoot() {
            for (const m of parser.json.materials ?? []) delete m.pbrMetallicRoughness?.baseColorTexture;
        },
    }));
    const models = {};
    for (const name of ["dragon", "barbarian", "knight", "rogue"]) {
        const data = gunzipSync(bytes[name]);
        models[name] = await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), "");
    }
    const dragon = buildDragon(models);
    const pose = sample(dragon.bones, bakeClip(dragon, fall));
    const death = models.barbarian.animations.find((clip) => clip.name === "Death_A");
    const variants = [0, 1, 2, 3, 4];
    const dragons = variants.map((v) => dragonTake(dragon, pose, v));
    const dwarves = [0, 1, 2].map((i) => {
        const body = buildDwarfBody(models, i, null);
        const sampleDeath = sample(body.bones, death);
        return variants.map((v) => dwarfTake(body, sampleDeath, v));
    });
    return { dragons, dwarves };
}
