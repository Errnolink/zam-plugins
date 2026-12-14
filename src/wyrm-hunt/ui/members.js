// Room members: display names, avatars and the name pill.
import { ZamWidget } from "../widget-api.js";
import { escapeHtml } from "./dom.js";
import { hostRequest } from "./host.js";
import { refreshView } from "../view/store.js";
import { avatarImg, avatarMxc, CAP_DOWNLOAD, displayNames } from "./state.js";

function localpart(userId) {
    return (
        String(userId || "")
            .replace(/^@/, "")
            .split(":")[0] || "someone"
    );
}
export function nameOf(userId) {
    return displayNames.get(userId) || localpart(userId);
}
export function takeMember(ev) {
    if (!ev || ev.type !== "m.room.member" || typeof ev.state_key !== "string")
        return false;
    const c = ev.content || {};
    const u = ev.state_key;
    const dn =
        typeof c.displayname === "string"
            ? c.displayname.trim().slice(0, 64)
            : "";
    const av =
        typeof c.avatar_url === "string" && c.avatar_url.startsWith("mxc://")
            ? c.avatar_url
            : "";
    const before = displayNames.get(u) + "\n" + avatarMxc.get(u);
    if (dn) displayNames.set(u, dn);
    else displayNames.delete(u);
    if (av) avatarMxc.set(u, av);
    else avatarMxc.delete(u);
    return before !== displayNames.get(u) + "\n" + avatarMxc.get(u);
}
function loadAvatar(mxc) {
    if (avatarImg.has(mxc) || !ZamWidget.hasCapability(CAP_DOWNLOAD)) return;
    avatarImg.set(mxc, null);
    hostRequest("org.matrix.msc4039.download_file", { content_uri: mxc })
        .then((r) => {
            const f = r && r.file;
            if (!f) return;
            const blob = f instanceof Blob ? f : new Blob([f]);
            if (blob.size > 8 * 1024 * 1024) return;
            avatarImg.set(mxc, URL.createObjectURL(blob));
            refreshView();
        })
        .catch(() => {});
}
/**
 * What a member's avatar shows: their initial on a colour from their user id, and their
 * picture once it has loaded (the view redraws then).
 */
export function avatarOf(userId) {
    const name = nameOf(userId);
    let h = 0;
    for (const ch of String(userId)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const mxc = avatarMxc.get(userId);
    if (mxc) loadAvatar(mxc);
    return {
        initial: Array.from(name)[0].toUpperCase(),
        colour: "hsl(" + (h % 360) + " 45% 42%)",
        src: (mxc && avatarImg.get(mxc)) || null,
    };
}
export function userPill(userId) {
    return (
        '<a href="https://matrix.to/#/' +
        escapeHtml(userId) +
        '">' +
        escapeHtml(nameOf(userId)) +
        "</a>"
    );
}
