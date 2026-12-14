// The prompts above the hand: what the player can do now that is not a card. Keep or swap the
// starting hand, confirm the dwarves' places, pick a card's option, answer an attack, discard,
// play or cancel a picked play, break free, join, or play again.
import { createMemo, createSignal, For, Index, Match, Show, Switch } from "solid-js";
import { CARDS, DWARVES, KIND_NAME, defenceKind } from "../rules.js";
import { sound } from "../audio.js";
import { joinOpenGame, rematch } from "../ui/actions.js";
import { answerAttack, clearSel, dropBlocks, sendChosen, setOpt, tapHit } from "../ui/choices.js";
import { sendAct } from "../ui/moves.js";
import { isDone, seatOf } from "../ui/room.js";
import { curGame, refresh } from "../ui/screens.js";
import { me } from "../ui/state.js";
import { PICKING, picks, turnState } from "../ui/turn.js";
import { Icon, Orb, Wax, torn } from "./parts.jsx";
import { chosenSide, ending, watch } from "./store.js";

const DWARF_SEAL = ["archer", "warden", "netter"];
const DWARF_LETTER = ["A", "W", "N"];

/** What the tray offers now, from the game and the turn machine. */
function trayModel() {
    watch();
    const g = curGame();
    const st = g.state;
    const slot = seatOf(g, me);
    const state = turnState();
    const sel = picks();
    const finished = isDone(g);
    const m = { state, st, sel, slot };
    m.join = !finished && slot === -1 && g.players.indexOf(null) !== -1 && g.creator !== me && !st;
    m.rematch = finished && slot !== -1 && g.players[0] && g.players[1] && !g.cancelled;
    m.breakFree = PICKING.has(state) && slot === 0 && st.dragon.netted && st.actionsUsed === 0 && st.actionsMax === 2;
    m.canRedraw = !!st && slot !== -1 && !st.redrawn[slot];
    if (state === "option") {
        const opts = [];
        for (const o of sel.all) if (!opts.includes(o.opt)) opts.push(o.opt);
        m.options = opts.length > 1 ? opts.map((oi) => ({ oi, o: CARDS[sel.card].opts[oi], side: CARDS[sel.card].side })) : [];
    }
    if (st && st.pending && (state === "blocking" || state === "watching") && st.winner === -1) m.hits = hitsOf(st, state === "blocking" ? sel.blocks : [], state === "blocking");
    return m;
}

/** One entry per hit of the attack waiting for an answer: who is hit, by what, how hard. */
function hitsOf(st, blocks, mine) {
    const P = st.pending;
    return P.hits.map((h, i) => {
        const by = P.by ? P.by[i] : undefined;
        return {
            i,
            target: h.target,
            name: h.target === -1 ? "Dragon" : DWARVES[h.target].name,
            dmg: h.dmg,
            blocked: blocks.includes(i),
            kind: P.k || null,
            by,
            mine,
            defence: defenceKind(P.defender),
        };
    });
}

export function Tray() {
    const model = createMemo(trayModel, undefined, { equals: false });
    return (
        <div class="tray">
            <Switch>
                <Match when={model().state === "hands"}>
                    <div class="buttons">
                        <button type="button" class="btn primary" onClick={() => sendAct({ t: "keep" })}>
                            Keep
                        </button>
                        <RedrawButton />
                    </div>
                </Match>
                <Match when={model().state === "placing"}>
                    <div class="buttons">
                        <Show when={model().canRedraw}>
                            <RedrawButton />
                        </Show>
                        <Show when={model().sel.place.indexOf(null) === -1}>
                            <button type="button" class="btn primary" onClick={() => sendAct({ t: "place", pos: model().sel.place.map((p) => p.slice()) })}>
                                Confirm placement
                            </button>
                        </Show>
                    </div>
                </Match>
                <Match when={model().state === "option" && model().options.length}>
                    <div class="opt-pick">
                        <For each={model().options}>{(opt, n) => <OptionSlip {...opt} delay={n() * 60} />}</For>
                    </div>
                    <div class="buttons">
                        <button type="button" class="btn" onClick={cancelPlan}>
                            Cancel
                        </button>
                    </div>
                </Match>
                <Match when={model().hits}>
                    <Hits hits={model().hits} blocking={model().state === "blocking"} anyBlocked={model().sel.blocks && model().sel.blocks.length > 0} />
                </Match>
                <Match when={model().state === "discarding"}>
                    <div class="buttons">
                        <button
                            type="button"
                            class="btn primary"
                            disabled={model().sel.discard.length !== model().st.needDiscard}
                            onClick={() => sendAct({ t: "discard", cards: model().sel.discard.slice() })}
                        >
                            <Icon name="close" />
                            Discard {model().sel.discard.length}/{model().st.needDiscard}
                        </button>
                    </div>
                </Match>
                <Match when={model().state === "target" || model().state === "confirm" || model().state === "option"}>
                    <div class="buttons">
                        <button type="button" class="btn" onClick={cancelPlan}>
                            Cancel
                        </button>
                        <Show when={model().state === "confirm"}>
                            <button type="button" class="btn primary" onClick={sendChosen}>
                                Play
                            </button>
                        </Show>
                    </div>
                </Match>
            </Switch>
            <Show when={model().breakFree}>
                <div class="buttons">
                    <button type="button" class="btn primary" title="Uses your whole turn" onClick={() => sendAct({ t: "breakfree" })}>
                        <Orb />
                        <Orb />
                        <Icon name="breakfree" />
                        Break free
                    </button>
                </div>
            </Show>
            <Show when={model().join}>
                <div class="buttons">
                    <button type="button" class="btn primary" onClick={joinOpenGame}>
                        Join this game
                    </button>
                </div>
            </Show>
            <Show when={model().rematch && !ending()}>
                <div class="buttons">
                    <PlayAgain />
                </div>
            </Show>
        </div>
    );
}

function cancelPlan() {
    clearSel();
    refresh();
}

/** The advanced rule: the whole starting hand for four new cards, once. */
function RedrawButton() {
    return (
        <button type="button" class="btn" title="Shuffle your hand back into the deck and draw four new cards (once)" onClick={() => sendAct({ t: "redraw" })}>
            New hand
        </button>
    );
}

/** Another game with the same players. */
export function PlayAgain(props) {
    const [busy, setBusy] = createSignal(false);
    const go = async () => {
        setBusy(true);
        await rematch(chosenSide());
        setBusy(false);
    };
    return (
        <button type="button" class={"btn primary" + (props.big ? " big" : "")} disabled={busy()} onClick={go}>
            Play again
        </button>
    );
}

/** One of a picked card's two options, as a slip of paper; a tap chooses it. */
function OptionSlip(props) {
    return (
        <button
            type="button"
            class="paper opt-slip"
            ref={torn("tb", 3, 60 + props.oi)}
            style={{ "animation-delay": props.delay + "ms" }}
            title={KIND_NAME[props.o.k] + (props.o.n ? " " + props.o.n : "")}
            onPointerEnter={() => sound("tick", { v: 0.6 })}
            onClick={() => {
                sound("lock", { v: 0.7, rate: 1.15 });
                setOpt(props.oi);
            }}
        >
            <Wax kind={props.side ? "woad" : ""} icon={props.o.k} />
            <span class="name">
                {KIND_NAME[props.o.k]}
                <Show when={props.o.n}>
                    <span class="num"> {props.o.n}</span>
                </Show>
            </span>
        </button>
    );
}

/**
 * The attack waiting for an answer: a dark slip per hit. The defender taps a hit to block it
 * (and again to answer), or answers with the buttons below.
 */
function Hits(props) {
    return (
        <>
            <div class="hits">
                <Index each={props.hits}>
                    {(h, n) => (
                        <button
                            type="button"
                            class="paper dark hit"
                            classList={{ blocked: h().blocked }}
                            ref={torn("tb", 3, 70 + n)}
                            style={{ "animation-delay": n * 70 + "ms, " + (400 + n * 200) + "ms" }}
                            disabled={!h().mine}
                            aria-pressed={h().blocked}
                            title={h().mine ? (h().blocked ? "Blocked. Tap again to confirm." : h().name + " takes " + h().dmg + ". Tap to block.") : h().name + " takes " + h().dmg}
                            onClick={() => tapHit(h().i)}
                        >
                            <span class="name">{h().name}</span>
                            <span class="portrait">
                                <Show when={h().target !== -1} fallback={<Wax class="face" icon="dragon" />}>
                                    <Wax class="face" kind={DWARF_SEAL[h().target]}>
                                        {DWARF_LETTER[h().target]}
                                    </Wax>
                                </Show>
                                <Wax class="dmg" kind="blood">
                                    −{h().dmg}
                                </Wax>
                            </span>
                            <Show when={h().kind}>
                                <span class="by">
                                    <Icon name={h().kind} />
                                    {KIND_NAME[h().kind]}
                                    <Show when={h().by !== undefined}>
                                        <b> · {DWARF_LETTER[h().by]}</b>
                                    </Show>
                                </span>
                            </Show>
                            <span class="stamp">
                                <Icon name={h().defence} />
                                Blocked
                            </span>
                        </button>
                    )}
                </Index>
            </div>
            <Show when={props.blocking}>
                <div class="buttons">
                    <Show when={props.anyBlocked}>
                        <button type="button" class="btn" onClick={dropBlocks}>
                            Cancel
                        </button>
                        <button type="button" class="btn block" onClick={answerAttack}>
                            <Icon name={props.hits[0].defence} />
                            Block
                        </button>
                    </Show>
                    <Show when={!props.anyBlocked}>
                        <button type="button" class="btn danger" onClick={answerAttack}>
                            <Icon name="drop" />
                            Take the hits
                        </button>
                    </Show>
                </div>
            </Show>
        </>
    );
}
