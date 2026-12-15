// The dragon's animation clips, as pose functions over time (see rig.js for the moves and
// bake.js for how they become AnimationClips).
//
// On the ground the dragon stands like a wyvern: its folded wings are its front legs, the
// wrist claws planted ahead of the shoulders, and the hands fold back along the flanks so
// the membranes lie against the body. It spreads them only to fly or to shield itself.
//
// Every ground clip is the stance (`stand`) with offsets that change over time. Offsets are
// keyed with `keys`, which eases in and out of every key, so a move starts and stops softly.
import * as THREE from "three";
import { keys } from "./bake.js";
import { X, Y, Z } from "./rig.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** How far ahead a dwarf on the next hex stands, and where on him a bite lands: his shoulder, below the big head of the miniature. */
const NEXT_HEX = Math.sqrt(3);
const BITE_AT = V(0, 0.55, NEXT_HEX - 0.4);

/** How far the body rears up in the stance (chest proud, hips low, sitting back on its haunches), and how high it holds itself. */
const STANCE_PITCH = 0.42;
const STANCE_LIFT = 0;
/** How far forward of the model's own pose the hind feet stand: a little ahead of the hips, the legs folded with the hocks pointing back. */
const HIND_FORWARD = V(0, 0, 0.12);
/** Where a wrist claw stands in the stance, on side `s` (1 left, -1 right): ahead of the chest, so the forearm slants up and back like a front leg. */
const STANCE_WRIST = (s) => V(s * 0.28, 0.185, 0.55);
const STANCE_SKULL = V(0, 0.62, 0.055);
/** The head looks straight ahead, only a little down. */
const STANCE_HEAD_PITCH = -0.16;
/**
 * The path the tail lies along in the stance (model frame): down from the hips to the
 * ground behind the right hind foot, around the back corner of the hex and a little way
 * forward along the right side, where the tip curls up.
 */
const TAIL_PATH = [
    [-0.04, 0.39, -0.67],
    [-0.22, 0.2, -0.73],
    [-0.44, 0.19, -0.63],
    [-0.49, 0.18, -0.42],
    [-0.46, 0.16, -0.13],
    [-0.16, 0.15, 0.1],
];
const SIDES = [
    ["L", 1],
    ["R", -1],
];

/**
 * The ground stance, with offsets for the moves built on it:
 *   forward, lift, pitch  shift the body over its feet, and rear it up (pitch > 0)
 *   roll, yaw  lean the body to its left and turn it left over its feet
 *   breath, sway  the idle's breathing (0..1) and weight shift (-1..1)
 *   neck [x, y, z]  moves the head from its stance spot; `rise` arches the neck higher
 *   head {pitch, yaw, roll}  turns the head from its stance direction (pitch > 0 looks up)
 *   jaw  0 snarling (lips back from the teeth) .. 1 wide open; -0.14 clamps the jaws shut
 *   step  0..1 moves both wrist claws forward a stride, lifting them on the way
 *   wrists  1 planted as front legs .. 0 lifted into the open-wing pose
 *   wings {raise, sweep, twist, fold, spread}  poses the wings before the wrists are planted
 *   tail  the path the tail lies along instead of the stance's (`tailWeight` blends to it)
 */
function stand(rig, o = {}) {
    const { forward = 0, lift = 0, pitch = 0, roll = 0, yaw = 0, breath = 0, sway = 0 } = o;
    const { neck = [0, 0, 0], rise = 0, head = {}, jaw = 0, step = 0, cover = 0, wrists = 1, wings = null, tail = null, tailWeight = 1 } = o;
    rig.body({ forward, pitch: STANCE_PITCH + pitch + breath * 0.025, lift: STANCE_LIFT + lift + breath * 0.012, side: sway * 0.025, roll: roll - sway * 0.03, yaw: yaw + sway * 0.02 });
    // breathing in lifts the chest
    rig.back({ pitch: breath * 0.04 });
    rig.step("L", HIND_FORWARD);
    rig.step("R", HIND_FORWARD);
    // the tail lies on the ground in a loose curve around the right side; the idle's sway shifts its middle
    rig.tailAlong(TAIL_PATH.map(([x, y, z], i) => V(x + (i > 1 && i < 5 ? sway * 0.015 : 0), y, z)));
    if (tail) rig.tailAlong(tail, tailWeight);
    rig.neckTo(STANCE_SKULL.clone().add(V(...neck)), { rise: 0.38 + rise, arrive: 0.17 });
    rig.head({ pitch: STANCE_HEAD_PITCH + (head.pitch || 0), yaw: head.yaw || 0, roll: head.roll || 0 });
    // at 0 the lips still pull back from the teeth; -0.14 clamps the jaws shut
    rig.jaw(0.19 - 0.8 * jaw);
    for (const [side, s] of SIDES) {
        if (wings) rig.wing(side, wings);
        const at = STANCE_WRIST(s);
        at.y += 0.28 * step * (1 - step) + 0.02 * step + 0.13 * cover;
        at.z += 0.24 * step * step * (3 - 2 * step) + 0.1 * cover * cover;
        at.x -= s * 0.07 * cover * cover;
        rig.wingFoot(side, at, wrists);
    }
}

/** A head shake that dies away: the worry of a bite, or a stunned shake. Turns the upper neck and head by `size` at time `t`. */
function shake(rig, t, size, speed = 38) {
    if (!size) return;
    rig.bend(["Spine008", "Spine009", "SkullControl"], Z, size * Math.sin(t * speed));
    rig.bend(["Spine009", "SkullControl"], Y, 0.5 * size * Math.sin(t * speed + 1));
}

export const idle = {
    name: "idle",
    duration: 6,
    loop: true,
    pose(t, rig) {
        const turn = (t / 6) * Math.PI * 2;
        // three slow breaths per loop
        const breath = 0.5 - 0.5 * Math.cos(turn * 3 + 0.24 * Math.sin(turn));
        const follow = 0.5 - 0.5 * Math.cos(turn * 3 - 0.5 + 0.24 * Math.sin(turn));
        const sway = Math.sin(turn);
        // the head watches: a slow glance to one side and the other, held a moment each time
        const glance = keys(t, [[0.45, 0], [0.95, 0.9], [2.15, 1], [2.9, -0.8], [4.05, -0.72], [5.15, 0]]);
        const track = keys(t, [[0.62, 0], [1.27, 1], [2.34, 1], [3.15, -0.78], [4.31, -0.7], [5.45, 0]]);
        const focus = keys(t, [[0, 0], [1.45, 0.35], [2.55, 0.15], [3.7, 1], [4.6, 0.9], [6, 0]]);
        stand(rig, {
            forward: -0.04,
            breath,
            sway,
            neck: [0.065 * track, -0.02 - 0.025 * focus - 0.012 * follow, -0.018 - 0.02 * track * track],
            rise: -0.045 * focus,
            head: { yaw: 0.34 * glance, pitch: -0.21 - 0.1 * focus - 0.035 * follow, roll: -0.08 * track },
            jaw: 0.11 + 0.07 * follow + 0.05 * focus,
        });
        rig.tail({ wave: turn * 2 - 0.4, waveSize: 0.06 });
    },
};

/** Coiled to bite, until the defender answers: drawn back, head low and glaring, swaying like a snake. Loops; bite and biteBlocked take over from it. */
export const rear = {
    name: "rear",
    duration: 2,
    loop: true,
    pose(t, rig) {
        const s = Math.sin((t / 2) * Math.PI * 2);
        const c = Math.cos((t / 2) * Math.PI * 2);
        stand(rig, {
            forward: -0.1,
            pitch: 0.12,
            breath: 0.7,
            neck: [0.055 * s, -0.04, -0.07],
            rise: 0.025,
            head: { pitch: -0.28, yaw: -0.13 * s, roll: 0.09 * s },
            jaw: 0.58 + 0.08 * c,
            sway: 0.4 * s,
        });
        rig.tail({ sway: -0.06 * s, wave: (t / 2) * Math.PI * 2, waveSize: 0.08 });
    },
};

/** When a bite's jaws reach the dwarf (or his shield), in seconds into the clip; the board makes him react then. */
export const BITE_CONTACT = 0.45;
/** When the jaws let go of a bitten dwarf after the thrash; the board throws him back then. */
export const BITE_RELEASE = 1.0;

/**
 * The bite: the jaws gape while it coils back (to 0.22 s), it strikes with them wide, the
 * front claws stepping forward as the neck shoots out, and they snap shut on the dwarf's
 * shoulder at BITE_CONTACT. Then it thrashes like an alligator, rolling its head about its
 * neck twice each way, lets go and settles back into the stance.
 * A blocked bite snaps shut on the shield instead and recoils, shaking its head, stunned.
 */
function bitePose(t, rig, blocked) {
    const coil = keys(t, [[0, 0], [0.16, 1], [0.41, 0]]);
    const lunge = blocked ? keys(t, [[0.14, 0], [BITE_CONTACT, 1], [0.73, 0]]) : keys(t, [[0.14, 0], [BITE_CONTACT, 1], [1.0, 0.9], [1.4, 0]]);
    const recoil = blocked ? keys(t, [[BITE_CONTACT, 0], [0.73, 1], [1.3, 0]]) : 0;
    const open = blocked
        ? keys(t, [[0, 0], [0.2, 1], [0.36, 1], [0.48, -0.14], [0.7, 0.5], [1.3, 0]])
        : keys(t, [[0, 0], [0.2, 1], [0.36, 1], [0.48, -0.14], [1.0, -0.14], [1.14, 0.45], [1.4, 0]]);
    // the thrash: two rolls each way, the first the hardest
    const thrash = blocked ? 0 : Math.sin(((t - 0.5) / 0.24) * Math.PI * 2) * keys(t, [[0.48, 0], [0.54, 1], [0.8, 0.8], [0.98, 0]]);
    stand(rig, {
        forward: -0.1 * coil + 0.135 * lunge - 0.1 * recoil,
        pitch: 0.12 * coil - 0.14 * lunge + 0.12 * recoil,
        roll: -0.05 * thrash,
        breath: 0.7 * coil,
        step: lunge,
        // drawn back, the neck coils; striking, it shoots forward and the head comes down onto the shoulder
        neck: [0, 0.03 * coil - 0.11 * lunge + 0.04 * recoil, -0.045 * coil + 0.43 * lunge - 0.04 * recoil],
        head: { pitch: 0.1 * coil - 0.3 * lunge + 0.35 * recoil, roll: 0.12 * recoil },
        jaw: open,
    });
    // the mouth finds the dwarf (a blocked one only gets as far as his shield)
    rig.reach(BITE_AT.clone().setX(rig.mid), lunge * (blocked ? 0.78 : 1));
    if (blocked) shake(rig, t, 0.1 * keys(t, [[0.5, 0], [0.6, 1], [0.95, 0]]), 30);
    else rig.twistHead(0.45 * thrash);
    rig.tail({ sway: 0.08 * lunge - 0.06 * recoil + 0.05 * thrash });
}

export const bite = { name: "bite", duration: 1.4, loop: false, pose: (t, rig) => bitePose(t, rig, false) };
export const biteBlocked = { name: "biteBlocked", duration: 1.3, loop: false, pose: (t, rig) => bitePose(t, rig, true) };

/** A bite that follows the rear skips the clip's own wind-up (its first BITE_FROM_REAR seconds). */
export const BITE_FROM_REAR = 0.22;

/** Drawing breath for fire, until the dwarves answer: drawn back, chest swelling, head high, jaws parted. Loops; breathe takes over. */
export const inhale = {
    name: "inhale",
    duration: 1.6,
    loop: true,
    pose(t, rig) {
        const s = Math.sin((t / 1.6) * Math.PI * 2);
        stand(rig, {
            forward: -0.08,
            pitch: 0.14,
            breath: 0.6 + 0.4 * s,
            neck: [0, 0.06 + 0.02 * s, 0.02],
            rise: 0.08,
            head: { pitch: 0.28 + 0.04 * s },
            jaw: 0.22 + 0.06 * s,
        });
        rig.tail({ wave: (t / 1.6) * Math.PI * 2, waveSize: 0.05 });
    },
};

/** A breath of fire after an inhale skips the clip's own quick draw (its first BREATHE_FROM_INHALE seconds). */
export const BREATHE_FROM_INHALE = 0.2;

/** Where each clip starts when it follows another, by "from>to": a bite after the rear, a breath after the inhale. */
export const CLIP_START_AFTER = { "rear>bite": BITE_FROM_REAR, "rear>biteBlocked": BITE_FROM_REAR, "inhale>breathe": BREATHE_FROM_INHALE };

/**
 * Breathing fire: a quick draw back (skipped after an inhale), then the neck thrusts forward
 * and down with the jaws wide (by 0.44 s; the flames start at 0.35 s and follow the mouth). It holds there while the
 * fire pours out, sweeping its head a little, and settles back.
 */
export const breathe = {
    name: "breathe",
    duration: 1.6,
    loop: false,
    pose(t, rig) {
        const draw = keys(t, [[0, 0], [0.15, 1], [0.39, 0]]);
        const thrust = keys(t, [[0.12, 0], [0.46, 1], [1.2, 1], [1.6, 0]]);
        const sweep = Math.sin(((t - 0.36) / 0.84) * Math.PI) * keys(t, [[0.36, 0], [0.5, 1], [1.1, 1], [1.2, 0]]);
        // the thrust brings the head low and forward, the jaws aimed down the line of fire
        stand(rig, {
            forward: -0.08 * draw + 0.11 * thrust,
            pitch: 0.14 * draw - 0.12 * thrust,
            step: thrust,
            breath: 0.8 * draw,
            neck: [0.035 * sweep, 0.06 * draw - 0.17 * thrust, 0.02 * draw + 0.18 * thrust],
            rise: -0.07 * thrust,
            head: { pitch: 0.28 * draw - 0.5 * thrust, yaw: 0.065 * sweep },
            jaw: keys(t, [[0, 0.25], [0.4, 1], [1.2, 1], [1.45, 0]]),
        });
        rig.tail({ sway: 0.04 * draw - 0.06 * thrust });
    },
};

/**
 * Rearing up to roar, by `up` (0 the stance .. 1 fully up): chest high, head thrown back,
 * wings raised in a V. `jaw` opens the jaws; `more` adds to the stance's offsets.
 */
function roaring(rig, up, jaw, more = {}) {
    const { spread = up, ...body } = more;
    stand(rig, {
        forward: -0.06 * up,
        pitch: 0.12 * up,
        lift: 0.02 * up,
        breath: up,
        neck: [0, 0.1 * up, 0.02 * up],
        rise: 0.05 * up,
        head: { pitch: 0.5 * up },
        jaw,
        wrists: 1 - spread,
        wings: { raise: -0.65, sweep: 0.16 * spread + 0.24 * Math.sin(Math.PI * spread), spread: 0.3 * spread },
        ...body,
    });
}

/** A roar: it rears up off its wrists, raising its wings, throws its head back with the jaws wide and shakes it, then drops back onto its wrists. */
export const roar = {
    name: "roar",
    duration: 1.6,
    loop: false,
    pose(t, rig) {
        const up = keys(t, [[0, 0], [0.4, 1], [1.05, 0.92], [1.5, 0]]);
        const spread = keys(t, [[0, 0], [0.56, 1], [1.02, 0.96], [1.6, 0]]);
        roaring(rig, up, keys(t, [[0.1, 0], [0.38, 1], [1.08, 0.94], [1.36, 0]]), { spread });
        shake(rig, t, 0.045 * keys(t, [[0.4, 0], [0.55, 1], [0.9, 0.7], [1.1, 0]]), 22);
        rig.tail({ sway: 0.08 * spread });
    },
};

/** Recoiling from a wound: a jolt back with the head thrown up and aside, a shudder, then settling. */
export const hurt = {
    name: "hurt",
    duration: 0.7,
    loop: false,
    pose(t, rig) {
        const hit = keys(t, [[0, 0], [0.14, 1], [0.27, 0.8], [0.7, 0]]);
        stand(rig, {
            forward: -0.1 * hit,
            pitch: 0.1 * hit,
            neck: [0.05 * hit, 0.03 * hit, -0.02 * hit],
            head: { pitch: 0.45 * hit, yaw: 0.25 * hit, roll: -0.3 * hit },
            jaw: 0.7 * hit,
        });
        shake(rig, t, 0.07 * keys(t, [[0.08, 0], [0.12, 1], [0.45, 0]]), 34);
        rig.tail({ sway: 0.1 * hit });
    },
};

/** How long the dragon's death takes, in seconds, and when its body hits the ground (the board raises dust then). */
export const FALL_TIME = 3.4;
export const FALL_IMPACT = 2.05;

/** Where the tail lies once the dragon has fallen, in its upright frame (see fallOver): along its left side, which becomes the ground. */
const DEAD_TAIL = [V(0.03, 0.48, -0.8), V(0.24, 0.43, -1.0), V(0.35, 0.26, -0.93), V(0.38, 0.14, -0.59)];

/**
 * The death: it rears up and roars one last time (to 1.2 s), the roar falters and its
 * wings sag, then it topples onto its left side (FALL_IMPACT), bounces once and lies still:
 * the head on the ground, jaws slack, the right wing folded loosely over its flank, the tail
 * lying behind it.
 */
export const fall = {
    name: "fall",
    duration: FALL_TIME,
    loop: false,
    pose(t, rig) {
        const up = keys(t, [[0, 0], [0.4, 1], [1.05, 0.92], [1.5, 0]]);
        // the head drops as the roar gives out, and the body goes slack as it falls
        const sag = keys(t, [[1.1, 0], [1.6, 1]]);
        const limp = keys(t, [[1.35, 0], [2.1, 1]]);
        // it falls with growing speed, like under gravity, and bounces once
        const drop = Math.min(1, Math.max(0, (t - 1.35) / (FALL_IMPACT - 1.35)));
        const down = drop * drop;
        const impact = Math.max(0, t - FALL_IMPACT);
        const bounce = 0.08 * Math.sin(Math.PI * Math.min(1, impact / 0.3));
        const settle = Math.exp(-5 * impact) * Math.sin(impact * 14);
        roaring(rig, up, keys(t, [[0, 0], [0.35, 1], [1.15, 1], [1.5, 0.6], [2.2, 0.35]]), {
            spread: keys(t, [[0, 0], [0.56, 1], [1.02, 0.96], [1.6, 0]]),
            // the head and tail come to lie on the ground as the body tips over onto its left
            // side, which becomes the ground: they go there only as fast as it falls
            neck: [0.13 * down, 0.1 * up - 0.12 * sag - 0.65 * down + 0.07 * settle, 0.02 * up + 0.46 * down],
            rise: 0.05 * up - 0.3 * limp,
            head: { pitch: 0.5 * up - 0.3 * sag + 0.1 * limp - 0.15 * settle, roll: 0.2 * limp },
            tail: DEAD_TAIL,
            tailWeight: keys(t, [[1.78, 0], [2.36, 1]]),
        });
        const slack = keys(t, [[1.6, 0], [2.15, 1]]) - 0.2 * settle;
        rig.bend(["ArmR"], X, -0.26 * slack);
        rig.tail({ lift: 0.18 * Math.sin(Math.PI * keys(t, [[1.5, 0], [2.27, 1]])) });
        shake(rig, t, 0.045 * keys(t, [[0.45, 0], [0.55, 1], [1.05, 1], [1.15, 0]]), 22);
        rig.plant = 1 - 0.35 * keys(t, [[1.47, 0], [1.94, 1]]);
        // it comes to lie on its folded left wing
        rig.fallOver(1.45 * down - bounce, 0.745, -0.75 * keys(t, [[1.35, 0], [FALL_IMPACT, 1]]));
    },
};

/** How long after the guard starts its wings are closed. */
export const GUARD_COVERED = 0.32;

export const guard = {
    name: "guard",
    duration: 1.4,
    loop: false,
    pose(t, rig) {
        const cover = keys(t, [[0, 0], [GUARD_COVERED, 1], [0.92, 1], [1.36, 0]]);
        const lurch = keys(t, [[0, 0], [0.2, 1], [0.5, 0.6], [1.25, 0]]);
        // the head stays tucked until the wings have opened again
        const tuck = keys(t, [[0, 0], [0.28, 1], [0.98, 1], [1.36, 0]]);
        stand(rig, {
            forward: -0.1 * lurch,
            pitch: 0.1 * lurch - 0.05 * cover,
            neck: [0, 0.025 * lurch - 0.12 * tuck, -0.08 * tuck],
            rise: -0.08 * tuck,
            head: { pitch: 0.14 * lurch * (1 - tuck) - 0.46 * tuck, roll: 0.14 * cover },
            jaw: 0.3 * lurch,
            cover,
        });
        rig.tail({ sway: 0.1 * cover });
    },
};

/** One frame of flight at time t of the wing beat: wings beating, legs hanging, neck stretched forward. */
function flyPose(t, rig) {
    const phase = (t / 0.5) * Math.PI * 2;
    const beat = Math.sin(phase);
    rig.plant = 0;
    rig.body({ pitch: -0.05 + beat * 0.04, lift: -0.03 * Math.cos(phase) });
    rig.neckTo(V(0, 0.3 - 0.03 * beat, 0.55), { rise: 0.15, arrive: 0.17 });
    rig.head({ pitch: -0.2 + 0.05 * beat });
    rig.jaw(0.1);
    for (const [side] of SIDES) rig.wing(side, { raise: 0.45 * beat - 0.65, twist: 0.25 * Math.cos(phase), spread: 0.3 });
    stretchTail(rig);
    rig.tail({ lift: -0.05 * beat, wave: phase, waveSize: 0.08 });
}

/** In the air the tail streams out straight behind (`weight` blends from the current pose). */
function stretchTail(rig, weight = 1) {
    rig.tailAlong([V(rig.mid, 0.6, -1.3), V(rig.mid, 0.58, -2.4)], weight);
}

/** Flying: wings spread and beating, legs hanging. Loops once per wing beat. */
export const fly = { name: "fly", duration: 0.5, loop: true, airborne: true, pose: flyPose };

/**
 * Taking off: a crouch, then the wrists push off the ground while the wings unfold, rise
 * and give one strong downstroke into the flight's wing beat (which it hands over to at
 * its start). The hind feet leave the ground last.
 */
export const takeoff = {
    name: "takeoff",
    duration: 0.5,
    loop: false,
    airborne: true,
    pose(t, rig) {
        const crouch = keys(t, [[0, 0], [0.12, 1], [0.22, 0]]);
        const open = keys(t, [[0.04, 0], [0.48, 1]]);
        const extend = keys(t, [[0.16, 0], [0.5, 1]]);
        stand(rig, {
            lift: -0.06 * crouch - 0.03 * extend,
            pitch: 0.11 * open - (STANCE_PITCH + 0.16) * extend,
            neck: [0, -0.32 * extend, 0.495 * extend],
            rise: -0.23 * extend,
            head: { pitch: -0.04 * extend },
            jaw: 0.1125 * extend,
            wrists: 1 - open,
            wings: { raise: -0.65, sweep: 0.2 * Math.sin(Math.PI * open), spread: 0.3 * open, twist: 0.25 * extend },
        });
        rig.plant = 1 - keys(t, [[0.18, 0], [0.34, 1]]);
        stretchTail(rig, keys(t, [[0, 0], [0.5, 1]]));
        rig.tail({ wave: 0, waveSize: 0.08 * extend });
    },
};

/**
 * Landing: the wings flare up and forward to brake, the wrists reach down for the ground and
 * fold back into front legs, and the body sinks into a small crouch as the feet touch down.
 */
export const land = {
    name: "land",
    duration: 0.5,
    loop: false,
    airborne: true,
    pose(t, rig) {
        const down = keys(t, [[0.03, 0], [0.46, 1]]);
        const flare = keys(t, [[0, 0], [0.3, 1]]);
        stand(rig, {
            lift: -0.03 * (1 - flare) - 0.05 * keys(t, [[0.3, 0], [0.42, 1], [0.5, 0]]),
            pitch: (-0.05 - STANCE_PITCH) * (1 - flare) + 0.11 * (flare - down),
            neck: [0, -0.32 * (1 - flare), 0.495 * (1 - flare)],
            rise: -0.23 * (1 - flare),
            head: { pitch: -0.04 * (1 - flare) },
            jaw: 0.1125 * (1 - flare),
            wrists: down,
            wings: { raise: keys(t, [[0, -0.65], [0.15, -0.22], [0.34, -0.65]]), sweep: 0.38 * Math.sin(Math.PI * down), spread: 0.3 * (1 - down), twist: 0.25 * (1 - flare) },
        });
        rig.plant = keys(t, [[0.25, 0], [0.45, 1]]);
        stretchTail(rig, keys(t, [[0, 1], [0.5, 0]]));
        rig.tail({ wave: 0, waveSize: 0.08 * (1 - down) });
    },
};

export const DRAGON_CLIPS = [idle, rear, bite, biteBlocked, inhale, breathe, roar, hurt, fall, guard, takeoff, fly, land];
