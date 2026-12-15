// Small DOM and storage helpers.

export const $ = (id) => document.getElementById(id);
export function storeGet(key) {
    try {
        return window.localStorage.getItem(key);
    } catch (_) {
        return null;
    }
}
export function storeSet(key, value) {
    try {
        window.localStorage.setItem(key, value);
    } catch (_) {}
}
export function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => "&#" + ch.charCodeAt(0) + ";");
}
