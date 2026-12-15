// Board methods for the dragon: building it, animating it and its bites, fire and fall
// (mixed into Board.prototype by board3d.js).

import * as THREE from "three";
import { turnAngle, yawTowards, smooth, hexCentre } from "./geometry.js";
import { fireReactions } from "./fire.js";
import { DWARF_IDLE, buildDragon, buildNet, miniBase, mouthTip, DWARF_HEIGHT } from "./models.js";
import { bakeClip } from "../anim/bake.js";
import { BITE_CONTACT, BLOCK_CONTACT, BITE_RELEASE, CLIP_START_AFTER, DRAGON_CLIPS, FALL_IMPACT, FALL_TIME } from "../anim/dragon-clips.js";
import { dragonPlayer } from "../anim/dragon-player.js";
import { dragonFalls } from "../anim/fall-clips.js";
import { turn, Y } from "../anim/rig.js";

/** How long a flight from hex to hex takes, in seconds. */
const FLIGHT_TIME = 1.3;

/** How long the dragon takes to glide `distance` on its base, like a miniature pushed across the board: as long as a dwarf. */
function glideTime(distance) {
    return 0.55 * Math.max(1, distance / 1.7);
}

export const dragonMethods = {
    addDragon(m) {
        const { model, root, bones } = buildDragon(m);
        // the clips are baked on the model itself, while it still stands at the origin
        const clips = DRAGON_CLIPS.map((def) => bakeClip({ model, root, bones }, def));
        const index = clips.findIndex((clip) => clip.name === "fall");
        clips.splice(index, 1, ...dragonFalls(clips[index]));
        const player = dragonPlayer(new THREE.AnimationMixer(root), clips);

        const figure = new THREE.Group();
        // the base can sink into the ground and fade while the dragon flies
        const base = miniBase(0.8, "#7a1d14");
        const baseMaterials = [];
        base.traverse((o) => {
            if (!o.isMesh) return;
            o.material.transparent = true;
            baseMaterials.push(o.material);
        });
        figure.add(base);
        figure.add(model);
        figure.add(this.makeNet());
        figure.add(this.pickProxy(0.85, 2.2));
        this.scene.add(figure);

        this.dragon = {
            base,
            baseMaterials,
            player,
            actions: player.actions,
            states: player.states,
            figure,
            model,
            bones,
            materials: [],
            pos: null,
            yaw: 0,
            targetYaw: 0,
            move: null,
            act: null,
            hurt: 0,
            hurtRed: false,
            netAt: 0, // board time from which a net may show on the dragon
            fall: 0,
            label: this.makeLabel("dragon"),
        };
        root.traverse((o) =>
            o.isMesh ? this.dragon.materials.push(o.material) : null,
        );
        figure.visible = false;
    },

    /** The Netter's rope net, draped over the dragon; hidden until it is thrown. */
    makeNet() {
        const net = buildNet();
        net.visible = false;
        net.name = "net";
        return net;
    },

    animateDragon(dt) {
        const D = this.dragon;
        if (!D.figure.visible) return;
        const B = D.bones;
        // the net shows once the dragon has landed and the Netter's throw has reached it (see play)
        const netted = !!(this.view && this.view.dragon && this.view.dragon.netted) && !D.move && this.time >= D.netAt;
        D.figure.getObjectByName("net").visible = netted;
        // the Netter's net is on the dragon now, no longer on his back
        const roll = this.dwarves[2].root.getObjectByName("net-roll");
        if (roll) roll.visible = !netted;
        // a fallen dragon lies still
        if (D.fall > 0 && D.states.current !== "fall") {
            D.act = null;
            D.targetYaw = D.yaw;
            if (D.fall >= FALL_TIME) D.player.snap("fall");
            else D.states.send("fall");
        }
        D.player.update(dt);

        // gliding on its base or flying between hexes
        let sink = 0;
        if (D.move) {
            const mv = D.move;
            D.targetYaw = yawTowards(mv.from, mv.to);
            // a glide starts once the dragon has turned the way it is going
            const facing = Math.abs(Math.atan2(Math.sin(D.targetYaw - D.yaw), Math.cos(D.targetYaw - D.yaw))) < 0.35;
            if (mv.fly) mv.t += dt / FLIGHT_TIME;
            else if (facing) mv.t += dt / glideTime(mv.from.distanceTo(mv.to));
            D.figure.position.lerpVectors(mv.from, mv.to, smooth(Math.min(1, mv.t)));
            if (mv.fly) {
                const airborne = smooth((mv.t * FLIGHT_TIME - 0.12) / (FLIGHT_TIME - 0.2));
                D.figure.position.y = Math.sin(Math.PI * airborne) * 1.6;
                // the base sinks into the ground on take-off and rises again on landing
                sink = smooth(Math.min(mv.t, 1 - mv.t) * 5);
                // the landing clip starts so that its feet touch down as the flight ends
                if ((1 - mv.t) * FLIGHT_TIME <= D.actions.land.getClip().duration) D.states.send("land");
            }
            if (mv.t >= 1) {
                D.figure.position.copy(mv.to);
                D.move = null;
                this.faceAct();
                sink = 0;
            }
        } else if (D.exit) {
            // leaving the valley: climb and speed up along the way out
            const ex = D.exit;
            ex.t += dt;
            const k = Math.max(0, ex.t - 0.3);
            D.figure.position.copy(ex.from).addScaledVector(ex.away, k * k * 2.2);
            D.figure.position.y = Math.min(1, ex.t * 1.5) * 0.6 + k * k * 1.2;
            sink = Math.min(1, ex.t * 3);
        } else if (!D.fall && !D.act && this.view) {
            // otherwise watch the nearest dwarf
            let best = null;
            for (const d of this.dwarves) {
                if (!d.figure.visible || d.dead) continue;
                const dist = d.figure.position.distanceTo(D.figure.position);
                if (!best || dist < best.dist) best = { dist, d };
            }
            if (best)
                D.targetYaw = yawTowards(
                    D.figure.position,
                    best.d.figure.position,
                );
        }
        const aim = D.act?.kind === "bite" || D.act?.kind === "fire" || D.act?.kind === "guard";
        D.yaw = turnAngle(D.yaw, D.targetYaw, aim ? 1 - Math.exp(-dt * 22) : dt * 4);
        D.model.rotation.y = D.yaw;
        if (D.states.current === "idle" && !D.move) {
            const delta = D.targetYaw - D.yaw;
            const lead = THREE.MathUtils.clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -0.36, 0.36);
            if (Math.abs(lead) > 0.001) {
                turn(B.Spine007, Y, lead * 0.35);
                turn(B.SkullControl, Y, lead * 0.65);
            }
        }
        D.figure.getObjectByName("net").rotation.y = D.yaw;
        D.base.position.y = -D.figure.position.y - sink * 0.12;
        for (const mat of D.baseMaterials) mat.opacity = 1 - sink;

        // acts; their events (a bite's contact) run on the same clock as their clips
        if (D.act) {
            const a = D.act;
            a.t += dt;
            for (const e of a.events || [])
                if (!e.done && a.t + 1e-8 >= e.at) {
                    e.done = true;
                    e.run();
                }
            // each act lasts as long as its clip; a rearing or inhaling dragon holds its pose
            // until the defender answers (or gives up after 30 s)
            const clip = { fire: "breathe", roar: "roar", guard: "guard", bite: a.blocked ? "biteBlocked" : "bite" }[a.kind];
            const len = clip ? D.actions[clip].getClip().duration : 30;
            if (a.kind === "inhale") this.inhaleEmbers(a, B);
            if (a.t >= len) {
                D.act = null;
                // a rear that was never answered settles back into the stance
                if (D.states.current === "rear" || D.states.current === "inhale") D.states.send("finished");
                D.model.position.set(0, 0, 0);
            }
        }

        // a shake, with a red flash when wounded
        if (D.hurt > 0) {
            D.hurt = Math.max(0, D.hurt - dt);
            // a deep red glow, not so bright that the whole dragon turns orange
            const glow = D.hurtRed ? D.hurt * D.hurt * 0.5 : 0;
            for (const mat of D.materials)
                if (mat.name !== "Yellow")
                    mat.emissive.setRGB(glow, glow * 0.05, 0);
            D.model.position.x = D.hurtRed ? Math.sin((0.6 - D.hurt) * 23) * 0.04 * D.hurt : 0;
        }

        if (D.fall > 0) this.dragonFall(dt);
        else if (D.dimmed) {
            // a new game after a fallen dragon: light its eyes again
            D.dimmed = false;
            for (const mat of D.materials) if (mat.name === "Yellow") mat.emissiveIntensity = 1.4;
        }
    },

    /**
     * Turns the dragon to the target of the attack it is making (and, for a bite, measures
     * the lunge again). An attack can start while the dragon is still gliding or flying,
     * which turns it along its way; it faces the target once it has landed.
     */
    faceAct() {
        const D = this.dragon;
        const a = D.act;
        if (!a) return;
        if (a.target !== undefined) this.faceDwarf(a.target);
        else if (a.dir !== undefined) D.targetYaw = yawTowards(D.figure.position, this.fireTarget(a.dir));
        else if (a.from) D.targetYaw = yawTowards(D.figure.position, a.from);
    },

    /** Drawing breath before fire: neck pulled back and swaying, chest swelling, embers rising from parted jaws. */
    inhaleEmbers(a, B) {
        if (a.t < a.embers) return;
        a.embers = a.t + 0.18;
        this.sparkBurst(mouthTip(B), null, { color: "#ff9a40", count: 3, speed: 0.6, size: 0.14, life: 0.6 });
    },

    /**
     * Guards against a blow from `from`: the dragon turns to face it, lurches back and wraps
     * its wings forward around its face and chest (the guard clip).
     */
    dragonGuard(from) {
        const D = this.dragon;
        D.targetYaw = yawTowards(D.figure.position, from);
        D.act = { kind: "guard", t: 0, from: from.clone() };
        D.states.send("guard");
    },

    /**
     * The dragon's death, on its own clock D.fall (seconds): the fall clip roars one last
     * time and topples it onto its side; here dust flies where it hits the ground
     * (FALL_IMPACT) and the glow fades from its eyes.
     */
    dragonFall(dt) {
        const D = this.dragon;
        const before = D.fall;
        D.fall = Math.min(FALL_TIME, D.fall + dt);
        const s = D.fall;
        D.dimmed = true;
        for (const mat of D.materials)
            if (mat.name === "Yellow") mat.emissiveIntensity = 1.4 * (1 - smooth((s - FALL_IMPACT) / 1.1)) + 0.05;

        if (before < FALL_IMPACT && s >= FALL_IMPACT) {
            // dust where the body hits the ground, on its left, the side it falls to
            const side = new THREE.Vector3(Math.cos(D.yaw), 0, -Math.sin(D.yaw));
            const at = D.figure.position.clone().addScaledVector(side, 0.2).setY(0.15);
            this.sparkBurst(at, null, { color: "#9a8466", count: 40, speed: 2.2, size: 0.55, life: 1.6, dust: true });
        }
    },

    /** Turns the dragon to dwarf `target`; the bite clips reach a dwarf on the next hex. */
    faceDwarf(target) {
        const D = this.dragon;
        const d = this.dwarves[target];
        if (d) D.targetYaw = yawTowards(D.figure.position, d.figure.position);
    },

    /** Draws back with jaws open, holding until the bite is resolved. */
    dragonRear(target) {
        // it turns to the dwarf it means to bite while the dwarves decide whether to block
        this.faceDwarf(target);
        this.dragon.act = { kind: "rear", t: 0, target };
        this.dragon.states.send("rear");
    },

    /**
     * Lunges at dwarf `target`. A blocked bite meets the dwarf's shield or weapon: the dwarf
     * raises it as the jaws arrive and the dragon recoils. Otherwise the jaws close on the
     * dwarf, the dragon shakes him in its thrash and throws him back as it lets go. Both
     * happen on the bite's own clock (see animateDragon), so the dwarf reacts only when the
     * teeth arrive. Returns the seconds until they do.
     */
    resolveBite(target, blocked, dmg) {
        const D = this.dragon;
        // an already rearing dragon goes straight into the lunge
        const clip = blocked ? "biteBlocked" : "bite";
        const t = CLIP_START_AFTER[D.states.current + ">" + clip] || 0;
        const events = [];
        if (blocked) {
            // the shield comes up while the jaws are on their way
            events.push({ at: BLOCK_CONTACT - 0.2, run: () => this.blockDwarf(target) });
            events.push({
                at: BLOCK_CONTACT,
                run: () => {
                    const d = this.dwarves[target];
                    this.dragonFlinch(0.4, false);
                    // the dwarf is shoved back behind the shield but holds; sparks fly off it
                    this.knockBack(target, 0.36);
                    const toDragon = this.dragon.figure.position.clone().sub(d.figure.position).setY(0).normalize();
                    this.sparkBurst(d.root.getObjectByName("Barbarian_Round_Shield").getWorldPosition(new THREE.Vector3()), toDragon);
                    this.popText(d.figure, DWARF_HEIGHT + 0.3, "Blocked", "blocked");
                },
            });
        } else {
            events.push({
                at: BITE_CONTACT,
                run: () => {
                    this.playDwarf(target, "Hit_A", { then: DWARF_IDLE[target] });
                    this.shakeDwarf(target, BITE_RELEASE - BITE_CONTACT);
                    this.popText(this.dwarves[target].figure, DWARF_HEIGHT + 0.3, "-" + dmg, "hurt");
                },
            });
            events.push({ at: BITE_RELEASE, run: () => this.knockBack(target) });
        }
        this.faceDwarf(target);
        D.act = { kind: "bite", t, blocked, events, target };
        D.states.send(clip);
        return (blocked ? BLOCK_CONTACT : BITE_CONTACT) - t;
    },

    /** The far end of a fire burst in direction `dir` (an index into the six hex directions), on the ground. */
    fireTarget(dir) {
        const DIRS = [
            [1, 0],
            [1, -1],
            [0, -1],
            [-1, 0],
            [-1, 1],
            [0, 1],
        ];
        const D = this.dragon;
        const [dq, dr] = DIRS[dir] || DIRS[0];
        return hexCentre(D.hex[0] + dq * 3, D.hex[1] + dr * 3);
    },

    /**
     * Turns towards the line of fire and draws a breath, with embers at the jaws, holding
     * until the dwarves have decided whether to block (see resolveFire).
     */
    dragonInhale(dir) {
        const D = this.dragon;
        D.targetYaw = yawTowards(D.figure.position, this.fireTarget(dir));
        D.act = { kind: "inhale", t: 0, embers: 0, dir };
        D.states.send("inhale");
    },

    /**
     * Breathes fire in direction `dir`. `outcomes` are the hit and block effects for the
     * dwarves in the line: each reacts when the flames reach him (see fireReactions). A dwarf
     * with others behind him dives flat under the fire; the last one in the line raises his guard
     * and the fire parts around him.
     */
    resolveFire(dir, outcomes, deaths) {
        const D = this.dragon;
        const far = this.fireTarget(dir);
        D.targetYaw = yawTowards(D.figure.position, far);
        // a dragon that has drawn its breath already breathes out sooner
        const t = CLIP_START_AFTER[D.states.current + ">breathe"] || 0;
        const start = 0.54 - t;
        D.act = { kind: "fire", t, dir };
        D.states.send("breathe");
        const reach = far.clone().sub(D.figure.position).setY(0).normalize();
        const line = outcomes.map((f) => ({ f, pos: this.dwarves[f.target].figure.position.clone() }));
        line.sort((a, b) => a.pos.dot(reach) - b.pos.dot(reach));
        const reactions = fireReactions(line.map(({ f }) => f.t === "block"));
        const last = line.at(-1);
        const shield = reactions.at(-1) === "deflect" ? last.pos.clone().addScaledVector(reach, -0.31).setY(0.76) : null;
        for (const [k, { f }] of line.entries()) {
            if (reactions[k] === "duck") this.duckDwarf(f.target, 1.18);
            if (reactions[k] === "deflect") this.blockDwarf(f.target, 1.18);
        }
        this.later(start, () => {
            this.fire.start(mouthTip(D.bones), far.setY(0.76), shield);
            line.forEach(({ f, pos }, k) => {
                const reaction = reactions[k];
                const at = this.fire.arrival(reaction === "deflect" ? shield : pos);
                this.later(at, () => {
                    const figure = this.dwarves[f.target].figure;
                    if (reaction === "hit") {
                        this.knockBack(f.target);
                        this.playDwarf(f.target, "Hit_A", { then: DWARF_IDLE[f.target] });
                        this.popText(figure, DWARF_HEIGHT + 0.3, "-" + f.dmg, "hurt");
                        if (deaths.has(f.target)) this.later(0.2, () => this.lieDown(f.target));
                    } else {
                        if (reaction === "deflect") this.sparkBurst(shield, reach.clone().negate(), { color: "#ffb060" });
                        this.popText(figure, DWARF_HEIGHT + 0.3, reaction === "duck" ? "Dodged" : "Blocked", "blocked");
                    }
                });
            });
        });
    },

    /** The dragon shakes; `wounded` adds a red flash, kept for blows that wound it. */
    dragonFlinch(strength, wounded = true) {
        this.dragon.hurt = 0.6 * strength;
        this.dragon.hurtRed = wounded;
        if (wounded) this.dragon.states.send("hurt");
    },

    dragonRoar() {
        this.dragon.act = { kind: "roar", t: 0 };
        this.dragon.states.send("roar");
    },

    /** The dragon turns from the dwarves, beats its wings and flies up and out of the valley. */
    dragonLeave() {
        const D = this.dragon;
        const from = D.figure.position.clone();
        const away = from.lengthSq() > 0.01 ? from.clone().setY(0).normalize() : new THREE.Vector3(0, 0, -1);
        D.exit = { t: 0, from, away };
        D.states.send("leave");
        D.targetYaw = Math.atan2(away.x, away.z);
    },
};
