import { test, expect } from './fixtures';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Box3 } from 'three';

test('round-trip repeated parts and measure GLB size', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('/');
  for (const count of [1, 10, 100, 1000]) {
    const bytes = await page.evaluate(async count => {
      const { exportGlb } = await import('/src/model/glb.ts');
      const bodies = Array.from({ length: count }, (_, i) => ({
        type: 'extrusion', id: 'part_' + i, depth: 8,
        corners: [[0, 0], [40, 0], [40, 10], [10, 10], [10, 30], [0, 30]]
          .map(([x, y]) => ({ x: x + i % 40 * 50, y: y + Math.floor(i / 40) * 40, z: 0 })),
      }));
      const { buffer, triangles } = await exportGlb(bodies);
      if (triangles !== count * 20) throw new Error('Unexpected triangle count');
      return Array.from(new Uint8Array(buffer));
    }, count);
    const model = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '');
    const parts = model.scene.children[0].children;
    expect(parts).toHaveLength(count);
    expect(model.parser.json.meshes).toHaveLength(1);
    for (const [i, part] of parts.entries()) {
      expect(part.name).toBe('part_' + i);
      const box = new Box3().setFromObject(part);
      const x = i % 40 * 50, y = Math.floor(i / 40) * 40;
      expect(box.min.toArray().map(v => Math.round(v * 1000) || 0)).toEqual([x, 0, -y - 30]);
      expect(box.max.toArray().map(v => Math.round(v * 1000) || 0)).toEqual([x + 40, 8, -y || 0]);
    }
    console.log({ count, bytes: bytes.length, meshes: model.parser.json.meshes.length });
  }
});
