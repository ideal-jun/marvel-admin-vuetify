import assert from 'node:assert/strict';
import type { Page } from 'playwright-core';
import { type BrowserCheck, withSession } from './session';

const pages = [
  ['user', 'system/user'],
  ['role', 'system/role'],
  ['menu', 'system/menu'],
  ['notice', 'system/notice'],
  ['oss-config/index', 'resource/oss/config'],
  ['post', 'system/post'],
  ['dept', 'system/dept'],
  ['config', 'system/config']
] as const;

async function checkPage(page: Page, [path, api]: (typeof pages)[number]) {
  const list = () => page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/' + api + '/list'));
  const response = list();
  await page.goto('/system/' + path, { waitUntil: 'domcontentloaded' });
  const body = await (await response).json();
  assert.equal(body.code, 200, api + ' 列表请求失败');
  assert.ok(Array.isArray(body.rows ?? body.data?.rows ?? body.data), api + ' 列表结构错误');
  const table = page.locator('.pro-table').first();
  const toolbar = table.locator('.pro-table__toolbar');
  await toolbar.waitFor();
  const dialog = page.locator('.v-dialog:visible').last();
  for (const button of [
    toolbar.locator('button').filter({ hasText: '新增' }),
    table.getByText('编辑', { exact: true })
  ]) {
    await button.first().click();
    await dialog.locator('.app-dialog__header').getByRole('button', { name: '关闭', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
  }
  if (path === 'user') {
    const search = list();
    await page.locator('.search-form button[type=submit]').click();
    const result = await search;
    assert.equal(new URL(result.url()).searchParams.get('pageNum'), '1');
    assert.equal((await result.json()).code, 200);
    await page.setViewportSize({ width: 632, height: 850 });
    await page.locator('.department-panel.compact').waitFor();
    await table.locator('.pro-table__pagination').waitFor();
    await page.setViewportSize({ width: 1280, height: 720 });
  }
}

export const run: BrowserCheck = (browser, report) =>
  withSession(browser, report, async ({ page }) => {
    const errors: string[] = [];
    // 登录后只允许读取数据，误触保存也不能修改测试环境。
    await page.route('**/*', route => {
      const method = route.request().method();
      if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return route.continue();
      errors.push('检测到意外的 ' + method + ' 请求');
      return route.abort();
    });
    for (const item of pages) {
      await checkPage(page, item);
      report.pass(item[0]);
    }
    assert.deepEqual(errors, []);
  });
