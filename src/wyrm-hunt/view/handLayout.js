// Where the cards of the hand sit. On a wide screen they lie on a shallow arc; on a phone, a
// hand that does not fit turns into a wheel that a sideways swipe turns. The layout writes
// each card's place as its transform, once per change, and a CSS transition moves the card
// there on the compositor thread, so a moving hand costs the page no work per frame.
import { ui } from "../ui/state.js";

// On a narrow screen a whole number of cards show in full (three on most phones), with a part
// of the next card fading out at each edge; `offset` is the index of the leftmost card in full view.
export const wheel = { offset: 0, drag: null, dragged: false, centred: -1 };
const WHEEL_STEP = 0.96; // card widths between card centres: neighbours overlap a little, so more of the next card peeks in

const cardsOf = (hand) => Array.from(hand.querySelectorAll(":scope > .card"));

// The widths the layout works from. Reading a width makes the browser lay out the page first,
// which on every hover or swipe step costs whole frames, so they are read only when the cards
// change or the window resizes (see measureHand).
const size = { card: 0, hand: 0, phone: false };

/** Whether the widths have been read since a card was first shown. */
export const handMeasured = () => size.card > 0;

/** Reads the card and hand widths again. Call it when new cards arrive or the window resizes. */
export function measureHand(hand) {
    const card = hand.querySelector(":scope > .card");
    size.card = card ? card.offsetWidth : 0;
    size.hand = hand.clientWidth;
    size.phone = window.matchMedia("(max-width: 640px)").matches;
}

/** Whether the hand should be a wheel: on a phone, when the cards do not fit side by side. */
function wheelMode(n) {
    return size.phone && n * size.card * WHEEL_STEP > size.hand;
}

/** Lays the cards out on a shallow arc. The hovered card rises outward and nudges its neighbours aside. */
export function layoutHand(hand, hoverId) {
    ui.handHover = hoverId;
    const cards = cardsOf(hand);
    const n = cards.length;
    if (!n) return;
    const w = size.card;
    if (wheelMode(n)) return layoutWheel(cards, w, size.hand);
    wheel.offset = 0;
    const step = n > 1 ? Math.min(w * 0.94, (size.hand - w) / (n - 1)) : 0;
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
        c.classList.toggle("raised", raised);
        place(c, arcTransform(x, lift, radius), "", raised ? 50 : i + 1);
    });
}

// The place last written to each card, as written (the style reads back in another form)
const placed = new WeakMap(); // card element -> { transform, opacity, zIndex }

/**
 * Moves a card to its place. Each style is written only when it changes: a write, even of an
 * equal value, can make the browser restyle the card.
 */
function place(card, transform, opacity, zIndex) {
    const last = placed.get(card) || {};
    if (last.transform !== transform) card.style.transform = transform;
    if (last.opacity !== opacity) card.style.opacity = opacity;
    if (last.zIndex !== zIndex) card.style.zIndex = String(zIndex);
    placed.set(card, { transform, opacity, zIndex });
}

/** A card's transform at distance x along the arc, lifted outward by `lift`. */
function arcTransform(x, lift, radius) {
    const angle = x / radius;
    const tx = x + Math.sin(angle) * lift;
    const ty = radius * (1 - Math.cos(angle)) - Math.cos(angle) * lift;
    return `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotate(${angle.toFixed(4)}rad)`;
}

/**
 * How many cards show in full (with room for the tilt of the outer ones), and the furthest
 * the wheel turns. A whole number, so the wheel always rests with a card in the middle.
 */
function wheelRange(handWidth, w, n) {
    const visible = Math.max(1, Math.floor((handWidth - w * 0.4) / (w * WHEEL_STEP)));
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
        // a card fades as it turns past the edge of the hand: half out, it shows at about half
        // strength, so the player sees there are more cards; most of the way out, it is gone
        const beyond = (Math.abs(x) + w / 2 - handWidth / 2) / w;
        const transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotate(${angle.toFixed(4)}rad)`;
        const opacity = String(Math.round(Math.min(1, Math.max(0, 1.2 - beyond)) * 100) / 100);
        place(c, transform, opacity, c.classList.contains("sel") ? 50 : 20 - Math.round(Math.abs(x) / w));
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

/**
 * A swipe across the hand turns the wheel; on release it settles on a whole card. The wheel
 * is laid out once per frame however many pointer moves arrive in it. Returns a cleanup.
 */
export function setupWheelSwipe(hand) {
    let frame = 0;
    const layoutNextFrame = () => {
        frame ||= requestAnimationFrame(() => {
            frame = 0;
            layoutHand(hand, -1);
        });
    };
    const down = (e) => {
        const n = cardsOf(hand).length;
        if (!n || !wheelMode(n)) return;
        wheel.drag = { x: e.clientX, offset: wheel.offset, step: size.card * WHEEL_STEP };
        wheel.dragged = false;
    };
    const move = (e) => {
        const d = wheel.drag;
        if (!d) return;
        const dx = e.clientX - d.x;
        if (!wheel.dragged && Math.abs(dx) < 8) return;
        if (!wheel.dragged) hand.classList.add("turning");
        wheel.dragged = true;
        wheel.offset = d.offset - dx / d.step;
        layoutNextFrame();
    };
    const up = () => {
        if (!wheel.drag) return;
        wheel.drag = null;
        hand.classList.remove("turning");
        const n = cardsOf(hand).length;
        if (n) {
            const { max } = wheelRange(size.hand, size.card, n);
            wheel.offset = Math.min(max, Math.max(0, Math.round(wheel.offset)));
        }
        cancelAnimationFrame(frame);
        frame = 0;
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
        cancelAnimationFrame(frame);
    };
}
