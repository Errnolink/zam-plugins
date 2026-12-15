import { Bone, BoxGeometry, Group, Mesh, Vector3 } from "three";
import { expect, it } from "vitest";
import { Hinge, footprint } from "./ragdoll.mjs";
import { Z } from "./rig.js";

it("lets an unsupported limb drop and settle without passing through the board", () => {
    const root = new Group();
    const joint = new Bone();
    const tip = new Bone();
    root.add(joint);
    joint.add(tip);
    joint.position.y = 0.7;
    tip.position.x = -1;
    const hinge = new Hinge(joint, tip, Z, 0, 1.2, 5);
    const end = new Vector3();
    for (let frame = 0; frame < 45; frame++) {
        joint.quaternion.identity();
        hinge.step(1 / 30, 0.1);
        tip.getWorldPosition(end);
        expect(end.y).toBeGreaterThanOrEqual(0.0999);
        expect(end.distanceTo(joint.position)).toBeCloseTo(1, 6);
    }
    expect(end.y).toBeCloseTo(0.1, 3);
});

it("uses the posed extremities, not hidden attachments or the origin, to clear a tile", () => {
    const body = new Group();
    const arm = new Mesh(new BoxGeometry(2, 0.2, 0.4));
    const hidden = new Mesh(new BoxGeometry(8, 8, 8));
    hidden.visible = false;
    body.add(arm, hidden);
    body.position.set(-0.65, 1.1, 0);
    arm.rotation.z = Math.PI / 2;
    const bounds = footprint(body);
    expect(bounds.floor).toBeCloseTo(0.1);
    expect(bounds.right).toBeCloseTo(-0.55);
    expect(bounds.left).toBeCloseTo(-0.75);
});
