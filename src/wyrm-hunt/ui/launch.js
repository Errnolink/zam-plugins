// Opening a game from a message that launched the widget.
import { ZamGames } from "../zam-games.js";
import { openGame } from "./screens.js";
import { readWholeGame } from "./sync.js";
import { games, ui } from "./state.js";

// a v1 game id (hex) or a v2 game id (the genesis event id, "$...")
const V1_ID = /^[0-9a-f]{8,32}$/;
const V2_ID = /^\$[A-Za-z0-9_\-+\/=.:]{4,255}$/;

export function parseLaunch(raw) {
    if (!raw) return null;
    if (typeof raw === "object")
        return typeof raw.game === "string" ? raw.game : null;
    try {
        const o = JSON.parse(raw);
        if (o && typeof o.game === "string") return o.game;
    } catch (_) {}
    return V1_ID.test(raw) || V2_ID.test(raw) ? raw : null;
}
export function launch(gid) {
    if (!gid) return;
    if (games.has(gid)) {
        ui.pendingLaunch = null;
        openGame(gid);
        return;
    }
    ui.pendingLaunch = gid;
    // a v2 game that is not loaded yet is read on its own, then opened if it came
    if (ZamGames.isV2Id(gid)) {
        readWholeGame(gid).then(() => {
            if (ui.pendingLaunch === gid && games.has(gid)) {
                ui.pendingLaunch = null;
                openGame(gid);
            }
        });
    }
}
