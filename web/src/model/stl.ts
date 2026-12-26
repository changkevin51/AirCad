import type { Entity } from './sketch';
import { solidMeshes, type Triangle } from './solid-mesh';
import { cross, isFinite3, length, scale, sub, v3, type Vec3 } from './vec';

function writeBody(view: DataView, start: number, faces: Triangle[]): number {
  const edges = new Set<string>();
  let cursor = start;
  const write = (point: Vec3) => {
    for (const value of [point.x, point.y, point.z]) {
      view.setFloat32(cursor, value, true);
      cursor += 4;
    }
  };
  // Check the coordinates a slicer will read, including precision loss far from the origin.
  const round = (p: Vec3) => v3(Math.fround(p.x), Math.fround(p.y), Math.fround(p.z));
  for (const face of faces) {
    const [a, b, c] = face.map(round);
    const normal = cross(sub(b, a), sub(c, a));
    if (!isFinite3(normal) || !length(normal)) throw new Error('A face collapses at STL precision');
    const keys = [a, b, c].map(p => [p.x, p.y, p.z].join(','));
    keys.forEach((key, i) => {
      const directed = key + '/' + keys[(i + 1) % 3];
      if (edges.has(directed)) throw new Error('Repeated or inconsistently oriented edge');
      edges.add(directed);
    });
    write(scale(normal, 1 / length(normal)));
    write(a);
    write(b);
    write(c);
    cursor += 2; // Zero attribute bytes.
  }
  for (const edge of edges.keys()) {
    const [a, b] = edge.split('/');
    if (!edges.has(b + '/' + a)) throw new Error('Open edge in solid');
  }
  return cursor;
}

export function exportStl(entities: readonly Entity[]) {
  const meshes = solidMeshes(entities);
  const triangles = meshes.reduce((sum, { faces }) => sum + faces.length, 0);
  const buffer = new ArrayBuffer(84 + triangles * 50);
  const view = new DataView(buffer);
  new Uint8Array(buffer).set(new TextEncoder().encode('AirCAD | mm'));
  view.setUint32(80, triangles, true);
  let cursor = 84;
  for (const { faces } of meshes) cursor = writeBody(view, cursor, faces);
  return { buffer, solids: meshes.length, triangles, skipped: entities.length - meshes.length };
}
