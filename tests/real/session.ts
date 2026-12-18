import { RunReport } from './report';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { chromium, type Browser, type Page } from 'playwright-core';

export const baseURL = process.env.MARVEL_TEST_URL || 'http://127.0.0.1:9527';
const headless = process.env.MARVEL_HEADLESS === '1';
export type Credentials = { name: string; password: string };
type RequestOptions = NonNullable<Parameters<Page['request']['fetch']>[1]>;
export type Api = <T = unknown>(
  path: string,
  options?: Pick<RequestOptions, 'method' | 'data' | 'params' | 'multipart'>
) => Promise<T>;
export type Session = { page: Page; api: Api };

async function captcha(page: Page, name: string) {
  const folder = mkdtempSync(join(tmpdir(), 'marvel-login-'));
  const file = join(folder, 'captcha.png');
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    await page.locator('form img').first().screenshot({ path: file });
    return (
      await terminal.question(name + ' 验证码图片 ' + file + '\n请输入验证码 ', { signal: AbortSignal.timeout(120000) })
    ).trim();
  } finally {
    terminal.close();
    rmSync(folder, { recursive: true, force: true });
  }
}

async function login(page: Page, account?: Credentials) {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  if (headless || account) {
    const name = account?.name ?? process.env.MARVEL_USERNAME;
    const password = account?.password ?? process.env.MARVEL_PASSWORD;
    assert.ok(name && password, '无界面模式需要设置 MARVEL_USERNAME 和 MARVEL_PASSWORD');
    const inputs = page.locator('form input');
    await inputs.nth(0).fill(name);
    await inputs.nth(1).fill(password);
    const submit = page.locator('form button[type=submit]');
    for (let attempt = 1; attempt <= 3; attempt++) {
      await page.locator('form button[type=submit]:enabled, form img').first().waitFor();
      const challenge = await page.locator('form img').first().isVisible();
      if (challenge) {
        if (headless) await inputs.nth(2).fill(await captcha(page, name));
        else console.log('请在 Chrome 中为 ' + name + ' 输入验证码并登录');
      }
      const [response] = await Promise.all([
        page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/auth/login'), { timeout: 120000 }),
        headless || !challenge ? submit.click() : Promise.resolve()
      ]);
      const result = await response.json();
      if (result.code === 200) break;
      assert.ok(attempt < 3 && /验证码/.test(result.msg), '登录失败，请核对账号或验证码');
      await inputs.nth(2).waitFor();
      await page.waitForFunction(
        () => document.querySelector<HTMLInputElement>('form .captcha-row input')?.value === ''
      );
    }
  } else console.log('请在 Chrome 中登录测试账号');
  await page.waitForURL('**/home', { timeout: 120000 });
}

export function requireLocalSite() {
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(baseURL).hostname), '写入回归仅支持本地测试站点');
}

export async function withBrowser(suite: string, run: (browser: Browser, report: RunReport) => Promise<void>) {
  const report = new RunReport(suite);
  let passed = false;
  try {
    const browser = await chromium.launch({ channel: 'chrome', headless });
    try {
      await run(browser, report);
    } finally {
      await browser.close();
    }
    passed = true;
  } finally {
    report.finish(passed);
  }
}

export async function withSession(
  browser: Browser,
  report: RunReport,
  run: (session: Session) => Promise<void>,
  account?: Credentials
) {
  const page = await browser.newPage({ baseURL, viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(30000);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  let api: Api | undefined;
  page.on('request', request => {
    const url = new URL(request.url());
    if (api || url.origin !== new URL(baseURL).origin || !url.pathname.endsWith('/system/user/getInfo')) return;
    const { authorization, clientid } = request.headers();
    if (!authorization) return;
    const prefix = url.pathname.slice(0, -'system/user/getInfo'.length);
    api = async (path, options = {}) => {
      const response = await page.request.fetch(prefix + path, {
        ...options,
        headers: { authorization, clientid },
        maxRedirects: 0
      });
      assert.ok(response.ok(), path + ' HTTP ' + response.status());
      const body = await response.json();
      assert.equal(body.code, 200, path + ' ' + body.msg);
      return body.rows ?? body.data?.rows ?? body.data;
    };
  });
  try {
    await login(page, account);
    assert.ok(api, '未捕获同源若依登录会话');
    try {
      await run({ page, api });
      assert.deepEqual(errors, []);
    } catch (error) {
      await report.capture(page);
      throw error;
    }
  } finally {
    try {
      await api?.('auth/logout', { method: 'POST' });
    } finally {
      await page.context().close();
    }
  }
}
