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

/** A bite that follows the rear skips the clip's own charge (its first BITE_FROM_REAR seconds), which ends in the rear's coil. */
export const BITE_FROM_REAR = 0.34;
/** When the strike leaves the coil, after a last, deeper draw back. */
const BITE_STRIKE = 0.46;
/** When a bite's jaws reach the dwarf (or his shield), in seconds into the clip; the board makes him react then. */
export const BITE_CONTACT = 0.6;
/** When the jaws let go of a bitten dwarf after the thrash, throwing him; the board knocks him back then. */
export const BITE_RELEASE = 1.3;
/** The thrash starts just after the jaws close; each swing to the dragon's left and back takes BITE_THRASH_PERIOD seconds. */
const BITE_THRASH_START = BITE_CONTACT + 0.06;
const BITE_THRASH_PERIOD = 0.36;
/** How long the bite that lands and the blocked bite take. */
const BITE_LENGTH = 2.0;
const BITE_BLOCKED_LENGTH = 2.12;
/** Where a blocked bite's jaws meet the shield: in front of the dwarf's shoulder. */
const BITE_SHIELD = BITE_AT.clone().add(V(0, 0.05, -0.04));

/**
 * The rear's coil, as offsets from the stance (see stand): sunk low and back over the
 * haunches, the chest up, the neck drawn back into a tight S over the shoulders, the head
 * lowered and aimed at the dwarf's shoulder, the jaws open. `head` is the head's pitch.
 */
const BITE_COIL = { forward: -0.16, lift: -0.07, pitch: 0.05, neck: [0, -0.4, 0.1], rise: 0.25, head: -0.45, jaw: 0.95 };
/** The last draw back before the strike, added to the coil: the body pulled further back over the haunches, the head bowed a little lower, the jaws wider. */
const BITE_LOAD = { forward: -0.05, lift: -0.01, pitch: 0.02, neck: [0, 0, 0], rise: 0, head: -0.03, jaw: 0.1 };
/** The strike, as offsets from the stance: the body driven forward and low over the hind legs, the neck shot out straight at the dwarf. */
const BITE_LUNGE = { forward: 0.28, lift: -0.07, pitch: -0.1, neck: [0, -0.5, 0.5], rise: -0.35, head: -0.25, jaw: 1.1 };
/** The tail's path while the dragon crouches to bite: as in the stance, but held tense a little off the ground where it bends down from the hips. */
const BITE_TAIL = TAIL_PATH.map(([x, y, z], i) => V(x, y + (i > 0 && i < 4 ? 0.035 : 0), z));

/**
 * A move from 0 at t0 to 1 at t1 that leaves at `v0` and arrives at `v1` times its average
 * speed (0: from or to rest, at most 3): a blow still speeding up when it lands arrives fast,
 * a head knocked back leaves fast. 0 before t0, 1 after t1.
 */
function biteCurve(t, t0, t1, v0, v1) {
    const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    return u * u * (3 - 2 * u) + v0 * u * (1 - u) * (1 - u) - v1 * u * u * (1 - u);
}

/**
 * The thrash of a bite that holds, at time t of the bite clip: how far the dragon has swung
 * the dwarf in its jaws to its own left (+1) or right (-1). Heavy swings, the first the
 * hardest, dying away before the release. The board rocks the bitten dwarf with it (see
 * resolveBite).
 */
export function biteThrash(t) {
    if (t <= BITE_THRASH_START || t >= BITE_RELEASE) return 0;
    const size = keys(t, [[BITE_THRASH_START, 0], [BITE_THRASH_START + 0.09, 1], [BITE_RELEASE - 0.3, 0.6], [BITE_RELEASE - 0.06, 0]]);
    return size * Math.sin(((t - BITE_THRASH_START) / BITE_THRASH_PERIOD) * Math.PI * 2);
}

/** The `jaw` at which stand leaves the jaws as modelled: biteStance opens them itself (see biteJaw). */
const BITE_JAW_AS_MODELLED = 0.19 / 0.8;

/**
 * Opens the jaws as stand's `jaw` does (0 snarling .. 1 wide open, -0.14 shut), but about
 * the head's own crosswise axis: rig.jaw finds its axis from the lower jaw's direction, which
 * turns the wrong way once a head bowed to glare at a dwarf points the jaw past straight down.
 */
function biteJaw(rig, jaw) {
    const look = rig.B.SkullControl.getWorldQuaternion(new THREE.Quaternion()).multiply(rig.headLevel.clone().invert());
    rig.bend(["Jaw001"], V(-1, 0, 0).applyQuaternion(look), 0.19 - 0.8 * jaw);
}

/**
 * The stance `coil` of the way into the rear's coil, `load` of the way into the last draw
 * back on top of it and `lunge` of the way into the strike, with the offsets in `more` added
 * (see stand; `more.head.pitch` adds to theirs too). `more.jaw` sets the jaws instead of theirs,
 * and `more.tailWeight` lays the tail that much along BITE_TAIL.
 */
function biteStance(rig, coil, load, lunge, more = {}) {
    const mix = (k, i) => {
        const at = (pose) => (i === undefined ? pose[k] : pose[k][i]);
        return coil * at(BITE_COIL) + load * at(BITE_LOAD) + lunge * at(BITE_LUNGE);
    };
    const neck = more.neck || [0, 0, 0];
    const head = more.head || {};
    stand(rig, {
        ...more,
        forward: mix("forward") + (more.forward || 0),
        lift: mix("lift") + (more.lift || 0),
        pitch: mix("pitch") + (more.pitch || 0),
        rise: mix("rise") + (more.rise || 0),
        neck: neck.map((x, i) => mix("neck", i) + x),
        head: { ...head, pitch: mix("head") + (head.pitch || 0) },
        jaw: BITE_JAW_AS_MODELLED,
        tail: BITE_TAIL,
    });
    biteJaw(rig, more.jaw === undefined ? mix("jaw") : more.jaw);
}

/** Puts the wrist claw on `side` (s: 1 left, -1 right) `step` (0..1) of a long, wide stride ahead of its stance spot, lifted `lift` off the ground. */
function biteWrist(rig, side, s, step, lift) {
    rig.wingFoot(side, STANCE_WRIST(s).add(V(s * 0.1 * step, lift + 0.02 * step, 0.3 * step)));
}

/**
 * The bites' wrist claws at time t: planted in the stance until the strike leaves the coil,
 * then lifted and stamped down a stride ahead just before the jaws land. From `home`
 * (seconds) they step back one at a time, the left first, each lifting clear and coming
 * straight down onto its stance spot.
 */
function biteWrists(rig, t, home) {
    const stamp = biteCurve(t, BITE_STRIKE - 0.03, BITE_CONTACT - 0.03, 0, 2);
    for (const [side, s] of SIDES) {
        const u = Math.min(1, Math.max(0, (t - home - (s < 0 ? 0.1 : 0)) / 0.3));
        if (u <= 0) biteWrist(rig, side, s, stamp, 0.4 * stamp * (1 - stamp));
        else biteWrist(rig, side, s, 1 - keys(u, [[0, 0], [0.8, 1]]), 0.1 * Math.sin(Math.PI * u));
    }
}

/**
 * Coiled to bite, until the defender answers: sunk low and back over its haunches, the neck
 * drawn back into a tight S, the head held still and aimed at the dwarf's shoulder with the
 * jaws open. Nothing sways: it takes one slow breath a loop, and a fine tremor of held
 * tension runs through the body and jaws. Loops; bite and biteBlocked strike from it.
 */
export const rear = {
    name: "rear",
    duration: 3,
    loop: true,
    pose(t, rig) {
        const turn = (t / 3) * Math.PI * 2;
        // whole numbers of cycles a loop, so the loop has no seam
        const breath = 0.5 - 0.5 * Math.cos(turn);
        const tremor = 0.6 * Math.sin(turn * 23) + 0.4 * Math.sin(turn * 31 + 1);
        biteStance(rig, 1, 0, 0, {
            breath: 0.3 + 0.4 * breath,
            lift: 0.002 * tremor,
            head: { pitch: 0.004 * tremor },
            jaw: BITE_COIL.jaw + 0.04 * breath + 0.015 * tremor,
            tailWeight: 1,
        });
        rig.tail({ sway: 0.04 });
    },
};

/**
 * Both bites share their charge and strike. Without a rear the dragon first sinks into the
 * coil (to BITE_FROM_REAR); then it draws back a little deeper (to BITE_STRIKE) and strikes:
 * the hind legs drive the body forward and low, both wrists stamp down a stride ahead, and
 * the neck shoots straight at the dwarf's shoulder, the jaws gaping, still speeding up when
 * they slam shut on it at BITE_CONTACT.
 *
 * The bite that lands: the impact dips the body and jolts on through the shoulders, neck and
 * head into the tail. It thrashes the dwarf from side to side with its whole body (see
 * biteThrash), the shoulders swinging and the head twisting with the pull, three heavy swings
 * that die away. Then it hauls him back and tosses its head up and forward, opening its jaws
 * (BITE_RELEASE), steps back off its wrists one at a time and sinks heavily into the stance.
 *
 * The bite that is blocked: the jaws slam shut on the shield, and the blow knocks the head
 * back, up and away; the recoil runs down the neck and rocks the body back onto its haunches
 * while the wrists step back. It stands dazed for a moment, head lolling and jaws slack, then
 * shakes it off like a dog shaking off water: the head and neck whip from side to side with
 * the shoulders swinging after them, dying away. It settles and glares at the dwarf again,
 * head low and teeth bared.
 */
function bitePose(t, rig, blocked) {
    const C = BITE_CONTACT;
    const R = BITE_RELEASE;
    const strike = biteCurve(t, BITE_STRIKE, C, 0, 2.2);
    // the coil fades as the strike leaves it
    const coil = keys(t, [[0, 0], [BITE_FROM_REAR, 1]]) * (1 - strike);
    const load = keys(t, [[BITE_FROM_REAR, 0], [BITE_STRIKE, 1]]) * (1 - strike);
    // the jolt of the impact, reaching the shoulders, neck and tail one after another
    const jolt = (delay) => keys(t - delay, [[C, 0], [C + 0.05, 1], [C + 0.28, 0]]);
    // the tail is held tense off the ground from the charge until the dragon has settled
    const end = blocked ? BITE_BLOCKED_LENGTH : BITE_LENGTH;
    const tense = keys(t, [[0, 0], [BITE_FROM_REAR, 1], [end - 0.45, 1], [end - 0.1, 0]]);
    // the jaws gape wider as the neck shoots out, and slam shut on contact
    const gape = t < C - 0.03;
    if (!blocked) {
        const swing = biteThrash(t);
        // the body and shoulders swing a moment ahead of the head, which drags the dwarf
        const body = biteThrash(t + 0.04);
        // hauling the dwarf back before the toss, then the toss: a shove forward and up
        const haul = keys(t, [[R - 0.18, 0], [R - 0.05, 1], [R + 0.02, 0]]);
        const toss = keys(t, [[R - 0.05, 0], [R + 0.07, 1], [R + 0.38, 0]]);
        const back = keys(t, [[R + 0.04, 0], [R + 0.58, 1]]);
        const sink = keys(t, [[R + 0.36, 0], [R + 0.52, 1], [R + 0.7, 0]]);
        biteStance(rig, coil, load, strike * (1 - back), {
            forward: 0.03 * jolt(0) - 0.05 * haul + 0.04 * toss,
            lift: -0.05 * jolt(0) - 0.02 * Math.abs(body) + 0.02 * haul - 0.035 * sink,
            pitch: -0.05 * jolt(0) - 0.03 * sink,
            yaw: 0.1 * body,
            roll: 0.05 * body,
            // the shoulders drop after the body
            breath: 0.5 * coil - 1.2 * jolt(0.03),
            neck: [0, -0.03 * jolt(0.06) + 0.2 * toss, 0.1 * toss],
            head: { pitch: -0.08 * jolt(0.06) + 0.4 * toss, yaw: 0.15 * swing },
            jaw: gape ? undefined : keys(t, [[C - 0.03, 1.1], [C, -0.14], [R - 0.02, -0.14], [R + 0.07, 0.85], [R + 0.5, 0]]),
            tailWeight: tense,
        });
        // the chest twists with the pull
        rig.back({ yaw: 0.07 * body });
        biteWrists(rig, t, R + 0.12);
        // the mouth holds the dwarf's shoulder, swinging with him, until the toss
        rig.reach(BITE_AT.clone().setX(rig.mid + 0.12 * swing), strike * keys(t, [[R - 0.05, 1], [R + 0.1, 0]]));
        rig.twistHead(0.35 * swing);
        rig.tail({ sway: 0.04 * (coil + load) + 0.06 * jolt(0.1) - 0.1 * biteThrash(t - 0.1) });
        return;
    }
    // knocked back by the shield: the head leaves fast, up and away, then sags into a daze
    const knock = biteCurve(t, C, C + 0.12, 2.6, 0) * keys(t, [[C + 0.12, 1], [C + 0.42, 0]]);
    const daze = keys(t, [[C + 0.15, 0], [C + 0.38, 1], [C + 0.6, 1], [C + 0.85, 0]]);
    // the body rocks back onto its haunches a moment after the head
    const rock = keys(t, [[C + 0.03, 0], [C + 0.3, 1], [C + 0.6, 0.7], [C + 1.05, 0]]);
    const unlunge = keys(t, [[C + 0.02, 0], [C + 0.32, 1]]);
    // the shake-off: the head whips first, the shoulders and tail swing after it
    const T0 = C + 0.6;
    const shake = (delay) => keys(t - delay, [[T0, 0], [T0 + 0.06, 1], [T0 + 0.3, 0.75], [T0 + 0.62, 0]]) * Math.sin(((t - delay - T0) / 0.26) * Math.PI * 2);
    const glare = keys(t, [[C + 1.1, 0], [C + 1.4, 1]]);
    biteStance(rig, coil, load, strike * (1 - unlunge), {
        forward: 0.03 * jolt(0) - 0.12 * rock,
        lift: -0.04 * jolt(0) - 0.04 * rock - 0.02 * daze - 0.02 * glare,
        pitch: 0.11 * rock,
        yaw: 0.07 * shake(0.04),
        roll: -0.05 * shake(0.05),
        breath: 0.5 * coil - 1.2 * jolt(0.03) - 0.6 * daze,
        neck: [0.07 * knock - 0.03 * daze + 0.16 * shake(0.01), 0.22 * knock - 0.08 * daze - 0.05 * glare, -0.2 * knock - 0.04 * daze + 0.05 * glare],
        head: {
            pitch: 0.55 * knock - 0.1 * daze - 0.2 * glare,
            yaw: 0.3 * knock + 0.08 * daze + 0.6 * shake(0),
            roll: -0.25 * knock - 0.3 * daze - 0.5 * shake(0.02),
        },
        jaw: gape ? undefined : keys(t, [[C - 0.03, 1.1], [C, -0.14], [C + 0.1, 0.45], [C + 0.35, 0.35], [C + 0.6, 0.3], [C + 1.1, 0.25], [C + 1.4, 0.12]]) + 0.1 * Math.abs(shake(0.03)),
        tailWeight: tense,
    });
    // the shoulders swing into the shake
    rig.back({ yaw: 0.1 * shake(0.03), roll: -0.06 * shake(0.04) });
    biteWrists(rig, t, C + 0.08);
    // the jaws meet the shield, and the blow throws the head off it
    rig.reach(BITE_SHIELD.clone().setX(rig.mid), strike * (1 - biteCurve(t, C, C + 0.1, 2.6, 0)));
    rig.tail({ sway: 0.04 * (coil + load) + 0.06 * jolt(0.1) - 0.06 * rock + 0.12 * shake(0.1) });
}

export const bite = { name: "bite", duration: BITE_LENGTH, loop: false, pose: (t, rig) => bitePose(t, rig, false) };
export const biteBlocked = { name: "biteBlocked", duration: BITE_BLOCKED_LENGTH, loop: false, pose: (t, rig) => bitePose(t, rig, true) };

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

/** One frame of flight at time t of the wing beat: wings beating, legs hanging, neck stretched forward. */
function flyPose(t, rig) {
    const phase = (t / 0.5) * Math.PI * 2;
    const beat = Math.sin(phase);
    rig.plant = 0;
    rig.body({ pitch: -0.05 + beat * 0.04, lift: beat * 0.03 });
    rig.neckTo(V(0, 0.3 - 0.03 * beat, 0.55), { rise: 0.15 });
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
    duration: 0.4,
    loop: false,
    airborne: true,
    pose(t, rig) {
        const crouch = keys(t, [[0, 0], [0.12, 1], [0.22, 0]]);
        const open = keys(t, [[0.1, 0], [0.3, 1]]);
        stand(rig, {
            lift: -0.08 * crouch,
            pitch: 0.11 * open,
            neck: [0, -0.1 * open, 0.12 * open],
            head: { pitch: 0.1 * open },
            wrists: 1 - open,
            wings: { raise: keys(t, [[0.1, -0.45], [0.25, -0.2], [0.4, -0.65]]), spread: 0.3 * open },
        });
        rig.plant = 1 - keys(t, [[0.18, 0], [0.34, 1]]);
        stretchTail(rig, open);
    },
};

/**
 * Landing: the wings flare up and forward to brake, the wrists reach down for the ground and
 * fold back into front legs, and the body sinks into a small crouch as the feet touch down.
 */
export const land = {
    name: "land",
    duration: 0.45,
    loop: false,
    airborne: true,
    pose(t, rig) {
        const down = keys(t, [[0.2, 0], [0.42, 1]]);
        stand(rig, {
            lift: -0.05 * keys(t, [[0.32, 0], [0.4, 1], [0.45, 0.6]]),
            pitch: 0.11 * (1 - down) + 0.08 * keys(t, [[0, 0], [0.15, 1], [0.32, 0]]),
            neck: [0, -0.1 * (1 - down), 0.12 * (1 - down)],
            head: { pitch: 0.1 * (1 - down) },
            wrists: down,
            wings: { raise: keys(t, [[0, -0.65], [0.15, -0.22], [0.3, -0.4]]), sweep: keys(t, [[0, 0], [0.15, 0.4], [0.3, 0]]), spread: 0.3 * (1 - down) },
        });
        rig.plant = keys(t, [[0.25, 0], [0.4, 1]]);
        stretchTail(rig, 1 - down);
    },
};

export const DRAGON_CLIPS = [idle, rear, bite, biteBlocked, inhale, breathe, roar, hurt, fall, guard, takeoff, fly, land];
