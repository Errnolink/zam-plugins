import { clipPlayer } from "./clip-player.js";

export function dwarfPlayer(mixer, clips, idle) {
    const player = clipPlayer(mixer, clips);
    let state;
    let next;
    let action;
    function play(name, { loop = false, then, hold = false, speed = 1, snap = false } = {}) {
        if (state === "fallen" && !snap) return;
        const death = name.startsWith("Death_A");
        state = death ? "fallen" : loop ? "loop" : hold ? "held" : "playing";
        next = then || idle;
        const fade = snap ? 0 : name === "Hit_A" || name === "Block" ? 0.09 : 0.16;
        action = player.play(name, { loop, speed, fade });
        if (snap) {
            action.time = action.getClip().duration * (death ? 1 : Math.random());
            player.update(0);
        }
    }
    function reset() {
        play(idle, { loop: true, snap: true });
    }
    reset();
    return {
        play,
        reset,
        get state() { return state; },
        get current() { return action; },
        update(dt) {
            if (player.update(dt) && state === "playing") play(next, { loop: next === idle || next === "Cheer" });
        },
    };
}
