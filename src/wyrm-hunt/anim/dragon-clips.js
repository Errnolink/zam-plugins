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
const STANCE_LIFT = -0.07;
/** How far forward of the model's own pose the hind feet stand: a little ahead of the hips, the legs folded with the hocks pointing back. */
const HIND_FORWARD = V(0, 0, 0.12);
/** Where a wrist claw stands in the stance, on side `s` (1 left, -1 right): ahead of the chest, so the forearm slants up and back like a front leg. */
const STANCE_WRIST = (s) => V(s * 0.28, 0.185, 0.55);
/** Where the head's pivot is held in the stance, from the base of the neck: high on a tall neck, curved like a goose's. */
const STANCE_SKULL = V(0, 0.64, 0.1);
/** The head looks straight ahead, only a little down. */
const STANCE_HEAD_PITCH = -0.1;
/**
 * The path the tail lies along in the stance (model frame): down from the hips to the
 * ground behind the right hind foot, around the back corner of the hex and a little way
 * forward along the right side, where the tip curls up.
 */
const TAIL_PATH = [
    [-0.02, 0.36, -0.74],
    [-0.2, 0.14, -0.8],
    [-0.48, 0.13, -0.7],
    [-0.66, 0.13, -0.42],
    [-0.66, 0.16, -0.12],
    [-0.5, 0.3, -0.02],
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
    const { neck = [0, 0, 0], rise = 0, head = {}, jaw = 0, step = 0, wrists = 1, wings = null, tail = null, tailWeight = 1 } = o;
    rig.body({ forward, pitch: STANCE_PITCH + pitch + breath * 0.025, lift: STANCE_LIFT + lift + breath * 0.012, side: sway * 0.025, roll: roll - sway * 0.03, yaw: yaw + sway * 0.02 });
    // breathing in lifts the chest
    rig.back({ pitch: breath * 0.04 });
    rig.step("L", HIND_FORWARD);
    rig.step("R", HIND_FORWARD);
    // the tail lies on the ground in a loose curve around the right side; the idle's sway shifts its middle
    rig.tailAlong(TAIL_PATH.map(([x, y, z], i) => V(x + (i > 1 && i < 5 ? sway * 0.03 : 0), y, z)));
    if (tail) rig.tailAlong(tail, tailWeight);
    rig.neckTo(STANCE_SKULL.clone().add(V(...neck)), { rise: 0.45 + rise, arrive: 0.2 });
    rig.head({ pitch: STANCE_HEAD_PITCH + (head.pitch || 0), yaw: head.yaw || 0, roll: head.roll || 0 });
    // at 0 the lips still pull back from the teeth; -0.14 clamps the jaws shut
    rig.jaw(0.19 - 0.8 * jaw);
    for (const [side, s] of SIDES) {
        if (wings) rig.wing(side, wings);
        const at = STANCE_WRIST(s).add(V(0, 0.35 * step * (1 - step) + 0.02 * step, 0.18 * step));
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
        const breath = 0.5 - 0.5 * Math.cos(turn * 3);
        const sway = Math.sin(turn);
        // the head watches: a slow glance to one side and the other, held a moment each time
        const glance = keys(t, [[0.4, 0], [1.1, 1], [2.3, 1], [3.1, -0.7], [4.4, -0.7], [5.3, 0]]);
        stand(rig, {
            breath,
            sway,
            neck: [0.04 * glance, 0.015 * breath, -0.02 * Math.abs(glance)],
            head: { yaw: 0.26 * glance, pitch: 0.04 * breath, roll: -0.06 * glance },
            jaw: 0.05 * breath,
        });
        rig.tail({ wave: turn * 2, waveSize: 0.05 });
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
            neck: [0.05 * s, 0.06, -0.16],
            rise: 0.05,
            head: { pitch: -0.12, yaw: -0.1 * s, roll: 0.08 * s },
            jaw: 0.5 + 0.06 * c,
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
    const coil = keys(t, [[0, 0], [0.22, 1], [0.36, 0]]);
    const lunge = blocked ? keys(t, [[0.22, 0], [BITE_CONTACT, 1], [0.62, 0]]) : keys(t, [[0.22, 0], [BITE_CONTACT, 1], [1.0, 0.9], [1.4, 0]]);
    const recoil = blocked ? keys(t, [[BITE_CONTACT, 0], [0.62, 1], [1.3, 0]]) : 0;
    const open = blocked
        ? keys(t, [[0, 0], [0.18, 1], [0.41, 1], [0.47, -0.14], [0.66, 0.5], [1.3, 0]])
        : keys(t, [[0, 0], [0.18, 1], [0.41, 1], [0.47, -0.14], [1.0, -0.14], [1.1, 0.45], [1.4, 0]]);
    // the thrash: two rolls each way, the first the hardest
    const thrash = blocked ? 0 : Math.sin(((t - 0.5) / 0.24) * Math.PI * 2) * keys(t, [[0.48, 0], [0.54, 1], [0.8, 0.8], [0.98, 0]]);
    stand(rig, {
        forward: -0.1 * coil + 0.24 * lunge - 0.12 * recoil,
        pitch: 0.12 * coil - 0.14 * lunge + 0.14 * recoil,
        roll: -0.05 * thrash,
        breath: 0.7 * coil,
        step: lunge * (blocked ? 0.7 : 1),
        // drawn back, the neck coils; striking, it shoots forward and the head comes down onto the shoulder
        neck: [0, 0.06 * coil - 0.06 * lunge + 0.08 * recoil, -0.16 * coil + 0.3 * lunge - 0.12 * recoil],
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
            neck: [0, 0.1 + 0.02 * s, -0.14],
            rise: 0.08,
            head: { pitch: 0.28 + 0.04 * s },
            jaw: 0.22 + 0.06 * s,
        });
        rig.back({ pitch: 0.05 * s });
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
        const draw = keys(t, [[0, 0], [0.18, 1], [0.32, 0]]);
        const thrust = keys(t, [[0.16, 0], [0.44, 1], [1.2, 1], [1.6, 0]]);
        const sweep = Math.sin(((t - 0.36) / 0.84) * Math.PI) * keys(t, [[0.36, 0], [0.5, 1], [1.1, 1], [1.2, 0]]);
        // the thrust brings the head low and forward, the jaws aimed down the line of fire
        stand(rig, {
            forward: -0.08 * draw + 0.18 * thrust,
            pitch: 0.14 * draw - 0.16 * thrust,
            breath: 0.8 * draw,
            neck: [0.04 * sweep, 0.1 * draw - 0.3 * thrust, -0.14 * draw + 0.34 * thrust],
            rise: -0.2 * thrust,
            head: { pitch: 0.28 * draw - 0.42 * thrust, yaw: 0.08 * sweep },
            jaw: keys(t, [[0, 0.25], [0.4, 1], [1.2, 1], [1.45, 0]]),
        });
        rig.tail({ sway: -0.06 * thrust });
    },
};

/**
 * Where the fingers of a raised wing point, finger 1 to 4: fanned in order from forward and
 * up (next to the forearm, which reaches forward and down to the wrist) round to back
 * (next to the skin that runs to the body), so no finger's skin crosses another's.
 */
const RAISED_FINGERS = [
    [0.5, 0.8, 0.35],
    [0.45, 1, 0.05],
    [0.35, 1, -0.3],
    [0.25, 0.7, -0.7],
];

/**
 * The roar's wings, by `weight` from the stance: the wrists come off the ground and the
 * wings rise in a V behind the head, fanned open. On the way the folded fingers first draw
 * together along the forearm, keeping their order, then fan out into the raised wing, so
 * they never sweep through each other or the arm.
 */
function raiseWings(rig, weight) {
    if (weight <= 0) return;
    for (const [side, s] of SIDES) {
        const fingers = (i) => {
            if (weight < 0.4) return rig.foldedFinger(side, i, 1 - 0.5 * (weight / 0.4));
            return rig.foldedFinger(side, i, 0.5).lerp(V(s * RAISED_FINGERS[i][0], RAISED_FINGERS[i][1], RAISED_FINGERS[i][2]).normalize(), (weight - 0.4) / 0.6);
        };
        rig.placeWing(side, V(s * 0.55, 0.75, 0.5), {
            fingers,
            // the skin from the elbow to the body runs down the flank, behind the arm
            edge: rig.foldedEdge(side),
            elbow: V(s * 0.7, 0.7, -0.2),
            weight,
            fingerWeight: 1,
        });
    }
}

/**
 * Rearing up to roar, by `up` (0 the stance .. 1 fully up): chest high, head thrown back,
 * wings raised in a V. `jaw` opens the jaws; `more` adds to the stance's offsets.
 */
function roaring(rig, up, jaw, more = {}) {
    stand(rig, { forward: -0.06 * up, pitch: 0.12 * up, lift: 0.02 * up, breath: up, neck: [0, 0.06 * up, 0.02 * up], rise: 0.05 * up, head: { pitch: 0.5 * up }, jaw, ...more });
    raiseWings(rig, up);
}

/** A roar: it rears up off its wrists, raising its wings, throws its head back with the jaws wide and shakes it, then drops back onto its wrists. */
export const roar = {
    name: "roar",
    duration: 1.6,
    loop: false,
    pose(t, rig) {
        const up = keys(t, [[0, 0], [0.35, 1], [1.15, 1], [1.5, 0]]);
        roaring(rig, up, keys(t, [[0, 0], [0.3, 1], [1.15, 1], [1.4, 0]]));
        shake(rig, t, 0.08 * keys(t, [[0.4, 0], [0.5, 1], [1.0, 1], [1.1, 0]]), 26);
        rig.tail({ sway: 0.08 * up });
    },
};

/** Recoiling from a wound: a jolt back with the head thrown up and aside, a shudder, then settling. */
export const hurt = {
    name: "hurt",
    duration: 0.7,
    loop: false,
    pose(t, rig) {
        const hit = keys(t, [[0, 0], [0.08, 1], [0.25, 0.8], [0.7, 0]]);
        stand(rig, {
            forward: -0.1 * hit,
            pitch: 0.1 * hit,
            neck: [0.05 * hit, 0.06 * hit, -0.12 * hit],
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
const DEAD_TAIL = [V(0.1, 0.4, -0.8), V(0.35, 0.3, -1.0), V(0.42, 0.0, -0.9), V(0.42, -0.3, -0.6)];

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
        const up = keys(t, [[0, 0], [0.4, 1], [1.15, 1], [1.6, 0.35], [2.0, 0]]);
        // the head drops as the roar gives out, and the body goes slack as it falls
        const sag = keys(t, [[1.1, 0], [1.6, 1]]);
        const limp = keys(t, [[1.35, 0], [2.1, 1]]);
        // it falls with growing speed, like under gravity, and bounces once
        const drop = Math.min(1, Math.max(0, (t - 1.35) / (FALL_IMPACT - 1.35)));
        const down = drop * drop;
        const bounce = 0.08 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - FALL_IMPACT) / 0.3)));
        roaring(rig, up, keys(t, [[0, 0], [0.35, 1], [1.15, 1], [1.5, 0.6], [2.2, 0.35]]), {
            pitch: 0.12 * up - 0.17 * limp,
            lift: 0.02 * up - 0.1 * limp,
            roll: 0.06 * sag * (1 - limp),
            // the head and tail come to lie on the ground as the body tips over onto its left
            // side, which becomes the ground: they go there only as fast as it falls
            neck: [0.3 * down, 0.06 * up - 0.12 * sag - 0.77 * down, 0.02 * up + 0.3 * down],
            rise: 0.05 * up - 0.3 * limp,
            head: { pitch: 0.5 * up - 0.3 * sag + 0.1 * limp, roll: 0.2 * limp },
            tail: DEAD_TAIL,
            tailWeight: down,
        });
        shake(rig, t, 0.1 * keys(t, [[0.45, 0], [0.55, 1], [1.05, 1], [1.15, 0]]), 26);
        // the right wing, on top once it has fallen, comes loose and drapes back over its back
        rig.placeWing("R", V(-0.12, 0.95, 0.3), {
            fingers: (i) => V(0.06 * i, 0.12 + 0.04 * i, -1),
            edge: V(-0.2, 0.8, -0.4),
            elbow: V(-0.6, 1, -0.1),
            weight: limp,
        });
        rig.plant = 1 - keys(t, [[1.35, 0], [1.8, 1]]);
        // it comes to lie on its folded left wing
        rig.fallOver(1.45 * down - bounce, 0.7, -0.75 * keys(t, [[1.35, 0], [FALL_IMPACT, 1]]));
    },
};

/** How long after the guard starts its wings are closed. */
export const GUARD_COVERED = 0.32;

/**
 * Guarding: the dragon lurches back first, rearing, then tucks its head down and folds its
 * wings across its front like a cloak, the right wing over the left, so the blow meets
 * membrane instead of face (covered by GUARD_COVERED). It opens up again from 0.92 s. The
 * wrists meet in front of the chest, the right one just over the left, the elbows out to the
 * sides, and the fingers hang down and out, so the membranes overlap without passing through
 * each other.
 */
export const guard = {
    name: "guard",
    duration: 1.4,
    loop: false,
    pose(t, rig) {
        const cover = keys(t, [[0.12, 0], [GUARD_COVERED, 1], [0.92, 1], [1.32, 0]]);
        // the fingers drop once the wrists are up, and fold back once the wrists have swung out again
        const drape = keys(t, [[0.2, 0], [0.36, 1], [0.94, 1], [1.12, 0]]);
        // first a startled lurch back, rearing, before the wings come up
        const lurch = keys(t, [[0, 0], [0.14, 1], [0.5, 0.6], [1.0, 0]]);
        // the head stays tucked until the wings have opened again
        const tuck = keys(t, [[0.1, 0], [0.27, 1], [1.07, 1], [1.32, 0]]);
        stand(rig, {
            forward: -0.25 * lurch,
            pitch: 0.2 * lurch + 0.12 * cover,
            // the tall neck folds down, so the head hides behind the closed wings
            neck: [0, 0.08 * lurch - 0.4 * tuck, -0.06 * lurch - 0.22 * tuck],
            rise: -0.2 * tuck,
            head: { pitch: 0.3 * lurch * (1 - tuck) - 0.6 * tuck },
            jaw: 0.3 * lurch,
        });
        const m = rig.mid;
        // the wrists swing out and up around the head, meet in front of it (the right one over
        // the left, which lies closer to the chest), and swing out again on the way down
        const wrists = {
            L: [STANCE_WRIST(1).toArray(), [m + 0.55, 1.45, 0.8], [m + 0.04, 1.38, 0.66]],
            R: [STANCE_WRIST(-1).toArray(), [m - 0.55, 1.45, 0.95], [m + 0.1, 1.44, 0.98]],
        };
        for (const [side, s] of SIDES) {
            const [down, out, closed] = wrists[side];
            const at = V(...keys(t, [[0.12, down], [0.22, out], [GUARD_COVERED, closed], [0.92, closed], [1.07, out], [1.14, out], [1.32, down]]));
            // the fingers swing from their folded stance to hanging down, and back
            const hang = (i) => V(s * (0.05 + i * 0.13), -0.6, 0.35 - i * 0.1).normalize();
            const fingers = (i) => rig.foldedFinger(side, i).lerp(hang(i), drape);
            const edge = rig.foldedEdge(side).lerp(V(m + s * 0.3, 0.7, 0.1), cover);
            // the elbows swing from above the shoulders out to the sides
            const elbow = rig.foldedElbow(side).lerp(V(s, 0.25, -0.1), cover);
            rig.placeWing(side, at, { fingers, edge, elbow });
        }
        rig.tail({ sway: 0.1 * cover });
    },
};

/** How long one wing beat takes in flight, in seconds: the fly clip is one beat. */
export const FLY_BEAT = 1;
/** Where in a beat (0..1, from the wings' top) the downstroke ends: they drive down hard in under half the beat and recover slowly. */
export const FLY_DOWN = 0.42;
/** How far each finger of a flying wing points back from the wing's span, finger 1 to 4: spread wide on the downstroke, and swept back together on the upstroke. */
const FLY_FAN_OPEN = [0.2, 0.62, 0.96, 1.3];
const FLY_FAN_SHUT = [0.95, 1.1, 1.25, 1.4];
/** The wings' span angle (see flightWing) at the top and the bottom of a beat. */
const FLY_TOP = 1.2;
const FLY_BOTTOM = -0.65;
/** The body in flight: level (pitch), the neck stretched out ahead to hold the head's pivot here (from the neck's base), the head looking ahead and a little down. */
const FLY_PITCH = -0.05;
const FLY_SKULL = V(0, 0.28, 0.58);
const FLY_RISE = 0.15;
const FLY_HEAD_PITCH = -0.15;

/**
 * Places a flying wing on side `side` (s: 1 left, -1 right) by where it is in its stroke:
 *   stroke  the angle of the wing's span above level: FLY_TOP high over the back, FLY_BOTTOM down below the belly
 *   reach   how far the arm stretches out: 1 straight, less bends the elbow and draws the wrist in
 *   sweep   swings the span forward
 *   fan     spreads the fingers: 1 wide .. 0 swept back together
 *   twist   tips the trailing edge down, feathering the wing; negative cups it to brake
 * The elbow points back and the skin's inner edge runs back along the flank. `weight` blends
 * from the current pose (the stance's folded wing), `fingerWeight` the fingers alone.
 */
function flightWing(rig, side, s, { stroke, reach = 1, sweep = 0, fan = 1, twist = 0 }, weight = 1, fingerWeight = weight) {
    const shoulder = rig.B["Arm" + side].getWorldPosition(new THREE.Vector3());
    const up = V(-s * Math.sin(stroke), Math.cos(stroke), 0);
    const out = V(s * Math.cos(stroke), Math.sin(stroke), 0).applyAxisAngle(up, -s * sweep);
    const back = V(0, 0, -1).addScaledVector(out, out.z).normalize();
    const chord = back.clone().multiplyScalar(Math.cos(twist)).addScaledVector(up, -Math.sin(twist));
    const fingers = (i) => {
        const a = FLY_FAN_SHUT[i] + (FLY_FAN_OPEN[i] - FLY_FAN_SHUT[i]) * fan;
        return out.clone().multiplyScalar(Math.cos(a)).addScaledVector(chord, Math.sin(a));
    };
    const elbow = out.clone().multiplyScalar(0.5).addScaledVector(back, 0.6).addScaledVector(up, 0.25);
    const edge = shoulder.clone().addScaledVector(out, 0.3).addScaledVector(back, 0.75);
    rig.placeWing(side, shoulder.addScaledVector(out, 1.42 * reach), { fingers, edge, elbow, weight, fingerWeight });
}

/**
 * The wings at phase p of a beat (0..1, from their top): a hard downstroke, spread wide and
 * swinging forward, then a slow upstroke, half folded and feathered. The downstroke
 * gathers speed and stops short at the bottom; the upstroke flicks up from there and
 * slows into the top.
 */
function flyStroke(p) {
    const down = p < FLY_DOWN;
    const u = down ? p / FLY_DOWN : (p - FLY_DOWN) / (1 - FLY_DOWN);
    return {
        stroke: down ? keys(u ** 1.5, [[0, FLY_TOP], [1, FLY_BOTTOM]]) : keys(1 - (1 - u) ** 1.5, [[0, FLY_BOTTOM], [1, FLY_TOP]]),
        reach: keys(p, [[FLY_DOWN, 1], [0.66, 0.7], [0.94, 1]]),
        sweep: keys(p, [[0, 0], [0.3, 0.25], [FLY_DOWN, 0.2], [0.66, -0.2], [1, 0]]),
        fan: keys(p, [[FLY_DOWN, 1], [0.62, 0.35], [0.92, 1]]),
        twist: keys(p, [[0, 0], [0.22, -0.15], [FLY_DOWN, 0], [0.62, 0.4], [0.92, 0.05], [1, 0]]),
    };
}

/** How the body heaves at phase p of a beat, -1 .. 1: it rises as the wings drive down and sinks as they recover. `lag` (part of a beat) delays it, for the parts that follow the body. */
function flyHeave(p, lag = 0) {
    return keys((p - lag + 1) % 1, [[0, -1], [0.47, 1], [1, -1]]);
}

/**
 * The stance's offsets (see stand) for flight at phase p of a beat: the body level and
 * heaving with the beat, the neck stretched out ahead and steadying the head against the
 * heave, the head looking ahead.
 */
function flyOffsets(p) {
    return {
        lift: 0.055 * flyHeave(p),
        pitch: FLY_PITCH - STANCE_PITCH + 0.03 * flyHeave(p, -0.08),
        neck: [0, FLY_SKULL.y - STANCE_SKULL.y - 0.035 * flyHeave(p, 0.08), FLY_SKULL.z - STANCE_SKULL.z],
        rise: FLY_RISE - 0.45,
        head: { pitch: FLY_HEAD_PITCH - STANCE_HEAD_PITCH },
    };
}

/** Draws the hind legs up under the body for flight, by `k` (0 hanging .. 1 tucked): the knees come forward and the feet fold back up beneath the thighs, claws ready. */
function tuckLegs(rig, k) {
    if (!k) return;
    for (const side of ["L", "R"]) {
        rig.bend(["Thigh" + side], X, -1.5 * k);
        rig.bend(["Shin" + side], X, 2.9 * k);
        rig.bend(["Foot" + side], X, 1.3 * k);
    }
}

/**
 * Turns the hind feet towards lying flat, as a planted foot does (`weight` 0 .. 1), so a
 * foot about to be planted, or just off the ground, eases into it or out of it instead of
 * snapping flat or out of flat in one frame.
 */
function flatFeet(rig, weight) {
    if (weight <= 0) return;
    for (const f of rig.feet) {
        const now = f.foot.getWorldQuaternion(new THREE.Quaternion());
        const spin = now.clone().slerp(f.q, weight).multiply(now.invert());
        if (spin.w < 0) spin.set(-spin.x, -spin.y, -spin.z, -spin.w);
        const half = Math.sqrt(Math.max(0, 1 - spin.w * spin.w));
        if (half < 1e-6) continue;
        rig.bend(["Foot" + f.side], V(spin.x / half, spin.y / half, spin.z / half), 2 * Math.acos(Math.min(1, spin.w)));
    }
}

/**
 * Crouching for a take-off or after a landing, by the stance's `lift` and `forward`: the
 * tail still lies along the stance's path on the ground, its first point following the
 * hips down, and the folded wings' skin still runs along the flanks.
 */
function flightCrouch(rig, lift, forward) {
    rig.tailAlong(TAIL_PATH.map(([x, y, z], i) => (i ? V(x, y, z) : V(x, y + lift, z + forward))));
    for (const [side, s] of SIDES) rig.placeWing(side, STANCE_WRIST(s), { fingers: (i) => rig.foldedFinger(side, i), edge: rig.foldedEdge(side).add(V(0, lift, 0)) });
}

/** In the air the tail streams out behind the hips, sagging a little (`weight` blends from the current pose). */
function stretchTail(rig, weight = 1) {
    const hips = rig.B.Spine001.getWorldPosition(new THREE.Vector3());
    rig.tailAlong([hips.clone().add(V(0, -0.03, -0.75)), hips.add(V(0, -0.1, -1.85))], weight);
}

/**
 * Flying, one beat per loop: the wings drive down from high over the back to well below
 * the belly, spread wide and swinging forward, then come up slowly, half folded and
 * feathered. The body heaves up on each downstroke and sinks on the upstroke; the neck
 * gives a little, so the head stays steady and keeps looking ahead, and the tail swings
 * against the body a moment behind it. The hind legs are tucked up.
 */
function flyPose(t, rig) {
    const p = t / FLY_BEAT;
    stand(rig, flyOffsets(p));
    for (const [side, s] of SIDES) flightWing(rig, side, s, flyStroke(p));
    rig.plant = 0;
    tuckLegs(rig, 1);
    stretchTail(rig);
    rig.tail({ lift: -0.08 * flyHeave(p, 0.14) });
}

export const fly = { name: "fly", duration: FLY_BEAT, loop: true, airborne: true, pose: flyPose };

/** How long the take-off takes, in seconds; it ends on the wings' top, where the fly clip's beat starts. */
export const TAKEOFF_TIME = 1.3;
/** When the take-off's hind legs have straightened and its feet leave the ground: the board starts lifting the dragon then. */
export const TAKEOFF_LAUNCH = 0.82;
/**
 * How deep the take-off crouches (the body's lift), how high the body is once the hind legs
 * have straightened (their feet only just on the ground), and how long the push from the one
 * to the other takes.
 */
const TAKEOFF_CROUCH = -0.17;
const TAKEOFF_REACH = -0.02;
const TAKEOFF_PUSH = 0.18;
/** How fast the body is rising as the feet leave the ground (units per second): the push speeds up evenly out of the crouch. The board's flight path rises from there at this speed. */
export const TAKEOFF_RISE = (2 * (TAKEOFF_REACH - TAKEOFF_CROUCH)) / TAKEOFF_PUSH;

/**
 * Taking off: it sinks deep onto its haunches, eyes on the way ahead, while its wrists come
 * off the ground and the wings unfurl and rise high over its back (by 0.5 s). It holds
 * there a moment, coiled, then drives the wings down in one huge stroke; on the
 * downstroke its hind legs straighten and push it off the ground, and the hind feet are
 * the last to leave (TAKEOFF_LAUNCH). The wings come up again half folded, the legs tuck
 * up and the tail streams out, into the flight's beat.
 */
export const takeoff = {
    name: "takeoff",
    duration: TAKEOFF_TIME,
    loop: false,
    airborne: true,
    pose(t, rig) {
        const cruise = flyOffsets(0);
        // into the crouch, then the push: evenly faster up out of it until the legs are
        // straight and the feet leave; in the air the body eases to the flight's heave
        const pushFrom = TAKEOFF_LAUNCH - TAKEOFF_PUSH;
        let lift;
        if (t < pushFrom) lift = TAKEOFF_CROUCH * keys(t, [[0.04, 0], [0.5, 0.93], [pushFrom, 1]]);
        else if (t < TAKEOFF_LAUNCH) lift = TAKEOFF_CROUCH + (TAKEOFF_REACH - TAKEOFF_CROUCH) * ((t - pushFrom) / TAKEOFF_PUSH) ** 2;
        else lift = TAKEOFF_REACH + (cruise.lift - TAKEOFF_REACH) * keys(t, [[TAKEOFF_LAUNCH, 0], [TAKEOFF_TIME, 1]]);
        const crouch = Math.max(0, lift / TAKEOFF_CROUCH);
        // from the launch, the body takes the flight's attitude
        const air = keys(t, [[TAKEOFF_LAUNCH - 0.08, 0], [TAKEOFF_TIME, 1]]);
        // it sits back onto its haunches, then lunges forward into the push
        const forward = keys(t, [[0, 0], [0.5, -0.06], [TAKEOFF_LAUNCH, 0.08], [TAKEOFF_TIME, 0]]);
        stand(rig, {
            lift,
            // the chest dips into the crouch, then rears as the wings go up and lunges forward with the downstroke
            pitch: keys(t, [[0, 0], [0.35, -0.15], [0.6, -0.12], [0.76, 0.04]]) * (1 - air) + cruise.pitch * air,
            forward,
            breath: keys(t, [[0.2, 0], [0.6, 1], [0.9, 0]]),
            // the neck draws down into the crouch, then reaches out ahead into the flight's
            neck: [0, -0.1 * crouch * (1 - air) + cruise.neck[1] * air, 0.04 * crouch * (1 - air) + cruise.neck[2] * air],
            rise: cruise.rise * air,
            head: { pitch: cruise.head.pitch * air },
            jaw: keys(t, [[0.55, 0], [0.75, 0.3], [1.1, 0]]),
        });
        // the wrists come off the ground and the wings unfurl high over the back, hold, then
        // drive down hard and come up again half folded to the top of the flight's beat
        const wings = {
            stroke: keys(t, [[0.12, 0.5], [0.32, 0.8], [0.52, 1.22], [0.64, 1.28], [0.93, -0.25], [TAKEOFF_TIME, FLY_TOP]]),
            reach: keys(t, [[0.12, 0.62], [0.3, 0.66], [0.52, 1], [0.93, 1], [1.12, 0.65], [TAKEOFF_TIME, 1]]),
            sweep: keys(t, [[0.64, 0], [0.85, 0.3], [0.93, 0.25], [1.12, -0.2], [TAKEOFF_TIME, 0]]),
            fan: keys(t, [[0.12, 0], [0.3, 0.1], [0.52, 1], [0.93, 1], [1.1, 0.35], [1.28, 1]]),
            twist: keys(t, [[0.12, 0.9], [0.32, 0.8], [0.52, 0], [0.64, 0], [0.8, -0.15], [0.93, 0], [1.1, 0.4], [1.28, 0.05], [TAKEOFF_TIME, 0]]),
        };
        const open = keys(t, [[0.1, 0], [0.32, 1]]);
        flightCrouch(rig, Math.min(0, lift), forward);
        for (const [side, s] of SIDES) flightWing(rig, side, s, wings, open);
        // the hind feet stay planted through the push and leave last, then tuck up
        rig.plant = keys(t, [[TAKEOFF_LAUNCH, 1], [1.0, 0]]);
        tuckLegs(rig, keys(t, [[1.0, 0], [TAKEOFF_TIME, 1]]));
        flatFeet(rig, keys(t, [[1.0, 1], [1.2, 0]]));
        stretchTail(rig, keys(t, [[0.65, 0], [TAKEOFF_TIME, 1]]));
        // the tail comes up off the ground, tense, as it crouches, and streams out once it is up
        rig.tail({ lift: 0.1 * crouch * (1 - air) - 0.08 * flyHeave(0, 0.14) * air });
    },
};

/** When the landing's hind feet touch the ground, in seconds into the clip: the board sets the dragon down then. */
export const LAND_TOUCHDOWN = 0.6;
/** How high the body is as the hind feet touch down, the legs straight and reaching for the ground (the body's lift), and how deep the crouch after it goes. */
const LAND_REACH = -0.03;
const LAND_CROUCH = -0.18;
/** How fast the body is still sinking as the feet touch down (units per second): the crouch takes it up, slowing evenly to a stop at its deepest. The board's flight path comes down at this speed. */
export const LAND_SINK = 1.5;
/** When the wrists slam down into the stance. */
const LAND_SLAM = 0.74;
/** How long the landing takes, and when it has settled enough for the next clip to take over (its last moments pass in the crossfade): the board holds back the dragon's next move until then. */
const LAND_TIME = 1.4;
export const LAND_SETTLED = 1.2;

/**
 * Landing: from the top of a wing beat it flares, rearing up with the wings swung forward
 * and cupped, and backs them down hard to brake while the hind legs reach down. The feet
 * hit the ground at LAND_TOUCHDOWN and the body sinks on into a deep crouch under its
 * weight; the chest pitches forward and the wrists slam down into the stance (LAND_SLAM).
 * The jolt runs on from the shoulders to the neck, the head and last the tail, and it
 * rises out of the crouch, overshooting a little, and settles.
 */
export const land = {
    name: "land",
    duration: LAND_TIME,
    loop: false,
    airborne: true,
    pose(t, rig) {
        const cruise = flyOffsets(0);
        // the legs reach down for the ground; the feet touch down with the body still sinking
        // at LAND_SINK, and the crouch slows it evenly to a stop at its deepest
        const depth = LAND_REACH - LAND_CROUCH;
        const absorb = (2 * depth) / LAND_SINK;
        const since = t - LAND_TOUCHDOWN;
        let lift;
        if (since < 0) lift = keys(t, [[0, cruise.lift], [0.45, LAND_REACH]]);
        else if (since < absorb) lift = LAND_REACH - LAND_SINK * since + ((LAND_SINK * LAND_SINK) / (4 * depth)) * since * since;
        else lift = keys(t, [[LAND_TOUCHDOWN + absorb, LAND_CROUCH], [1.15, 0]]);
        // the jolt of the wrists slamming down, felt a moment later further along the body
        const jolt = (lag) => keys(t, [[LAND_SLAM + lag - 0.04, 0], [LAND_SLAM + lag + 0.04, 1], [LAND_SLAM + lag + 0.3, 0]]);
        // the shoulders take it first (bent before the stance places the wrists, so they stay planted)
        rig.back({ pitch: -0.06 * jolt(0.02) });
        // from the body's flight attitude into the stance
        const ground = keys(t, [[0.1, 0], [0.55, 1]]);
        // the feet reach forward ahead of the body, and the body carries on over them as they land
        const forward = keys(t, [[0.1, 0], [0.45, -0.07], [LAND_TOUCHDOWN, -0.05], [0.84, 0.05], [LAND_TIME, 0]]);
        stand(rig, {
            lift,
            // it rears up into the flare, and pitches forward as the wrists come down
            pitch: cruise.pitch * (1 - ground) + keys(t, [[0.1, 0], [0.35, 0.14], [LAND_TOUCHDOWN, 0.08], [LAND_SLAM + 0.04, -0.12], [1.08, 0.015], [LAND_TIME, 0]]),
            forward,
            breath: keys(t, [[0.1, 0], [0.4, 1], [LAND_SLAM, 0.3], [LAND_TIME, 0]]),
            neck: [0, cruise.neck[1] * (1 - ground) - 0.07 * jolt(0.06), cruise.neck[2] * (1 - ground) - 0.03 * jolt(0.06)],
            rise: cruise.rise * (1 - ground),
            // the head keeps its eyes on the ground ahead, then nods with the jolt
            head: { pitch: cruise.head.pitch * (1 - ground) - 0.1 * jolt(0.1) },
            jaw: 0.25 * jolt(0.05),
        });
        // the wings flare forward and cupped, back down hard to brake, then fold as the wrists slam down
        const wings = {
            stroke: keys(t, [[0, FLY_TOP], [0.22, 0.8], [0.48, 0.05], [LAND_TOUCHDOWN, 0.3]]),
            sweep: keys(t, [[0, 0], [0.22, 0.55], [0.48, 0.65], [LAND_TOUCHDOWN, 0.4]]),
            twist: keys(t, [[0, 0], [0.22, -0.7], [0.48, -0.9], [LAND_TOUCHDOWN, -0.4]]),
            reach: keys(t, [[0.48, 1], [LAND_TOUCHDOWN, 0.9]]),
        };
        // the wrists come down faster and faster, onto the ground at LAND_SLAM
        const fall = Math.min(1, Math.max(0, (t - LAND_TOUCHDOWN) / (LAND_SLAM - LAND_TOUCHDOWN)));
        flightCrouch(rig, Math.min(0, lift), forward);
        for (const [side, s] of SIDES) flightWing(rig, side, s, wings, 1 - fall * fall, keys(t, [[LAND_TOUCHDOWN - 0.04, 1], [LAND_SLAM - 0.02, 0]]));
        // the hind legs come down out of the tuck and reach for the ground
        rig.plant = keys(t, [[0.42, 0], [0.55, 1]]);
        tuckLegs(rig, 1 - keys(t, [[0.05, 0], [0.42, 1]]));
        flatFeet(rig, keys(t, [[0.05, 0], [0.25, 1]]));
        stretchTail(rig, 1 - keys(t, [[0.45, 0], [1.0, 1]]));
        // the tail swings up against the flare and holds there, then slams down last of all, after the wrists
        // (kept off the ground while the hips are low in the crouch)
        rig.tail({ lift: -0.08 * flyHeave(0, 0.14) * (1 - ground) + 0.14 * keys(t, [[0.1, 0], [0.4, 1], [LAND_SLAM + 0.08, 1], [LAND_SLAM + 0.2, 0]]) + 0.1 * Math.max(0, lift / LAND_CROUCH) * ground });
    },
};

export const DRAGON_CLIPS = [idle, rear, bite, biteBlocked, inhale, breathe, roar, hurt, fall, guard, takeoff, fly, land];
