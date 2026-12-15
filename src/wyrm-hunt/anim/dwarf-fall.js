import * as THREE from "three";
import { smooth, turnAngle } from "../board/geometry.js";

const variants = [
    [0.98, 1.02, -0.04],
    [-1.12, 0.95, 0.04],
    [1.27, 1.1, 0.05],
    [-0.88, 1.06, -0.04],
    [1.13, 0.89, 0],
];

export function dwarfFall(d, from, now, variant = Math.floor(Math.random() * variants.length)) {
    const [roll, speed, drift] = variants[variant];
    const offset = d.figure.position.clone().sub(from);
    const sector = Math.PI / 3;
    const angle = Math.round(Math.atan2(offset.x, offset.z) / sector) * sector;
    const away = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    const tangent = new THREE.Vector3(away.z, 0, -away.x);
    const yaw = Math.atan2(tangent.x, tangent.z);
    const startYaw = d.root.rotation.y;
    const start = d.root.position.clone();
    const startTilt = d.root.rotation.x;
    const startRoll = d.root.rotation.z;
    const duration = 1.14 / speed;
    let time = now ? duration : 0;
    d.player.play("Death_A", { hold: true, speed, snap: now });
    const point = new THREE.Vector3();
    const origin = new THREE.Vector3();
    const nodes = [];
    d.root.traverseVisible((node) => {
        if (node.isMesh && !d.gear.includes(node)) nodes.push(node);
    });
    return (dt) => {
        time = Math.min(duration, time + dt);
        const t = time * speed;
        const turn = smooth(t / 0.55);
        const slide = smooth((t - 0.05) / 0.84);
        const drop = smooth((t - 0.22) / 0.53);
        const impact = Math.max(0, t - 0.69);
        const bounce = Math.sin(impact * 19) * Math.exp(-10 * impact);
        d.yaw = turnAngle(startYaw, yaw, turn);
        d.root.rotation.set(startTilt * (1 - turn), d.yaw, startRoll * (1 - turn) + roll * (drop + 0.15 * bounce));
        const sink = smooth((t - 0.17) / 0.46);
        d.base.visible = sink < 1;
        d.base.scale.setScalar(1 - sink);
        const stow = smooth((t - 0.08) / 0.26);
        for (const item of d.gear) {
            item.visible = stow < 1;
            item.scale.copy(item.userData.standingScale).multiplyScalar(1 - stow);
        }
        d.root.scale.setScalar(d.size);
        d.root.position.copy(start).multiplyScalar(1 - slide);
        if (t > 0.05) {
            d.figure.updateMatrixWorld(true);
            d.root.getWorldPosition(origin);
            let low = Infinity, inside = Infinity, outside = -Infinity, left = Infinity, right = -Infinity;
            for (const mesh of nodes) {
                const count = mesh.geometry.attributes.position.count;
                for (let i = 0; i < count; i++) {
                    mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).sub(origin);
                    low = Math.min(low, point.y);
                    const radial = point.dot(away);
                    const along = point.dot(tangent);
                    inside = Math.min(inside, radial);
                    outside = Math.max(outside, radial);
                    left = Math.min(left, along);
                    right = Math.max(right, along);
                }
            }
            const scale = Math.min(1, 0.434 / (outside - inside), 0.86 / (right - left));
            const fit = THREE.MathUtils.lerp(1, scale, smooth((t - 0.36) / 0.46));
            d.root.scale.setScalar(d.size * fit);
            const centre = 0.635 - fit * (inside + outside) / 2;
            d.root.position.addScaledVector(away, slide * centre).addScaledVector(tangent, slide * (drift - fit * (left + right) / 2));
            const floor = 0.09 * (1 - sink) - low * fit + 0.006 + 0.035 * Math.max(0, bounce);
            d.root.position.y = THREE.MathUtils.lerp(start.y, floor, smooth((t - 0.05) / 0.22));
        }
        return time >= duration;
    };
}
