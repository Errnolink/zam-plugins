// Board methods for the dwarf miniatures: building, poses, animation, bolts and the
// victory celebration (mixed into Board.prototype by board3d.js).

import * as THREE from "three";
import { DWARF_IDLE, DWARF_SHIELD, DWARF_HEIGHT, buildDwarfFigure, mouthTip, upperJawTip } from "./models.js";
import { turnAngle, yawTowards, smooth, hexCentre, aimBone, rotateWorld, AXIS_Y } from "./geometry.js";
import { dwarfPlayer } from "../anim/dwarf-player.js";
import { dwarfClips, dwarfFall } from "../anim/dwarf-fall.js";
import { BITE_CONTACT, BLOCK_CONTACT, BITE_RELEASE } from "../anim/dragon-clips.js";
import { reachNeck } from "../anim/rig.js";

// a dwarf diving under fire is flat after DIVE_DOWN seconds, and takes DIVE_UP to stand again
const DIVE_DOWN = 0.25;
const DIVE_UP = 0.55;
// lying flat: a little short of a right angle, so the head stays off the ground
const DIVE_ANGLE = 1.45;

export const dwarfMethods = {
    addDwarves(m) {
        const clips = this.options.dwarves.map((_, i) => dwarfClips(m.barbarian.animations, i));
        const build = (i, info) => {
            const { figure, root, bones, base } = buildDwarfFigure(m, i, info.colour);
            figure.visible = false;
            this.scene.add(figure);
            const player = dwarfPlayer(new THREE.AnimationMixer(root), clips[i], DWARF_IDLE[i]);
            const bitePose = [bones.chest, bones.head, bones.upperarml, bones.lowerarml].map((bone) => [bone, new THREE.Quaternion()]);
            return { figure, root, base, bones, player, index: i, bitePose };
        };
        this.dwarves = this.options.dwarves.map((info, i) => {
            const d = build(i, info);
            const ring = new THREE.Mesh(
                new THREE.RingGeometry(0.5, 0.62, 48),
                new THREE.MeshBasicMaterial({
                    color: "#ffd36e",
                    transparent: true,
                    opacity: 0.9,
                    depthWrite: false,
                    side: THREE.DoubleSide,
                }),
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.03;
            ring.visible = false;
            d.figure.add(ring);
            // an expanding blue circle, for "pick one of these dwarves" (see pulseDwarves)
            const pulse = new THREE.Mesh(
                new THREE.RingGeometry(0.42, 0.5, 48),
                new THREE.MeshBasicMaterial({
                    color: "#7fe0ff",
                    transparent: true,
                    opacity: 0,
                    depthWrite: false,
                    side: THREE.DoubleSide,
                }),
            );
            pulse.rotation.x = -Math.PI / 2;
            pulse.position.y = 0.04;
            pulse.visible = false;
            d.figure.add(pulse);
            d.figure.add(this.pickProxy(0.45, 1.3));
            // a see-through copy that shows where a move would take this dwarf; fainter than
            // the placing ghost, so it reads as a plan and not as a second dwarf
            const preview = build(i, info);
            this.setGhost(preview, true, 0.55);
            return Object.assign(d, {
                ring,
                pulse,
                pulseT: -1,
                preview,
                pos: null,
                yaw: 0,
                alive: true,
                dead: false,
                move: null,
                label: this.makeLabel("dwarf", info),
            });
        });
        const shield = this.dwarves[1].root.getObjectByName("Barbarian_Round_Shield");
        this.dwarves.forEach((d, i) => {
            if (DWARF_SHIELD[i]) return;
            d.shield = shield.clone();
            d.shield.visible = false;
            d.bones.handslotl.add(d.shield);
            d.stowed = d.root.getObjectByName(i === 0 ? "2H_Crossbow" : "1H_Axe_Offhand");
        });
    },

    lowerShield(d) {
        d.block = null;
        if (!d.shield) return;
        d.shield.visible = false;
        d.stowed.visible = true;
    },

    playDwarf(i, name, options) {
        const d = this.dwarves[i];
        if (d.player.state === "fallen") return;
        this.lowerShield(d);
        d.player.play(name, options);
    },

    faceDragon(i, now) {
        const d = this.dwarves[i];
        if (!this.dragon.pos) return;
        d.yaw = yawTowards(d.figure.position, this.dragon.figure.position);
        // the body turns towards d.yaw every frame (animateDwarves); its parent must stay unrotated
        if (now) d.root.rotation.y = d.yaw;
    },

    blockDwarf(i, hold = 0) {
        const d = this.dwarves[i];
        this.faceDragon(i, true);
        this.playDwarf(i, "Block", { hold: true, speed: 1.6 });
        if (d.shield) {
            d.stowed.visible = false;
            d.shield.visible = true;
        }
        d.block = { t: 0, len: hold + 0.52, fire: hold > 0 };
    },

    /**
     * Dwarf i throws himself flat on his stomach, towards the dragon, while fire passes over
     * him; after `hold` seconds he pushes himself back up.
     */
    duckDwarf(i, hold) {
        const d = this.dwarves[i];
        this.faceDragon(i, true);
        this.playDwarf(i, DWARF_IDLE[i], { loop: true });
        d.duck = { t: 0, len: DIVE_DOWN + hold + DIVE_UP };
    },

    /**
     * One frame of a dive (see duckDwarf): the body tips forward over the feet until it lies
     * face down with the arms stretched out past the head, then rises again. The pose goes
     * on top of the current clip.
     */
    duckPose(d, dt) {
        const p = d.duck;
        p.t += dt;
        const root = d.root;
        if (p.t >= p.len) {
            d.duck = null;
            root.rotation.x = 0;
            root.position.y = 0.09;
            root.position.x = root.position.z = 0;
            return;
        }
        // down fast, as if thrown; up again more slowly, with a little overshoot past upright
        const down = smooth(p.t / DIVE_DOWN);
        const rise = (p.t - (p.len - DIVE_UP)) / DIVE_UP;
        const up = rise <= 0 ? 0 : smooth(rise) + 0.12 * Math.sin(Math.PI * Math.min(1, rise));
        const flat = down * (1 - up);
        // tip over the feet; lift the body by its thickness so the belly rests on the base
        root.rotation.x = DIVE_ANGLE * flat;
        root.position.set(-Math.sin(d.yaw) * 0.36 * flat, 0.09 + 0.21 * Math.max(0, flat), -Math.cos(d.yaw) * 0.36 * flat);
        const b = d.bones;
        const body = root.getWorldQuaternion(new THREE.Quaternion());
        const dir = (x, y, z) => new THREE.Vector3(x, y, z).normalize().applyQuaternion(body);
        const weight = Math.min(1, Math.max(0, flat));
        // the character faces +Z with its left side on +X; its head is +Y
        for (const [side, s] of [
            ["l", 1],
            ["r", -1],
        ]) {
            aimBone(b["upperarm" + side], b["lowerarm" + side], dir(s * 0.35, 1, 0.15), weight);
            aimBone(b["lowerarm" + side], b["wrist" + side], dir(s * 0.15, 1, 0.1), weight);
        }
    },

    /** Two blue circles spread out under each of the given dwarves, one after the other. */
    pulseDwarves(list) {
        for (const i of list) this.dwarves[i].pulseT = 0;
    },

    /** One frame of a dwarf's pulse: each wave grows from the base outward and fades. */
    animatePulse(d, dt) {
        if (d.pulseT < 0) return;
        d.pulseT += dt;
        const WAVE = 0.55;
        const waves = 2;
        const t = d.pulseT;
        if (t >= WAVE * waves + 0.2) {
            d.pulseT = -1;
            d.pulse.visible = false;
            return;
        }
        // two waves, one after the other, each easing out as it spreads
        const k = Math.min(1, (t % WAVE) / WAVE);
        const ease = 1 - (1 - k) ** 3;
        d.pulse.visible = t < WAVE * waves;
        d.pulse.scale.setScalar(0.9 + 1.4 * ease);
        d.pulse.material.opacity = 0.95 * (1 - k);
    },

    /** Shows dwarf i's see-through copy on hex `at` (a planned move), or hides it when `at` is null. */
    showPreview(i, at) {
        const p = this.dwarves[i].preview;
        p.figure.visible = !!at;
        if (!at) return;
        p.figure.position.copy(hexCentre(at[0], at[1]));
        if (this.dragon.pos) p.root.rotation.y = yawTowards(p.figure.position, this.dragon.figure.position);
    },

    /**
     * Shows a dwarf see-through at `opacity`, e.g. on the hovered hex while placing it.
     * Each figure gets its own copies of its materials the first time, since the dwarves
     * are built from shared parts.
     */
    setGhost(d, on, opacity = 0.8) {
        if (!!d.ghost === on) return;
        d.ghost = on;
        if (!d.ownMaterials) {
            d.ownMaterials = [];
            d.figure.traverse((o) => {
                if (!o.isMesh || o === d.ring || o === d.pulse) return;
                o.material = o.material.clone();
                // keep each material's own transparency and opacity (the contact shadow is a soft texture)
                o.material.userData.base = { transparent: o.material.transparent, opacity: o.material.opacity };
                d.ownMaterials.push(o.material);
            });
        }
        for (const m of d.ownMaterials) {
            const base = m.userData.base;
            m.transparent = on || base.transparent;
            m.opacity = base.opacity * (on ? opacity : 1);
        }
        // drawn after the glowing hex fill, which would otherwise wash the preview out
        d.figure.traverse((o) => (o.renderOrder = on ? 3 : 0));
    },

    /** A bitten or burnt dwarf rocks back on its base and finds its footing again. */
    knockBack(i, strength = 1) {
        const d = this.dwarves[i];
        if (!d || !this.dragon.pos) return;
        const away = d.figure.position.clone().sub(this.dragon.figure.position).setY(0).normalize();
        d.lunge = null;
        d.root.position.y = 0.09;
        d.knock = { t: 0, away, strength, start: d.root.position.clone() };
    },

    shakeDwarf(i, len) {
        this.dwarves[i].shake = { t: 0, len };
    },

    /**
     * Dwarf i steps in towards the dragon to strike, `reach` far by `hit` seconds (when the
     * blow lands), and steps back to the middle of his hex after it.
     */
    lungeDwarf(i, reach, hit) {
        const d = this.dwarves[i];
        if (!this.dragon.pos) return;
        const toward = this.dragon.figure.position.clone().sub(d.figure.position).setY(0).normalize();
        d.lunge = { t: 0, reach, hit, toward };
    },

    animateDwarves(dt) {
        for (let i = 0; i < this.dwarves.length; i++) {
            const d = this.dwarves[i];
            if (!d.figure.visible) continue;
            if (d.bracing) {
                for (const [bone, rotation] of d.bitePose) bone.quaternion.copy(rotation);
                d.bracing = false;
            }
            if (d.player.state === "fallen") {
                if (d.lie) {
                    d.player.update(dt);
                    if (d.lie()) d.lie = null;
                }
                continue;
            }
            if (d.move) {
                const mv = d.move;
                mv.t +=
                    dt / (0.55 * Math.max(1, mv.from.distanceTo(mv.to) / 1.7));
                d.figure.position.lerpVectors(
                    mv.from,
                    mv.to,
                    smooth(mv.t),
                );
                d.yaw = yawTowards(mv.from, mv.to);
                if (mv.t >= 1) {
                    d.figure.position.copy(mv.to);
                    d.move = null;
                }
            } else if (!d.dead && this.dragon.pos && !d.meet)
                d.yaw = yawTowards(
                    d.figure.position,
                    this.dragon.figure.position,
                );
            const body = d.root;
            body.rotation.y = turnAngle(body.rotation.y, d.yaw, dt * 6);
            // celebrating: walk in towards the other survivors
            if (d.meet) {
                d.meet.t += dt;
                d.figure.position.lerpVectors(d.meet.from, d.meet.to, smooth(d.meet.t / d.meet.walk));
            }
            // stepping in to strike and back again
            if (d.lunge && !d.knock) {
                const l = d.lunge;
                l.t += dt;
                const k = l.t < l.hit ? smooth(l.t / l.hit) : 1 - smooth((l.t - l.hit - 0.04) / 0.4);
                body.position.x = l.toward.x * l.reach * k;
                body.position.z = l.toward.z * l.reach * k;
                body.position.y = 0.09 - 0.075 * smooth((k * l.reach - 0.29) / 0.2);
                if (l.t >= l.hit + 0.6) {
                    d.lunge = null;
                    body.position.x = body.position.z = 0;
                    body.position.y = 0.09;
                }
            }
            // knocked back: slide away from the dragon and tip over a little, then recover
            if (d.knock) {
                d.knock.t += dt;
                const s = d.knock.strength;
                const phase = d.knock.t / 0.9;
                const k = phase < 0.25 ? 1 - (1 - phase * 4) ** 2 : 1 - smooth((phase - 0.25) / 0.75);
                const release = 1 - smooth(d.knock.t / 0.2);
                const offset = 0.19 * s * k;
                body.position.x = d.knock.start.x * release + d.knock.away.x * offset;
                body.position.z = d.knock.start.z * release + d.knock.away.z * offset;
                body.rotation.x = -0.35 * s * k;
                if (d.knock.t >= 0.9) {
                    d.knock = null;
                    body.position.x = body.position.z = 0;
                    body.rotation.x = 0;
                }
            }
            if (d.shake) {
                const sh = d.shake;
                sh.t += dt;
                const held = Math.sin(Math.PI * Math.min(1, sh.t / sh.len));
                body.rotation.z = 0.115 * held;
                if (sh.t >= sh.len) {
                    d.shake = null;
                    body.rotation.z = 0;
                }
            }
            d.player.update(dt);
            if (i === 0 && d.player.current.getClip().name === "Hit_A") {
                const lift = new THREE.Vector3(-0.12, 0.36, 1).normalize().applyQuaternion(body.quaternion);
                const phase = d.player.current.time / d.player.current.getClip().duration;
                aimBone(d.bones.lowerarmr, d.bones.wristr, lift, 0.65 * smooth(phase * 8) * smooth((1 - phase) * 4));
            }
            if (d.block) {
                d.block.t += dt;
                const brace = smooth(d.block.t / 0.2) * (1 - smooth((d.block.t - d.block.len + 0.18) / 0.18));
                const lift = d.block.fire ? 0.3 : 0.34 + 0.38 * Math.sin(Math.PI * smooth((d.block.t - 0.06) / 0.27));
                const up = new THREE.Vector3(-0.43, lift, 1).normalize().applyQuaternion(body.quaternion);
                aimBone(d.bones.lowerarml, d.bones.wristl, up, brace);
                if (d.block.t >= d.block.len) this.playDwarf(i, DWARF_IDLE[i], { loop: true });
            }
            if (d.duck) this.duckPose(d, dt);
            const bite = this.dragon.act;
            if (bite?.kind === "bite" && bite.target === i) this.alignBite(d, bite);
            if (d.highFive) this.highFivePose(d, dt);
            if (d.preview.figure.visible) d.preview.player.update(dt);
            this.animatePulse(d, dt);
        }
    },

    alignBite(d, bite) {
        const at = bite.blocked ? BLOCK_CONTACT : BITE_CONTACT;
        const end = bite.blocked ? at : BITE_RELEASE;
        const lead = bite.blocked ? 0.14 : 0.2;
        const approach = smooth((bite.t - at + lead) / lead);
        const weight = approach * (1 - smooth((bite.t - end) / (bite.blocked ? 0.075 : 0.12)));
        if (!weight) return;
        const bones = this.dragon.bones;
        const tip = bite.blocked ? upperJawTip(bones) : mouthTip(bones);
        const point = bite.blocked ? d.root.getObjectByName("Barbarian_Round_Shield") : d.bones.upperarml;
        if (!bite.blocked) {
            for (const [bone, rotation] of d.bitePose) rotation.copy(bone.quaternion);
            d.bracing = true;
            const shoulders = point.getWorldPosition(new THREE.Vector3()).sub(d.bones.upperarmr.getWorldPosition(new THREE.Vector3()));
            const yaw = Math.atan2(-shoulders.z, shoulders.x);
            const braceYaw = turnAngle(yaw, d.yaw - 0.66, weight) - yaw;
            rotateWorld(d.bones.chest, AXIS_Y, braceYaw);
            rotateWorld(d.bones.head, AXIS_Y, -braceYaw);
            d.bones.head.rotateZ(0.18 * weight);
            if (!d.knock) {
                d.root.position.set(0, 0, 0.16 * approach).applyQuaternion(d.root.quaternion);
                d.root.position.y = 0.09;
            }
        }
        const contact = point.getWorldPosition(new THREE.Vector3());
        if (bite.blocked) {
            contact.add(new THREE.Vector3(0, 0.04, 0.035).applyQuaternion(d.root.quaternion));
        } else {
            const brace = new THREE.Vector3(0.45, -0.8, DWARF_SHIELD[d.index] ? 0.12 : 0.65).normalize().applyQuaternion(d.root.quaternion);
            aimBone(d.bones.upperarml, d.bones.lowerarml, brace, weight);
            if (DWARF_SHIELD[d.index]) {
                const down = new THREE.Vector3(0.12, -1, -0.26).normalize().applyQuaternion(d.root.quaternion);
                aimBone(d.bones.lowerarml, d.bones.wristl, down, weight);
            }
            contact.lerp(d.bones.lowerarml.getWorldPosition(new THREE.Vector3()), 0.24);
            contact.add(new THREE.Vector3(0.055, -0.024, 0.068).applyQuaternion(d.root.quaternion));
            const avoid = Math.sin(Math.PI * approach);
            contact.add(new THREE.Vector3(0.14, -0.08, 0.21).applyQuaternion(d.root.quaternion).multiplyScalar(avoid));
        }
        reachNeck(bones, tip, contact, weight);
    },

    /**
     * Dwarf i has died: while it falls, its base sinks away and the body comes to rest at the
     * edge of its hex, away from the dragon, so a dwarf stepping onto the hex stands beside it.
     * `now` lays it there at once (a game opened with the dwarf already dead).
     */
    lieDown(i, now = false, variant) {
        const d = this.dwarves[i];
        this.lowerShield(d);
        d.move = d.knock = d.shake = d.duck = d.lunge = null;
        d.bracing = false;
        d.lie = dwarfFall(d, this.dragon.figure.position, now, variant);
        if (now) {
            d.lie();
            d.lie = null;
        }
    },

    /** Stands a dead dwarf back up on its base, for a new game. */
    standUp(d) {
        this.lowerShield(d);
        d.lie = d.move = d.knock = d.shake = d.duck = d.lunge = d.meet = d.highFive = null;
        d.bracing = false;
        d.player.reset();
        d.base.position.y = 0;
        d.base.visible = true;
        d.root.position.set(0, 0.09, 0);
        d.root.rotation.set(0, d.yaw, 0);
    },

    /** Raises the right arm towards the meeting point above the survivors, for the high five. */
    highFivePose(d, dt) {
        const h = d.highFive;
        h.t += dt;
        if (h.t >= 1.7) {
            d.highFive = null;
            return;
        }
        const weight = smooth((h.t - 0.5) / 0.3) * (1 - smooth((h.t - 1.3) / 0.4));
        if (weight <= 0) return;
        const shoulder = d.bones.upperarmr.getWorldPosition(new THREE.Vector3());
        const reach = h.point.clone().sub(shoulder).normalize();
        aimBone(d.bones.upperarmr, d.bones.lowerarmr, reach, weight);
        aimBone(d.bones.lowerarmr, d.bones.wristr, reach, weight);
    },

    /**
     * The surviving dwarves celebrate. Two or three walk in to meet each other and slap
     * their raised hands together above the middle, then cheer; a lone survivor jumps with
     * a fist in the air.
     */
    celebrate() {
        const alive = this.dwarves.filter((d) => !d.dead);
        if (alive.length === 1) {
            const d = alive[0];
            const i = this.dwarves.indexOf(d);
            this.playDwarf(i, "Jump_Full_Short", { then: "Cheer" });
            return;
        }
        const centre = new THREE.Vector3();
        for (const d of alive) centre.add(d.figure.position);
        centre.divideScalar(alive.length);
        // meet beside the fallen dragon, not on top of it
        if (this.dragon.pos) {
            const away = centre.clone().sub(this.dragon.figure.position).setY(0);
            if (away.length() < 1.3) {
                if (away.lengthSq() < 1e-4) away.set(0, 0, 1);
                centre.copy(this.dragon.figure.position).setY(0).addScaledVector(away.normalize(), 1.3);
            }
        }
        const meetingPoint = centre.clone().setY(DWARF_HEIGHT * 1.05);
        // whole figures walk in, base and all, until their bases nearly touch; the farthest
        // walker sets when the hands go up
        const reachOf = (d) => Math.max(0, centre.clone().sub(d.figure.position).setY(0).length() - 0.48);
        const walk = Math.max(0.6, ...alive.map((d) => reachOf(d) / 1.6));
        for (const d of alive) {
            const i = this.dwarves.indexOf(d);
            const toward = centre.clone().sub(d.figure.position).setY(0).normalize();
            const from = d.figure.position.clone();
            d.meet = { t: 0, walk, from, to: from.clone().addScaledVector(toward, reachOf(d)) };
            d.yaw = yawTowards(d.figure.position, centre);
            // the arm goes up as the walk ends (see highFivePose)
            d.highFive = { t: 0.6 - walk, point: meetingPoint };
            this.later(walk + 0.75, () => this.playDwarf(i, "Cheer", { loop: true }));
        }
        // the hands meet at the top of the swing
        this.later(walk + 0.22, () => this.sparkBurst(meetingPoint, null, { color: "#fff2c0", count: 18, speed: 1.6, life: 0.4 }));
    },

    /** A crossbow bolt from dwarf i to the dragon, loosed after `delay` seconds. */
    /** The Archer's bolt flies at the dragon; it wounds it, or (`guarded`) glances off its guard. */
    shootBolt(i, delay = 0.35, guarded = false) {
        const d = this.dwarves[i];
        const holder = new THREE.Group();
        holder.add(boltMesh());
        const from = d.figure.position.clone();
        from.y = 0.65;
        const to = this.dragon.figure.position.clone();
        to.y = 0.9;
        holder.position.copy(from);
        holder.lookAt(to);
        holder.visible = false;
        this.scene.add(holder);
        this.bolts.push({ holder, from, to, t: -delay / 0.3, guarded });
    },

    animateBolts(dt) {
        this.bolts = this.bolts.filter((b) => {
            b.t += dt / 0.3;
            if (b.t < 0) return true;
            b.holder.visible = true;
            b.holder.position.lerpVectors(b.from, b.to, Math.min(1, b.t));
            b.holder.position.y += Math.sin(Math.PI * Math.min(1, b.t)) * 0.3;
            if (b.t < 1) return true;
            this.scene.remove(b.holder);
            if (b.guarded) this.sparkBurst(b.to, b.from.clone().sub(b.to).setY(0).normalize(), { count: 14 });
            return false;
        });
    },
};

/** A crossbow bolt, lying along its holder's forward axis. */
export function boltMesh() {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), new THREE.MeshStandardMaterial({ color: "#d8cdb8" }));
    bolt.rotation.x = Math.PI / 2;
    return bolt;
}
