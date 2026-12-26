import { polygonFrame, signedArea } from './polygon';
import type { SolidEntity } from './sketch';
import { distance } from './vec';

/** Exact sweep properties in mm² and mm³, independent of tessellation. */
export function solidProperties({ corners, depth }: SolidEntity) {
  const frame = polygonFrame(corners);
  if (!frame) return null;
  const area = Math.abs(signedArea(frame.points));
  const perimeter = corners.reduce((total, p, i) =>
    total + distance(p, corners[(i + 1) % corners.length]), 0);
  return {
    volume: area * Math.abs(depth),
    surfaceArea: 2 * area + perimeter * Math.abs(depth),
  };
}
