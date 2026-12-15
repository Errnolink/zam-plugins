// The lobby: pick a side, start a practice or room game, and the room's games in three lists.
import { createSignal, For, Show } from "solid-js";
import { sound } from "../audio.js";
import { startPractice, startRoomGame } from "../ui/actions.js";
import { nameOf } from "../ui/members.js";
import { gameStatus, isDone, seatOf } from "../ui/room.js";
import { openGame } from "../ui/screens.js";
import { games, me, ui } from "../ui/state.js";
import { Avatar, Icon, MusicToggle, SoundToggle, Wax, torn } from "./parts.jsx";
import { chosenLevel, chosenSide, gamesLoaded, lobbyNote, setChosenLevel, setChosenSide, setWantInvite, toggleRules, wantInvite, watch } from "./store.js";

const SIDES = [
    {
        side: 0,
        name: "The Dragon",
        blurb: "Trapped in the valley. Burn, bite and fly until the hunters break.",
        roster: () => ["bite", "fire", "flight", "guard"].map((k) => <Wax icon={k} />),
    },
    {
        side: 1,
        name: "The Dwarves",
        blurb: "Archer, Warden and Netter. Pin the beast down and bleed it dry.",
        roster: () => [
            <Wax kind="archer">A</Wax>,
            <Wax kind="warden">W</Wax>,
            <Wax kind="netter">N</Wax>,
        ],
    },
];

export function Lobby() {
    const [starting, setStarting] = createSignal(false);
    const lists = () => {
        watch();
        const mine = [];
        const open = [];
        const done = [];
        const all = Array.from(games.values()).sort((a, b) => b.ts - a.ts);
        for (const g of all) {
            if (g.merged) continue;
            const slot = seatOf(g, me);
            if (isDone(g)) {
                if (slot !== -1 && !g.cancelled) done.push(g);
            } else if (slot !== -1) mine.push(g);
            else if (g.players.indexOf(null) !== -1 && g.creator !== me) open.push(g);
        }
        return { mine, open, done: done.slice(0, 10) };
    };
    const challenge = async () => {
        setStarting(true);
        await startRoomGame(chosenSide());
        setStarting(false);
    };
    return (
        <section class="lobby">
            <header class="paper burnt title-banner" ref={torn("tblr", 6, 3)}>
                <h1>Wyrm Hunt</h1>
                <p>A dragon against three dwarves, for two players</p>
            </header>
            <div class="side-pick" role="radiogroup" aria-label="Play as">
                <For each={SIDES}>{(s) => <SideCard {...s} />}</For>
                <Wax kind="gilt" class="versus">
                    vs
                </Wax>
            </div>
            <div class="paper lobby-ledger" ref={torn("t", 5, 17)}>
                <div class="bar">
                    <button type="button" class="btn primary big" title="A game against the computer on this device only" onClick={() => startPractice(chosenSide(), chosenLevel())}>
                        Practice
                    </button>
                    <span class="seg" role="radiogroup" aria-label="Computer strength" title="How well the computer plays in practice games">
                        <For each={["easy", "medium", "hard"]}>
                            {(level) => (
                                <label>
                                    <input type="radio" name="level" checked={chosenLevel() === level} onChange={() => setChosenLevel(level)} />
                                    <span>{level[0].toUpperCase() + level.slice(1)}</span>
                                </label>
                            )}
                        </For>
                    </span>
                    <button type="button" class="btn big" disabled={starting()} onClick={challenge}>
                        Challenge the room
                    </button>
                    <label class="check">
                        <input type="checkbox" checked={wantInvite()} onChange={(e) => setWantInvite(e.currentTarget.checked)} /> Post an invite
                    </label>
                    <span class="spacer" />
                    <button type="button" class="btn" onClick={toggleRules}>
                        <Icon name="rules" />
                        Rules
                    </button>
                    <MusicToggle />
                    <SoundToggle />
                </div>
                <Show when={lobbyNote()}>{(note) => <p class={"note" + (note().isError ? " err" : "")}>{note().text}</p>}</Show>
                <div class="lists">
                    <GameList title="Your games" idle="No games yet." games={lists().mine} />
                    <GameList title="Open challenges" idle="Nobody is waiting for a player." games={lists().open} />
                    <GameList title="Finished" idle="No finished games." games={lists().done} />
                </div>
            </div>
        </section>
    );
}

/** One half of the side picker: the side's picture, name and pieces. */
function SideCard(props) {
    const art = () => {
        watch();
        return ui.board3d ? ui.board3d.cardArt("side" + props.side) : null;
    };
    const chosen = () => chosenSide() === props.side;
    return (
        <button
            type="button"
            role="radio"
            aria-checked={chosen()}
            class={"side-card " + (props.side ? "dwarves" : "dragon") + (chosen() ? " chosen" : "")}
            onPointerEnter={() => sound("hover", { v: 0.25, gap: 60 })}
            onClick={() => setChosenSide(props.side)}
        >
            <Show when={art()}>
                <img src={art()} alt="" />
            </Show>
            <span class="text">
                <span class="name">{props.name}</span>
                <span class="blurb">{props.blurb}</span>
                <span class="roster">{props.roster()}</span>
            </span>
        </button>
    );
}

function GameList(props) {
    return (
        <section>
            <h2>{props.title}</h2>
            <Show when={props.games.length} fallback={<p class="entry-empty">{gamesLoaded() ? props.idle : "Looking for games..."}</p>}>
                <ul>
                    <For each={props.games}>{(g) => <GameEntry game={g} />}</For>
                </ul>
            </Show>
        </section>
    );
}

/** A game in a list: the other player's face, who plays what, and where the game stands. */
function GameEntry(props) {
    const info = () => {
        watch();
        const g = props.game;
        const slot = seatOf(g, me);
        const other = g.players[1 - slot];
        const vs =
            slot === -1
                ? (g.players[0] ? nameOf(g.players[0]) : "Open seat") + " vs " + (g.players[1] ? nameOf(g.players[1]) : "Open seat")
                : (slot === 0 ? "Dragon" : "Dwarves") + ", " + (other ? "vs " + nameOf(other) : "waiting for an opponent");
        return { vs, status: gameStatus(g), face: slot === -1 ? g.players[0] || g.players[1] : other };
    };
    return (
        <li>
            <button type="button" class="entry" onClick={() => openGame(props.game.gid)}>
                <Show when={info().face} fallback={<span class="avatar empty" aria-hidden="true" />}>
                    <Avatar user={info().face} />
                </Show>
                <span class="what">{info().vs}</span>
                <span class={"tag" + (info().status.go ? " go" : "")}>{info().status.text}</span>
            </button>
        </li>
    );
}
