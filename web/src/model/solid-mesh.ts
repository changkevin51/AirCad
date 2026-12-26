import { triangulatePolygon } from './polygon';
import { extrusionOffset, type Entity, type ExtrusionEntity, type PrismEntity } from './sketch';
import { add, cross, dot, sub, type Vec3 } from './vec';

export type Triangle = [Vec3, Vec3, Vec3];

function mesh(body: ExtrusionEntity | PrismEntity): Triangle[] {
  const offset = extrusionOffset(body);
  const ring = [...body.corners];
  const caps = triangulatePolygon(ring);
  if (caps.length !== ring.length - 2 || !caps.length) throw new Error('Invalid solid outline');

  // Orient by sweep direction. A concave profile's center can lie outside the solid.
  const [p, q, r] = caps[0];
  if (dot(cross(sub(q, p), sub(r, p)), offset) < 0) {
    ring.reverse();
    for (const face of caps) [face[1], face[2]] = [face[2], face[1]];
  }
  const top = (p: Vec3) => add(p, offset);
  const triangles: Triangle[] = [];
  for (const [a, b, c] of caps) {
    triangles.push([a, c, b], [top(a), top(b), top(c)]);
  }
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    triangles.push([a, b, top(b)], [a, top(b), top(a)]);
  });
  return triangles;
}


export function solidMeshes(entities: readonly Entity[]) {
  const bodies = entities.filter(e => e.type === 'extrusion' || e.type === 'prism');
  if (!bodies.length) throw new Error('Extrude a closed outline before exporting');
  return bodies.map(body => ({ id: body.id, faces: mesh(body) }));
}
