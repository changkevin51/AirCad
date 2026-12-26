import { solidProperties } from './solid-properties';
import { describe, expect, it } from 'vitest';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { exportStl } from './stl';
import { cross, dot, length, sub, v3, type Vec3 } from './vec';
import type { ExtrusionEntity, PrismEntity } from './sketch';

const shapes = [
  { name: 'rectangle', area: 12, points: [[0, 0], [4, 0], [4, 3], [0, 3]] },
  { name: 'concave L', area: 6, points: [[0, 0], [4, 0], [4, 1], [1, 1], [1, 3], [0, 3]] },
  { name: 'triangle', area: 6, points: [[0, 0], [4, 0], [0, 3]] },
];
const planes = [
  (x: number, y: number) => v3(x, y, 0),
  (x: number, y: number) => v3(5, x, y),
  (x: number, y: number) => v3(x + 7, 0.6 * y - 4, 0.8 * y + 3),
];

function body(corners: Vec3[], depth: number): ExtrusionEntity | PrismEntity {
  const id = 'sample';
  if (corners.length === 3) return { type: 'prism', corners: corners as PrismEntity['corners'], depth, id };
  return { type: 'extrusion', corners, depth, id };
}

describe('STL round trip through Three.js', () => {
  for (const { name, area, points } of shapes) {
    for (const [index, plane] of planes.entries()) {
      for (const depth of [-2.5, 2.5]) {
        for (const reverse of [true, false]) {
          it(`${name}, plane ${index}, depth ${depth}, reversed ${reverse}`, () => {
            const ring = points.map(([x, y]) => plane(x, y));
            const { buffer } = exportStl([body(reverse ? ring.reverse() : ring, depth)]);
            const geometry = new STLLoader().parse(buffer);
            const positions = geometry.getAttribute('position');
            const normals = geometry.getAttribute('normal');
            expect(positions.count).toBe(3 * (4 * ring.length - 4));
            const read = (i: number) => v3(positions.getX(i), positions.getY(i), positions.getZ(i));
            let volume = 0;
            for (let i = 0; i < positions.count; i += 3) {
              const a = read(i), b = read(i + 1), c = read(i + 2);
              const normal = v3(normals.getX(i), normals.getY(i), normals.getZ(i));
              const areaVector = cross(sub(b, a), sub(c, a));
              expect(dot(normal, areaVector) / length(areaVector)).toBeCloseTo(1, 5);
              volume += dot(a, cross(b, c)) / 6;
            }
            expect(volume).toBeCloseTo(area * Math.abs(depth), 4);
            const stats = solidProperties(body(ring, depth))!;
            expect(stats.volume).toBeCloseTo(volume, 4);
            const perimeter = ring.length === 3 ? 12 : 14;
            expect(stats.surfaceArea).toBeCloseTo(2 * area + perimeter * Math.abs(depth), 5);
          });
        }
      }
    }
  }
});

const rect = shapes[0].points.map(([x, y]) => v3(x, y, 0));
it('combines bodies, skips flat entities and preserves millimetre bounds', () => {
  const file = exportStl([body(rect, 2), body(rect, -3), { type: 'line', id: 'l', a: rect[0], b: rect[1] }]);
  expect(file).toMatchObject({ solids: 2, skipped: 1, triangles: 24 });
  const geometry = new STLLoader().parse(file.buffer);
  geometry.computeBoundingBox();
  expect(geometry.boundingBox!.min.toArray()).toEqual([0, 0, -3]);
  expect(geometry.boundingBox!.max.toArray()).toEqual([4, 3, 2]);
});
it('rejects empty sketches and geometry lost to float32 rounding', () => {
  expect(() => exportStl([])).toThrow(/Extrude/);
  const distant = rect.map(p => v3(p.x + 1e9, p.y, p.z));
  expect(() => exportStl([body(rect, 2), body(distant, 2)])).toThrow(/precision/);
});

describe('STL volume at file precision', () => {
  const offset = 2 ** 24; // Adjacent float32 values here are 2 mm apart.
  const box = (width: number) => [[0, 0], [width, 0], [width, 3], [0, 3]]
    .map(([x, y]) => v3(offset + x, y, 0));

  it('rejects a closed 3 mm part rounded to 4 mm even beside a much larger solid', () => {
    expect(() => exportStl([body(rect, 10000), body(box(3), 2)])).toThrow(/volume.*1%/);
  });

  it('allows a distant part when its dimensions survive rounding', () => {
    expect(exportStl([body(box(4), -2)]).triangles).toBe(12);
  });

  it('allows small rounding errors within the 1% volume tolerance', () => {
    expect(exportStl([body(box(4.02), 2)]).triangles).toBe(12);
    expect(() => exportStl([body(box(4.05), 2)])).toThrow(/volume.*1%/);
  });
});
