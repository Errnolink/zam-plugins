import * as THREE from "three";
import { ease } from "./bake.js";

export function clipPlayer(mixer, clips) {
    const actions = {};
    for (const clip of Object.values(clips)) actions[clip.name] = mixer.clipAction(clip);
    const active = new Map();
    let current;
    let elapsed = 0;
    let duration = 0;

    function play(name, { loop = false, start = 0, fade = 0.2, speed = 1 } = {}) {
        const next = actions[name];
        if (!fade) {
            mixer.stopAllAction();
            active.clear();
        }
        for (const action of active.keys()) active.set(action, action.getEffectiveWeight());
        if (!active.has(next) || !loop) {
            next.reset();
            next.time = start;
            next.setEffectiveWeight(active.get(next) ?? (active.size ? 0 : 1)).play();
            active.set(next, next.weight);
        }
        next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
        next.clampWhenFinished = !loop;
        next.setEffectiveTimeScale(speed);
        current = next;
        elapsed = 0;
        duration = fade;
        return next;
    }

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
        return current.paused;
    }
    return { actions, play, update };
}
