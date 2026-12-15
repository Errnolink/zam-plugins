import { Vector3 } from "three";
import { turn } from "./rig.js";

const origin = new Vector3();
const arm = new Vector3();
const torque = new Vector3();
const gravity = new Vector3(0, -9.81, 0);

export class Hinge {
    constructor(bone, end, axis, min, max, damping, impulse = 0) {
        this.bone = bone;
        this.end = end;
        this.axis = axis;
        this.min = min;
        this.max = max;
        this.damping = damping;
        this.angle = 0;
        this.velocity = impulse;
    }

    step(dt, floor) {
        this.bone.getWorldPosition(origin);
        this.end.getWorldPosition(arm).sub(origin);
        arm.addScaledVector(this.axis, -arm.dot(this.axis));
        const inertia = Math.max(arm.lengthSq(), 0.012);
        arm.applyAxisAngle(this.axis, this.angle);
        const h = dt / 6;
        for (let k = 0; k < 6; k++) {
            const acceleration = torque.crossVectors(arm, gravity).dot(this.axis) / inertia;
            this.velocity += h * (acceleration - this.damping * this.velocity);
            const trial = this.angle + this.velocity * h;
            let next = Math.max(this.min, Math.min(this.max, trial));
            const before = origin.y + arm.y;
            arm.applyAxisAngle(this.axis, next - this.angle);
            const after = origin.y + arm.y;
            if (after < floor && after < before) {
                const correction = (this.angle - next) * Math.min(1, (floor - after) / (before - after));
                next += correction;
                arm.applyAxisAngle(this.axis, correction);
            }
            if (next !== trial) this.velocity *= -0.16;
            this.angle = next;
        }
        turn(this.bone, this.axis, this.angle);
    }
}

export function footprint(root) {
    const p = new Vector3();
    let floor = Infinity, floorZ = 0, left = Infinity, right = -Infinity, front = -Infinity, back = Infinity;
    root.updateMatrixWorld(true);
    root.traverseVisible((mesh) => {
        if (!mesh.isMesh) return;
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
            mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld);
            if (p.y < floor) {
                floor = p.y;
                floorZ = p.z;
            }
            left = Math.min(left, p.x);
            right = Math.max(right, p.x);
            front = Math.max(front, p.z);
            back = Math.min(back, p.z);
        }
    });
    return { floor, floorZ, left, right, front, back };
}
