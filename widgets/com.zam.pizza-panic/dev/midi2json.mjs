// Parses a MIDI file into note events for the widget: [start ms, note, velocity,
// duration ms, channel], sorted, with the whole-song length. Handles CWS (zlib)
// MIDI, running status, multiple tracks and tempo meta.
import { readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

const path = process.argv[2];
const out = process.argv[3];
const raw = readFileSync(path);
const sig = raw.toString("latin1", 0, 4);
let body;
let trackStart;
if (sig === "CWS") {
    body = inflateSync(raw.slice(8));
    trackStart = 6;
} else {
    body = raw;
    trackStart = 14;
}

function vl(b, p) {
    let v = 0;
    for (;;) {
        const x = b[p++];
        v = (v << 7) | (x & 127);
        if (!(x & 128)) return [v, p];
    }
}

const notes = [];
let p = trackStart;
while (p + 8 <= body.length) {
    const id = body.toString("latin1", p, p + 4);
    const len = body.readUInt32BE(p + 4);
    if (id !== "MTrk") {
        p += 8 + len;
        continue;
    }
    const tr = body.slice(p + 8, p + 8 + len);
    p += 8 + len;
    let pos = 0;
    let tick = 0;
    let ppq = 480;
    let usPerQ = 500000;
    let running = 0;
    const open = new Map();
    const out2 = [];
    while (pos < tr.length) {
        const [delta, np] = vl(tr, pos);
        pos = np;
        tick += delta;
        let status = tr[pos];
        if (status < 0x80) status = running;
        else {
            pos++;
            running = status;
        }
        if (status === 0xff) {
            const meta = tr[pos++];
            const [mlen, np2] = vl(tr, pos);
            pos = np2;
            const data = tr.slice(pos, pos + mlen);
            pos += mlen;
            if (meta === 0x51) usPerQ = (data[0] << 16) | (data[1] << 8) | data[2];
        } else if (status === 0xf0 || status === 0xf7) {
            const [mlen, np2] = vl(tr, pos);
            pos = np2 + mlen;
        } else if ((status & 0xf0) === 0x90) {
            const note = tr[pos++];
            const vel = tr[pos++];
            const k = (status & 0x0f) * 128 + note;
            if (vel === 0) {
                const o = open.get(k);
                if (o) {
                    out2.push([o.start, note, o.vel, tick - o.start, status & 0x0f]);
                    open.delete(k);
                }
            } else open.set(k, { start: tick, vel });
        } else if ((status & 0xf0) === 0x80) {
            const note = tr[pos++];
            pos++;
            const k = (status & 0x0f) * 128 + note;
            const o = open.get(k);
            if (o) {
                out2.push([o.start, note, o.vel, tick - o.start, status & 0x0f]);
                open.delete(k);
            }
        } else {
            pos += (status & 0xf0) === 0xc0 || (status & 0xf0) === 0xd0 ? 1 : 2;
        }
    }
    const msPerTick = usPerQ / 1000 / ppq;
    for (const [s, n, v, d, c] of out2) notes.push([Math.round(s * msPerTick), n, v, Math.round(d * msPerTick), c]);
}
notes.sort((a, b) => a[0] - b[0]);
const length = notes.reduce((m, e) => Math.max(m, e[0] + e[3]), 0);
writeFileSync(out, JSON.stringify({ events: notes, length }));
console.log("events", notes.length, "length ms", length, "json bytes", JSON.stringify(notes).length);