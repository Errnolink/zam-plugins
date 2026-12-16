// When a game ends, the board plays its closing scene while the picture fades to grey; then
// the result appears on a band across the board, with the next steps below it.
import { SIDE_DWARVES } from "../rules.js";
import { hideEnding, showEnding } from "../view/store.js";
import { nameOf } from "./members.js";
import { isDone, seatOf } from "./room.js";
import { me, ui, view } from "./state.js";

export const ENDING_DELAY = 3200; // ms between the winning move's scene starting on the board and the result
let endingTimer = 0;

/** Shows the result of the open game once its closing scene has played; hides it otherwise. */
export function scheduleEnding(g) {
    if (!g || !isDone(g) || g.cancelled) {
        cancelEnding();
        return;
    }
    if (view.endFor === g.gid) return;
    view.endFor = g.gid;
    armEnding(g);
}

/** Waits until ui.endingAt, which moves later when the winning move waits for the dragon to land (see playFx), then shows the result. */
function armEnding(g) {
    endingTimer = setTimeout(() => {
        if (ui.endingAt > performance.now()) armEnding(g);
        else if (view.gid === g.gid) showEnding(resultOf(g));
    }, Math.max(0, ui.endingAt - performance.now()));
}

export function cancelEnding() {
    clearTimeout(endingTimer);
    hideEnding();
}

/** The title and the one line of the result, for the player (or a watcher) of game `g`. */
function resultOf(g) {
    const slot = seatOf(g, me);
    const st = g.state;
    const won = slot !== -1 && st.winner === slot;
    const title = slot === -1 ? (st.winner === SIDE_DWARVES ? "Dwarves win" : "Dragon wins") : won ? "Victory" : "Defeat";
    return { title, reason: endingReason(g), won: slot === -1 || won };
}

/** One line on how the game ended, in the players' terms. */
function endingReason(g) {
    const st = g.state;
    if (g.resignedBy !== -1 && g.resignedBy !== undefined) return nameOf(g.players[g.resignedBy]) + " resigned.";
    if (st.winner === SIDE_DWARVES) return "The dwarves brought the dragon down.";
    if (st.reason === "time") return "The dwarves spent every card; the dragon gets away.";
    return "No dwarf is left standing.";
}
