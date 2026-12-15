// Theme and loading the room's history.
import { ZamWidget } from "../widget-api.js";
import { draw } from "./board-view.js";
import { markGamesRead, refreshView, showLobbyNote } from "../view/store.js";
import { revealDue } from "./moves.js";
import { ingestRedaction } from "./redact.js";
import { ingest } from "./room.js";
import { EVENT_TYPE, ui } from "./state.js";

export function applyTheme(name) {
    document.documentElement.setAttribute(
        "data-theme",
        name === "dark" ? "dark" : "light",
    );
    if (ui.board3d) ui.board3d.setTheme(name === "dark");
    draw();
}
const byTs = (a, b) =>
    (Number(a.origin_server_ts) || 0) - (Number(b.origin_server_ts) || 0);

export async function loadRoom() {
    let fullRead = false;
    // A quick read of the newest few events runs alongside the full read below and
    // fills the lobby at once; the full read then adds the older games. From the quick
    // read only games that start inside it are taken: an older game's later events
    // alone would build it from the middle.
    ZamWidget.readEvents(EVENT_TYPE, 100)
        .then((events) => {
            if (fullRead) return;
            const whole = new Set();
            for (const ev of events) {
                const c = ev && ev.content;
                if (c && c.kind === "new" && typeof c.game === "string")
                    whole.add(c.game);
            }
            if (whole.size === 0) return;
            events
                .filter((ev) => whole.has(ev.content && ev.content.game))
                .sort(byTs)
                .forEach((ev) => ingest(ev, false));
            refreshView();
        })
        .catch(() => {
            /* the full read reports failures */
        });
    // The games read is what the lobby waits for. The redactions are read at the same
    // time and applied after the games, so a deleted game never stays listed.
    const gamesRead = ZamWidget.readEvents(EVENT_TYPE, 600)
        .then((events) => {
            fullRead = true;
            events
                .slice()
                .sort(
                    (a, b) =>
                        (Number(a.origin_server_ts) || 0) -
                        (Number(b.origin_server_ts) || 0),
                )
                .forEach((ev) => ingest(ev, false));
        })
        .catch(() =>
            showLobbyNote("Could not load the games in this room.", true),
        )
        .then(() => {
            // The host answers once its search of the room is over, so only now may an empty list say there are no games.
            markGamesRead();
            refreshView();
        });
    const redsRead = ZamWidget.readEvents("m.room.redaction", 400).catch(
        () => [],
    );
    await gamesRead;
    const reds = await redsRead;
    reds.slice()
        .sort(
            (a, b) =>
                (Number(a.origin_server_ts) || 0) -
                (Number(b.origin_server_ts) || 0),
        )
        .forEach(ingestRedaction);
    revealDue();
    refreshView();
}
