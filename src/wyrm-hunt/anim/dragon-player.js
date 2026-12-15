import * as THREE from "three";
import { ease } from "./bake.js";
import { CLIP_START_AFTER } from "./dragon-clips.js";
import { dragonStates } from "./dragon-states.js";

export function dragonPlayer(mixer, clips) {
    const actions = {};
    for (const clip of Object.values(clips)) {
        const action = mixer.clipAction(clip);
        if (!clip.userData.loop) {
            action.setLoop(THREE.LoopOnce, 1);
            action.clampWhenFinished = true;
        }
        actions[clip.name] = action;
    }
    let current = actions.idle.play();
    const active = new Map([[current, 1]]);
    let elapsed = 0;
    let duration = 0;
    const states = dragonStates((to, from) => {
        for (const action of active.keys()) active.set(action, action.getEffectiveWeight());
        current = actions[to];
        const start = CLIP_START_AFTER[from + ">" + to] || 0;
        if (!active.has(current) || !current.getClip().userData.loop) {
            current.reset();
            current.time = start;
            current.setEffectiveWeight(active.get(current) || 0).play();
            active.set(current, current.weight);
        }
        elapsed = 0;
        duration = to === "hurt" || start > 0 ? 0.1 : 0.2;
    });

    function update(dt) {
        if (active.size > 1) {
            elapsed += dt;
            const blend = ease(elapsed / duration);
            for (const [action, start] of active) {
                if (blend === 1 && action !== current) {
                    action.stop();
                    active.delete(action);
                } else action.setEffectiveWeight(start * (1 - blend) + (action === current ? blend : 0));
            }
        }
        mixer.update(dt);
        if (current.paused && states.current !== "fall") states.send("finished");
    }
    return { actions, states, update };
}
