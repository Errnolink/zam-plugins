// The source of the "wyrm-assets" module that board/models.js imports: modelBytes(name)
// returns a model's gzipped bytes. The single-file widget carries the models inside its
// script as base64; the web build fetches them as files of their own.

/** The model names, in the order board/models.js loads them. */
export const MODEL_NAMES = ["dragon", "barbarian", "knight", "rogue", "scenery"];

/**
 * The module for the single-file widget. `cached` is the build cache's module of base64
 * strings (`export const dragon = "..."`, one per model).
 */
export function inlineModelSource(cached) {
    return `${cached}
const DATA = { ${MODEL_NAMES.join(", ")} };
export async function modelBytes(name) {
    const text = atob(DATA[name]);
    const bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    return bytes.buffer;
}`;
}

/** The module for the web build. `files` maps each model name to its address, relative to the page. */
export function fetchedModelSource(files) {
    return `const FILES = ${JSON.stringify(files)};
export async function modelBytes(name) {
    const response = await fetch(FILES[name]);
    if (!response.ok) throw new Error("HTTP " + response.status + " for " + FILES[name]);
    return response.arrayBuffer();
}`;
}

/** The gzipped bytes of each model, read back from the build cache's module of base64 strings. */
export function cachedModelBytes(cached) {
    const out = {};
    for (const [, name, base64] of cached.matchAll(/export const (\w+) = "([^"]*)";/g)) out[name] = Buffer.from(base64, "base64");
    return out;
}
