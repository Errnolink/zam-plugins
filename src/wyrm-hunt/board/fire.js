// The dragon's fire: the flame texture and the FireBurst particle effect.

import * as THREE from "three";
import { smooth } from "./geometry.js";

const SPEED = 6.4;
const EMISSION = 0.66;
const FORK = 0.58;

let flameTexture = null;

/** The glow of one flame or spark, made once and shared by the fire and every spark burst. */
export function fireTexture() {
    if (flameTexture) return flameTexture;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,220,1)");
    grad.addColorStop(0.3, "rgba(255,190,60,0.9)");
    grad.addColorStop(0.7, "rgba(230,70,20,0.35)");
    grad.addColorStop(1, "rgba(120,20,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    flameTexture = new THREE.CanvasTexture(c);
    flameTexture.colorSpace = THREE.SRGBColorSpace;
    return flameTexture;
}

/**
 * How each dwarf in a line of fire meets the flames, nearest the dragon first. `blocked[i]`
 * says whether the i-th dwarf in the line blocks. A dwarf who blocks with someone behind him
 * ducks, and the fire passes over his head on to them; the last dwarf in the line turns the
 * fire aside to both sides when he blocks. A dwarf who does not block is hit, and the fire
 * goes on through him. A ducking dwarf throws himself flat on his stomach, and the fire passes
 * over him.
 *
 * @param {boolean[]} blocked
 * @returns {("hit" | "duck" | "deflect")[]}
 */
export function fireReactions(blocked) {
    return blocked.map((b, i) => (!b ? "hit" : i < blocked.length - 1 ? "duck" : "deflect"));
}

export class FireBurst {
    constructor(scene, texture) {
        this.count = 280;
        this.geo = new THREE.BufferGeometry();
        this.pos = new Float32Array(this.count * 3);
        this.colour = new Float32Array(this.count * 3);
        this.size = new Float32Array(this.count);
        this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
        this.geo.setAttribute("color", new THREE.BufferAttribute(this.colour, 3));
        this.geo.setAttribute("particleSize", new THREE.BufferAttribute(this.size, 1));
        const material = new THREE.PointsMaterial({
            map: texture,
            size: 0.8,
            vertexColors: true,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        });
        // each particle has its own size: PointsMaterial has one size for all of them
        material.onBeforeCompile = (shader) => {
            shader.vertexShader = shader.vertexShader
                .replace("void main() {", "attribute float particleSize;\nvoid main() {")
                .replace("gl_PointSize = size;", "gl_PointSize = size * particleSize;");
        };
        this.points = new THREE.Points(this.geo, material);
        this.points.frustumCulled = false;
        this.points.visible = false;
        scene.add(this.points);
        this.seeds = Array.from({ length: this.count }, () => [Math.random(), Math.random() - 0.5, Math.random() - 0.5]);
        this.point = new THREE.Vector3();
        this.t = -1;
    }

    start(from, to, shield) {
        this.from = from.clone();
        const target = shield ?? to;
        this.along = target.clone().sub(from);
        const distance = this.along.length();
        this.along.normalize();
        this.side = new THREE.Vector3(-this.along.z, 0, this.along.x).normalize();
        this.split = shield ? distance : Infinity;
        this.length = distance + (shield ? FORK : 0.4);
        this.points.material.opacity = 0;
        this.t = 0;
        this.points.visible = true;
    }

    distance(position) {
        const horizontal = this.along.x ** 2 + this.along.z ** 2;
        return Math.max(0, ((position.x - this.from.x) * this.along.x + (position.z - this.from.z) * this.along.z) / horizontal);
    }

    arrival(position) {
        return this.distance(position) / SPEED;
    }

    stop() {
        this.t = -1;
        this.points.visible = false;
    }

    tick(dt) {
        if (this.t < 0) return;
        this.t += dt;
        const life = EMISSION + this.length / SPEED;
        if (this.t >= life) return this.stop();
        const p = this.point;
        for (let i = 0; i < this.count; i++) {
            const [phase, sx, sy] = this.seeds[i];
            const travel = (this.t - phase * EMISSION) * SPEED;
            if (travel < 0 || travel >= this.length) {
                this.hide(i);
                continue;
            }
            const past = Math.max(0, travel - this.split);
            const branch = past / FORK;
            const forward = travel - past + past * Math.SQRT1_2;
            const lateral = (sx < 0 ? -1 : 1) * past * Math.SQRT1_2;
            const age = travel / this.length;
            p.copy(this.from).addScaledVector(this.along, forward);
            p.addScaledVector(this.side, lateral + sx * 0.15);
            p.y += sy * 0.085;
            p.toArray(this.pos, i * 3);
            this.paint(i, age);
            this.size[i] *= 1 - smooth(branch * branch);
        }
        this.geo.attributes.position.needsUpdate = true;
        this.geo.attributes.color.needsUpdate = true;
        this.geo.attributes.particleSize.needsUpdate = true;
        this.points.material.opacity = Math.min(1, (life - this.t) * 6);
    }

    /** A particle's size and colour at `age`: a small white-hot tongue at the mouth, then a wide orange flame that reddens and dims. */
    paint(i, age) {
        this.size[i] = 0.22 + 0.91 * Math.min(1, age * 2.5);
        const hot = Math.max(0, 1 - age * 3.5);
        const fade = 1 - Math.max(0, age - 0.55) / 0.45;
        this.colour[i * 3] = fade;
        this.colour[i * 3 + 1] = (0.45 + 0.5 * hot) * fade * (1 - age * 0.4);
        this.colour[i * 3 + 2] = (0.12 + 0.6 * hot) * fade;
    }

    hide(i) {
        this.pos[i * 3 + 1] = -50;
        this.size[i] = 0;
    }
}
