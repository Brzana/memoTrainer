import * as THREE from 'three';

/** A flat square with rounded corners, centred on the origin in the XY plane. */
export function roundedSquare(size, radius) {
  const s = size / 2;
  const r = radius;
  const shape = new THREE.Shape();
  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);
  return shape;
}

/** A rounded square outline (frame) used to highlight a sticker. */
export function roundedFrame(outerSize, outerRadius, innerSize, innerRadius) {
  const frame = roundedSquare(outerSize, outerRadius);
  frame.holes.push(roundedSquare(innerSize, innerRadius));
  return frame;
}
