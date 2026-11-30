import { Matrix4, Quaternion, Vector3 } from "three";
export type FacePoint = { x: number; y: number; z: number };
export function landmarkPoint(point: FacePoint, width: number, height: number) {
  return new Vector3(
    (point.x - 0.5) * width,
    (0.5 - point.y) * height,
    -point.z * width,
  );
}
export function fitEyewear(
  points: FacePoint[],
  width: number,
  height: number,
  previewScale = 1,
) {
  const left = landmarkPoint(points[33], width, height);
  const right = landmarkPoint(points[263], width, height);
  const eyeDistance = left.distanceTo(right);
  const xAxis = right.clone().sub(left).normalize();
  const up = landmarkPoint(points[10], width, height)
    .sub(landmarkPoint(points[152], width, height))
    .normalize();
  const zAxis = new Vector3().crossVectors(xAxis, up).normalize();
  const yAxis = new Vector3().crossVectors(zAxis, xAxis).normalize();
  const position = left.clone().add(right).multiplyScalar(0.5);
  position.z = landmarkPoint(points[168], width, height).z;
  position.addScaledVector(zAxis, eyeDistance * 0.16);
  position.addScaledVector(yAxis, -eyeDistance * 0.015);
  return {
    position,
    rotation: new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(xAxis, yAxis, zAxis),
    ),
    scale: (eyeDistance / 1.32) * previewScale,
    eyeDistance,
  };
}
