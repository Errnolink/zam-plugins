// Sound and banners for what just happened in a game.
import { Sfx } from "../sfx.js";
import { sound } from "../audio.js";
import { showTurnBand } from "../view/store.js";
import { ENDING_DELAY } from "./ending.js";
import { seatOf } from "./room.js";
import { curGame } from "./screens.js";
import { FX_SOUND, me, ui } from "./state.js";

export function playFx(fx, winner) {
    const seen = new Set();
    for (const f of fx || []) {
        const name = FX_SOUND[f.t];
        if (name && !seen.has(name)) {
            seen.add(name);
            Sfx.play(name);
        }
    }
    if (winner !== undefined && winner !== null && winner !== -1) {
        const mine = seatOf(curGame() || { players: [] }, me);
        Sfx.later(250, mine === -1 || winner === mine ? "win" : "lose");
    }
    const g = curGame();
    const reason = g && g.state ? g.state.reason : undefined;
    const turn = (fx || []).find((f) => f.t === "turn");
    if (turn && g && (winner === undefined || winner === null || winner === -1)) turnSplash(g, turn.side);
    if (winner !== undefined && winner !== null && winner !== -1) ui.endingAt = performance.now() + ENDING_DELAY;
    if (ui.board3d) ui.board3d.play(fx, winner === -1 ? undefined : winner, reason);
}

/** A band across the board when the turn passes, so nobody misses whose move it is. */
function turnSplash(g, side) {
    const mine = side === seatOf(g, me);
    showTurnBand(mine ? "Your turn" : side === 0 ? "The dragon's turn" : "The dwarves' turn", mine);
    if (mine) sound("lock", { v: 0.5, rate: 0.8 });
}
