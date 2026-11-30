import assert from "node:assert/strict";
import { Mesh, MeshPhysicalMaterial, Quaternion, Vector3 } from "three";
import { eyewear, disposeObject } from "../components/objects.ts";
import { fitEyewear, landmarkPoint } from "../components/face-tracking.ts";
const camo = eyewear("square", "#888888", false, "camouflage", "mono");
const meshes = [];
camo.traverse((object) => {
  if (object instanceof Mesh) meshes.push(object);
});
const frames = meshes.filter((mesh) => mesh.material.name === "frame");
assert.ok(frames.length >= 3, "frame, bridge and arms exist");
for (const frame of frames) {
  assert.equal(
    frame.material.color.getHexString(),
    "090b0c",
    "camo swatch must not turn the acetate white",
  );
  assert.equal(frame.material.opacity, 1);
}
const lenses = meshes.filter((mesh) => mesh.material.name === "lens");
assert.equal(lenses.length, 2);
assert.ok(
  lenses.every(
    (mesh) =>
      mesh.material instanceof MeshPhysicalMaterial &&
      mesh.material.opacity >= 0.85 &&
      !mesh.material.depthWrite,
  ),
  "sunglasses retain dark lens tint without hiding the second transparent surface",
);
assert.ok(
  frames.some((mesh) => mesh.geometry.type === "ExtrudeGeometry"),
  "acetate has a solid beveled frame",
);
const points = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
points[33] = { x: 0.4, y: 0.45, z: 0 };
points[263] = { x: 0.6, y: 0.45, z: 0 };
points[10] = { x: 0.5, y: 0.2, z: 0 };
points[152] = { x: 0.5, y: 0.8, z: 0 };
points[168] = { x: 0.5, y: 0.43, z: -0.04 };
const fit = fitEyewear(points, 1000, 800);
assert.ok(
  fit.rotation.angleTo(new Quaternion()) < 0.0001,
  "frontal face produces frontal glasses",
);
const eyeCenter = landmarkPoint(points[33], 1000, 800)
  .add(landmarkPoint(points[263], 1000, 800))
  .multiplyScalar(0.5);
assert.ok(
  Math.abs(fit.position.y - eyeCenter.y) < fit.eyeDistance * 0.02,
  "lens centres stay on the eye line",
);
assert.ok(
  fit.position.z > landmarkPoint(points[168], 1000, 800).z,
  "the front stays ahead of the tracked face surface",
);
assert.equal(fitEyewear(points, 1000, 800, 1.2).scale / fit.scale, 1.2);
const crystal = eyewear("square", "#ced1cf", true, "optical", "crystal-silver");
const crystalFrames = [];
crystal.traverse((o) => {
  if (o instanceof Mesh && o.material.name === "frame") crystalFrames.push(o);
});
assert.ok(
  crystalFrames.every(
    (o) => o.material.transparent && o.material.opacity < 0.5,
  ),
);
disposeObject(camo);
disposeObject(crystal);
console.log(
  "Passed 10 try-on geometry, material and alignment regression checks.",
);
