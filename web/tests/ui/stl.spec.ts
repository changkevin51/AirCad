import fs from 'node:fs';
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
