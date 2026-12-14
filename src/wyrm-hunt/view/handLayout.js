// Where the cards of the hand sit. On a wide screen they lie on a shallow arc and ease along
// it when they move; on a phone, a hand that does not fit turns into a wheel that a sideways
// swipe turns. The layout writes each card's transform directly: it runs on every hover and
// every animation frame, which is no work for the reactive view.
import { ui } from "../ui/state.js";

// Where each card on the arc is now, and where it is easing to.
const arc = new Map(); // card element -> { x, lift, toX, toLift, radius }
let arcFrame = 0;
let arcLast = 0;

// On a narrow screen about three and a half cards show at a time; `offset` is the index of the
// leftmost card in view.
export const wheel = { offset: 0, drag: null, dragged: false, centred: -1 };
const WHEEL_STEP = 1.04; // card widths between card centres

const cardsOf = (hand) => Array.from(hand.querySelectorAll(":scope > .card"));

/** Whether the hand should be a wheel: on a phone, when the cards do not fit side by side. */
function wheelMode(hand, w, n) {
    return window.matchMedia("(max-width: 640px)").matches && n * w * WHEEL_STEP > hand.clientWidth;
}

/**
 * Lays the cards out on a shallow arc. The hovered card rises outward and nudges its
 * neighbours aside; each card eases to its new place along the arc (see stepArc), so it slides
 * around the curve instead of cutting across it.
 */
export function layoutHand(hand, hoverId) {
    ui.handHover = hoverId;
    const cards = cardsOf(hand);
    const n = cards.length;
    if (!n) return;
    const w = cards[0].offsetWidth;
    if (wheelMode(hand, w, n)) {
        arc.clear();
        return layoutWheel(cards, w, hand.clientWidth);
    }
    wheel.offset = 0;
    const step = n > 1 ? Math.min(w * 0.94, (hand.clientWidth - w) / (n - 1)) : 0;
    const radius = w * 30; // a shallow arc keeps the outer cards on screen
    const hi = cards.findIndex((c) => Number(c.dataset.id) === hoverId);
    cards.forEach((c, i) => {
        let x = (i - (n - 1) / 2) * step;
        // the neighbours give way a little, the nearest ones most
        if (hi !== -1 && i !== hi) x += (Math.sign(i - hi) * w * 0.2) / Math.abs(i - hi) ** 1.5;
        let lift = i === hi ? w * 0.22 : 0;
        if (c.classList.contains("sel")) lift = Math.max(lift, w * 0.26);
        if (c.classList.contains("discard") || c.classList.contains("spend")) lift = Math.max(lift, w * 0.14);
        const raised = i === hi || c.classList.contains("sel");
        c.style.zIndex = String(raised ? 50 : i + 1);
        c.style.opacity = "";
        c.classList.toggle("raised", raised);
        const place = arc.get(c);
        // a new card flies in from the deck with a CSS transition; it joins the easing once there
        if (!place || c.classList.contains("arriving")) {
            arc.set(c, { x, lift, toX: x, toLift: lift, radius });
            c.style.transform = arcTransform(x, lift, radius);
            return;
        }
        Object.assign(place, { toX: x, toLift: lift, radius });
    });
    if (!arcFrame) {
        arcLast = performance.now();
        arcFrame = requestAnimationFrame(stepArc);
    }
}

/** A card's transform at distance x along the arc, lifted outward by `lift`. */
function arcTransform(x, lift, radius) {
    const angle = x / radius;
    const tx = x + Math.sin(angle) * lift;
    const ty = radius * (1 - Math.cos(angle)) - Math.cos(angle) * lift;
    return `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotate(${angle.toFixed(4)}rad)`;
}

/** One frame of the easing: every card closes most of its distance quickly, then settles. */
function stepArc(now) {
    const dt = Math.min(0.05, (now - arcLast) / 1000);
    arcLast = now;
    const k = 1 - Math.exp(-dt * 13);
    let moving = false;
    for (const [c, p] of arc) {
        if (!c.isConnected) {
            arc.delete(c);
            continue;
        }
        if (c.classList.contains("arriving")) continue;
        p.x += (p.toX - p.x) * k;
        p.lift += (p.toLift - p.lift) * k;
        if (Math.abs(p.toX - p.x) < 0.2 && Math.abs(p.toLift - p.lift) < 0.2) {
            p.x = p.toX;
            p.lift = p.toLift;
        } else moving = true;
        c.style.transform = arcTransform(p.x, p.lift, p.radius);
    }
    arcFrame = moving ? requestAnimationFrame(stepArc) : 0;
}

/** How many cards fit in view (with room for the tilt of the outer ones), and the furthest the wheel turns. */
function wheelRange(handWidth, w, n) {
    const visible = (handWidth - w * 0.4) / (w * WHEEL_STEP);
    return { visible, max: Math.max(0, n - visible) };
}

function layoutWheel(cards, w, handWidth) {
    const n = cards.length;
    const step = w * WHEEL_STEP;
    const { visible, max } = wheelRange(handWidth, w, n);
    centreSelected(cards, visible, max);
    // past either end the wheel gives a little, then springs back on release
    const offset = wheel.centred === -1 ? Math.min(max + 0.3, Math.max(-0.3, wheel.offset)) : wheel.offset;
    const centre = offset + (visible - 1) / 2;
    const radius = w * 5; // a tight arc: the cards turn away towards the edges, like on a wheel
    cards.forEach((c, i) => {
        const x = (i - centre) * step;
        const angle = x / radius;
        let lift = 0;
        if (c.classList.contains("sel")) lift = w * 0.2;
        if (c.classList.contains("discard")) lift = w * 0.12;
        const tx = radius * Math.sin(angle);
        const ty = radius * (1 - Math.cos(angle)) - lift;
        // cards beyond the edges fade out
        const outside = Math.max(0, Math.abs(x) - (handWidth - w) / 2) / w;
        c.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotate(${angle.toFixed(4)}rad)`;
        c.style.opacity = String(Math.max(0, 1 - outside * 1.6));
        c.style.zIndex = String(c.classList.contains("sel") ? 50 : 20 - Math.round(Math.abs(x) / w));
    });
}

/**
 * A newly picked card turns to the middle of the wheel, so its options stay on screen. When
 * the card is put back, the wheel settles inside its ends again.
 */
function centreSelected(cards, visible, max) {
    const index = cards.findIndex((c) => c.classList.contains("sel"));
    const id = index === -1 ? -1 : Number(cards[index].dataset.id);
    if (id === wheel.centred) return;
    wheel.centred = id;
    if (index !== -1) wheel.offset = index - (visible - 1) / 2;
    else wheel.offset = Math.min(max, Math.max(0, Math.round(wheel.offset)));
}

/** A swipe across the hand turns the wheel; on release it settles on a whole card. Returns a cleanup. */
export function setupWheelSwipe(hand) {
    const down = (e) => {
        const cards = cardsOf(hand);
        if (!cards.length || !wheelMode(hand, cards[0].offsetWidth, cards.length)) return;
        wheel.drag = { x: e.clientX, offset: wheel.offset, step: cards[0].offsetWidth * WHEEL_STEP };
        wheel.dragged = false;
    };
    const move = (e) => {
        const d = wheel.drag;
        if (!d) return;
        const dx = e.clientX - d.x;
        if (!wheel.dragged && Math.abs(dx) < 8) return;
        wheel.dragged = true;
        hand.classList.add("turning");
        wheel.offset = d.offset - dx / d.step;
        layoutHand(hand, -1);
    };
    const up = () => {
        if (!wheel.drag) return;
        wheel.drag = null;
        hand.classList.remove("turning");
        const cards = cardsOf(hand);
        if (cards.length) {
            const { max } = wheelRange(hand.clientWidth, cards[0].offsetWidth, cards.length);
            wheel.offset = Math.min(max, Math.max(0, Math.round(wheel.offset)));
        }
        layoutHand(hand, -1);
    };
    // a swipe is not a tap: the card under the finger stays unpicked
    const click = (e) => {
        if (!wheel.dragged) return;
        wheel.dragged = false;
        e.stopPropagation();
    };
    hand.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    hand.addEventListener("click", click, true);
    return () => {
        hand.removeEventListener("pointerdown", down);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        hand.removeEventListener("click", click, true);
    };
}
