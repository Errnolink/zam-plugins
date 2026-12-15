import { clipPlayer } from "./clip-player.js";
import { CLIP_START_AFTER } from "./dragon-clips.js";
import { dragonStates } from "./dragon-states.js";

export function dragonPlayer(mixer, clips) {
    const { actions, play, update } = clipPlayer(mixer, clips);
    const falls = Object.keys(actions).filter((name) => name.startsWith("fall"));
    let finish = "fall";
    play("idle", { loop: true });
    const states = dragonStates((to, from) => {
        const start = CLIP_START_AFTER[from + ">" + to] || 0;
        if (to === "fall") finish = falls[Math.floor(Math.random() * falls.length)];
        play(to === "fall" ? finish : to, { start, loop: actions[to].getClip().userData.loop, fade: to === "hurt" || start > 0 ? 0.1 : 0.2 });
    });

    return {
        actions,
        states,
        update(dt) {
            if (update(dt) && states.current !== "fall") states.send("finished");
        },
        snap(name) {
            states.send("reset");
            if (name === "fall") states.send("fall");
            play(name === "fall" ? finish : name, { fade: 0, loop: name === "idle", start: name === "fall" ? actions.fall.getClip().duration : 0 });
            update(0);
        },
    };
}
