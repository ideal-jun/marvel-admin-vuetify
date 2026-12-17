import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { chromium, type Page } from 'playwright-core';

const baseURL = process.env.MARVEL_TEST_URL || 'http://127.0.0.1:9527';
const headless = process.env.MARVEL_HEADLESS === '1';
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

async function login(page: Page) {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  if (headless) {
    const { MARVEL_USERNAME, MARVEL_PASSWORD } = process.env;
    assert.ok(MARVEL_USERNAME && MARVEL_PASSWORD, '无界面模式需要设置 MARVEL_USERNAME 和 MARVEL_PASSWORD');
    const inputs = page.locator('form input');
    await inputs.nth(0).fill(MARVEL_USERNAME);
    await inputs.nth(1).fill(MARVEL_PASSWORD);
    await page.locator('form button[type=submit]:enabled, form img').first().waitFor();
    const image = page.locator('form img').first();
    if (await image.isVisible()) {
      const folder = mkdtempSync(join(tmpdir(), 'marvel-login-'));
      const file = join(folder, 'captcha.png');
      const terminal = createInterface({ input: process.stdin, output: process.stdout });
      try {
        await image.screenshot({ path: file });
        await inputs.nth(2).fill((await terminal.question('请输入验证码，图片位于 ' + file + '\n')).trim());
      } finally {
        terminal.close();
        rmSync(folder, { recursive: true, force: true });
      }
    }
    const loginResponse = page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/auth/login'));
    await page.locator('form button[type=submit]').click();
    assert.equal((await (await loginResponse).json()).code, 200, '登录失败，请核对账号或验证码');
  } else console.log('请在 Chrome 中登录测试账号');
  await page.waitForURL('**/home', { timeout: 120000 });
}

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
    await dialog.locator('.app-dialog__header').waitFor();
    await page.keyboard.press('Escape');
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
  console.log('通过', path);
}

const browser = await chromium.launch({ channel: 'chrome', headless });
try {
  const page = await browser.newPage({ baseURL, viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(30000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  let logout: (() => Promise<void>) | undefined;
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin !== new URL(baseURL).origin || !url.pathname.endsWith('/system/user/getInfo')) return;
    const { authorization, clientid } = request.headers();
    if (!authorization) return;
    const path = url.pathname.replace(/system\/user\/getInfo$/, 'auth/logout');
    logout = async () => {
      const result = await page.request.post(path, { headers: { authorization, clientid } });
      assert.equal((await result.json()).code, 200, '退出失败');
    };
  });
  await login(page);
  try {
    // 登录后只允许读取数据，误触保存也不能修改测试环境。
    await page.route('**/*', route => {
      const method = route.request().method();
      if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return route.continue();
      errors.push('检测到意外的 ' + method + ' 请求');
      return route.abort();
    });
    for (const item of pages) await checkPage(page, item);
    assert.deepEqual(errors, []);
  } finally {
    await logout?.();
  }
} finally {
  await browser.close();
}
