import type { Entity } from './sketch';
import { solidMeshes, type Triangle } from './solid-mesh';
import { solidProperties } from './solid-properties';
import { cross, dot, isFinite3, length, scale, sub, v3, type Vec3 } from './vec';

function writeBody(view: DataView, start: number, faces: Triangle[], expectedVolume: number): number {
  let sixVolume = 0;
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
  // Sum signed tetrahedra relative to a local point to avoid cancellation
  // when the model sits far from the world origin.
  const origin = round(faces[0][0]);
  for (const face of faces) {
    const [a, b, c] = face.map(round);
    const normal = cross(sub(b, a), sub(c, a));
    if (!isFinite3(normal) || !length(normal)) throw new Error('A face collapses at STL precision');
    sixVolume += dot(sub(a, origin), normal);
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
  const volume = sixVolume / 6;
  if (!Number.isFinite(volume) || volume <= 0 || Math.abs(volume - expectedVolume) > expectedVolume * 0.01) {
    throw new Error('STL precision changes solid volume by over 1%. Move the model closer to the origin.');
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
  for (const { body, faces } of meshes) {
    const properties = solidProperties(body);
    if (!properties || !Number.isFinite(properties.volume) || properties.volume <= 0) {
      throw new Error('Invalid solid volume');
    }
    cursor = writeBody(view, cursor, faces, properties.volume);
  }
  return { buffer, solids: meshes.length, triangles, skipped: entities.length - meshes.length };
}
