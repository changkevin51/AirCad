import fs from 'node:fs';
import { Box3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { test, expect } from './fixtures';

test('download a completed solid in millimetres through the AirCAD menu', async ({ page }) => {
  await page.goto('/');
  const menu = page.locator('.ws-app-bar').getByRole('button', { name: 'AirCAD', exact: true });
  await menu.click();
  await page.getByText('Download STL (mm)', { exact: true }).click();
  await expect(page.getByText(/Extrude a closed outline before exporting/)).toBeVisible();

  await page.evaluate(() => {
    const { commands } = (window as any).aircad;
    const rect = commands.addRect([[0, 0], [40, 0], [40, 30], [0, 30]].map(([x, y]) => ({ x, y, z: 0 })));
    if (!rect.ok || !commands.extrude(rect.entity.id, -8).ok) throw new Error('Failed to create test body');
  });
  await menu.click();
  const download = page.waitForEvent('download');
  await page.getByText('Download STL (mm)', { exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('AirCAD.stl');
  const bytes = fs.readFileSync(await file.path());
  expect(bytes.readUInt32LE(80)).toBe(12);
  expect(bytes.length).toBe(684);
});

test('recompute solid properties after edits and reopen a multi-part GLB in metres', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const { commands } = (window as any).aircad;
    for (const x0 of [0, 100]) {
      const rect = commands.addRect([[0, 0], [40, 0], [40, 30], [0, 30]].map(([x, y]) => ({ x: x0 + x, y, z: 0 })));
      if (!rect.ok || !commands.extrude(rect.entity.id, -8).ok) throw new Error('Failed to create test body');
    }
  });
  await page.locator('.ws-row', { hasText: 'Box' }).first().click();
  await expect(page.getByText('Volume 9,600 mm³ · Surface area 3,520 mm²')).toBeVisible();
  const depth = page.getByLabel('Depth (mm, signed)');
  await depth.fill('12');
  await depth.press('Enter');
  await expect(page.getByText('Volume 14,400 mm³ · Surface area 4,080 mm²')).toBeVisible();
  await page.locator('.ws-app-bar').getByRole('button', { name: 'AirCAD', exact: true }).click();
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: 10000 }),
    page.getByText('Download GLB', { exact: true }).click(),
  ]);
  expect(file.suggestedFilename()).toBe('AirCAD.glb');
  const bytes = fs.readFileSync(await file.path());
  const model = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '');
  expect(model.scene.children[0].children).toHaveLength(2);
  // Editing the depth must prevent sharing with the original box.
  expect(model.parser.json.meshes).toHaveLength(2);
  const bounds = new Box3().setFromObject(model.scene);
  // Local vertices and node translations round separately in floating point.
  expect(bounds.min.toArray()).toEqual([0, -0.008, -0.03].map(v => expect.closeTo(v, 7)));
  expect(bounds.max.toArray()).toEqual([0.14, 0.012, 0].map(v => expect.closeTo(v, 7)));
});
