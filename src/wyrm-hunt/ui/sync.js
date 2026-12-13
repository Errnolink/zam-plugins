// Theme and loading the room's history.
import { ZamWidget } from "../widget-api.js";
import { draw } from "./board-view.js";
import { markGamesRead, renderLobby, showLobbyNote } from "./lobby.js";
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
export async function loadRoom() {
    // The games read is what the lobby waits for. The redactions are read at the same
    // time and applied after the games, so a deleted game never stays listed.
    const gamesRead = ZamWidget.readEvents(EVENT_TYPE, 600)
        .then((events) => {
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
            renderLobby();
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
    renderLobby();
}
