import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { type BrowserCheck, withSession } from './session';

const baseline = 'test-results/baseline';
const update = process.argv.includes('--update');
const pages = ['user', 'menu', 'config'];
const sizes = [
  { width: 1280, height: 720 },
  { width: 632, height: 850 }
];

async function compare(page: Page, expected: Buffer, actual: Buffer) {
  return page.evaluate(
    async images => {
      const [before, after] = await Promise.all(
        images.map(async data => {
          const img = new Image();
          img.src = 'data:image/png;base64,' + data;
          await img.decode();
          return img;
        })
      );
      if (before.width !== after.width || before.height !== after.height) throw Error('基准图尺寸不一致');
      const canvas = document.createElement('canvas');
      const { width, height } = before;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(before, 0, 0);
      const previous = ctx.getImageData(0, 0, width, height).data;
      ctx.drawImage(after, 0, 0);
      const diff = ctx.getImageData(0, 0, width, height);
      const current = diff.data;
      let changed = 0;
      for (let i = 0; i < current.length; i += 4) {
        if (
          Math.max(
            Math.abs(previous[i] - current[i]),
            Math.abs(previous[i + 1] - current[i + 1]),
            Math.abs(previous[i + 2] - current[i + 2])
          ) > 16
        ) {
          changed++;
          current[i] = 255;
          current[i + 1] = 0;
          current[i + 2] = 100;
        } else current[i + 3] = 80;
      }
      const ratio = changed / (width * height);
      ctx.putImageData(diff, 0, 0);
      return { ratio, image: ratio > 0.001 ? canvas.toDataURL().split(',')[1] : null };
    },
    [expected.toString('base64'), actual.toString('base64')]
  );
}

async function snapshot(page: Page) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const shot = () =>
    page.screenshot({
      animations: 'disabled',
      caret: 'hide',
      style: '.v-tooltip, #vue-devtools__anchor, #vue-devtools__panel { visibility:hidden!important }'
    });
  let last = await shot();
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(250);
    const next = await shot();
    if (i >= 2 && next.equals(last)) return next;
    last = next;
  }
  throw Error('页面仍在变化，无法获取稳定截图');
}

export const run: BrowserCheck = (browser, report) =>
  withSession(browser, report, async ({ page }) => {
    const failures: string[] = [];
    const files: string[] = [];
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.route('**/*', route => {
      if (['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) return route.continue();
      failures.push('检测到写请求 ' + route.request().method());
      return route.abort();
    });
    for (const path of pages) {
      await page.setViewportSize(sizes[0]);
      await page.goto('/system/' + path, { waitUntil: 'domcontentloaded' });
      await page.locator('.pro-table tbody tr[rowid]').first().waitFor();
      const header = page.locator('header.v-app-bar');
      for (const name of ['浏览器全屏', '切换语言', '主题模式', '主题配置', '刷新页面', '内容区全屏']) {
        await header.getByRole('button', { name, exact: true }).waitFor();
      }
      const settings = header.getByRole('button', { name: '主题配置', exact: true });
      await settings.press('Enter');
      const drawer = page.getByRole('dialog', { name: '主题配置' });
      await drawer.locator('h3:focus').waitFor();
      await page.keyboard.press('Tab');
      await drawer.locator('button:focus').waitFor();
      await page.keyboard.press('Escape');
      await header.locator('button[aria-label="主题配置"]:focus').waitFor();
      for (const theme of ['light', 'dark']) {
        const app = page.locator('.v-application.v-theme--' + theme);
        if (!(await app.count())) await page.getByRole('button', { name: '主题模式', exact: true }).first().click();
        await app.waitFor();
        for (const size of sizes) {
          await page.setViewportSize(size);
          const file = [path, theme, size.width].join('-') + '.png';
          const image = await snapshot(page);
          writeFileSync(join(report.folder, file), image);
          files.push(file);
          if (!update) {
            const ref = join(baseline, file);
            if (!existsSync(ref)) {
              failures.push('缺少基准 ' + file);
              continue;
            }
            const result = await compare(page, readFileSync(ref), image);
            if (result.image) {
              writeFileSync(join(report.folder, 'diff-' + file), Buffer.from(result.image, 'base64'));
              failures.push(file + ' 差异 ' + (100 * result.ratio).toFixed(3) + '%');
              continue;
            }
          }
          report.pass((update ? '采集 ' : '比对 ') + file);
        }
        await page.setViewportSize(sizes[0]);
      }
    }
    assert.deepEqual(failures, []);
    if (update) {
      mkdirSync(baseline, { recursive: true });
      for (const file of files) copyFileSync(join(report.folder, file), join(baseline, file));
    }
  });
