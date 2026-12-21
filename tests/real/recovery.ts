import assert from 'node:assert/strict';
import type { Locator } from 'playwright-core';
import { type BrowserCheck, withSession } from './session';

async function doubleClick(button: Locator) {
  await button.evaluate((el: HTMLElement) => {
    el.click();
    el.click();
  });
}

export const run: BrowserCheck = (browser, report) =>
  withSession(browser, report, async ({ page }) => {
    const unexpected: string[] = [];
    const calls = { export: 0, import: 0, upload: 0 };
    let downloads = 0;
    page.on('download', () => downloads++);
    let fault: 'offline' | 'timeout' | undefined;
    // 浏览器只读取真实列表。所有测试文件和导出请求都在此处截断。
    await page.route('**/*', async route => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (path.endsWith('/system/config/list') && fault) {
        if (fault === 'offline') return route.abort('internetdisconnected');
        // 不转发，等待客户端的真实超时。
        return;
      }
      if (path.endsWith('/system/config/export')) {
        calls.export++;
        if (calls.export === 1) return route.fulfill({ json: { code: 500, msg: '回归导出失败' } });
        return route.fulfill({ contentType: 'text/html', body: '<html></html>' });
      }
      if (path.endsWith('/system/user/importData')) {
        calls.import++;
        return route.fulfill({ json: { code: 500, msg: '回归导入失败' + calls.import } });
      }
      if (path.endsWith('/resource/oss/upload')) {
        calls.upload++;
        if (calls.upload === 1) return route.fulfill({ status: 503, json: { code: 503, msg: '回归上传失败' } });
        return route.fulfill({ json: { code: 200, data: {} } });
      }
      if (['GET', 'HEAD', 'OPTIONS'].includes(request.method())) return route.continue();
      unexpected.push(request.method());
      return route.abort();
    });
    const toast = async (text: string) => page.getByText(text, { exact: true }).first().waitFor();
    const toolbar = page.locator('.pro-table__toolbar');
    const rows = page.locator('.pro-table tr[rowid]');
    await page.goto('/system/config', { waitUntil: 'domcontentloaded' });
    await rows.first().waitFor();
    for (const endpoint of ['user/getInfo', 'menu/getRouters']) {
      const retry = await page.context().newPage();
      const target = '/system/config?source=retry#list';
      let attempts = 0;
      await retry.route('**/system/' + endpoint, route => {
        attempts++;
        return attempts === 1 ? route.abort('internetdisconnected') : route.continue();
      });
      await retry.goto(target, { waitUntil: 'domcontentloaded' });
      await retry.getByText('网络连接失败，请检查网络后重试', { exact: true }).waitFor();
      assert.ok(retry.url().endsWith(target));
      assert.equal(await retry.getByRole('dialog').count(), 0);
      await retry.locator('form input[name=username]').waitFor();
      assert.equal(await retry.locator('.v-skeleton-loader').count(), 0);
      await retry.getByText('网络连接失败，请检查网络后重试', { exact: true }).waitFor({ state: 'hidden' });
      assert.equal(attempts, 1);
      await retry.reload({ waitUntil: 'domcontentloaded' });
      await retry.locator('.pro-table tr[rowid]').first().waitFor();
      assert.ok(retry.url().endsWith(target));
      await retry.close();
    }
    assert.ok(new URL(page.url()).pathname === '/system/config');
    report.pass('新标签初始化断网时保留其他标签的会话，恢复后无需重新登录');
    const refresh = toolbar.getByRole('button', { name: '刷新', exact: true });
    for (const mode of ['offline', 'timeout'] as const) {
      fault = mode;
      await refresh.click();
      await toast(mode === 'offline' ? '网络连接失败，请检查网络后重试' : '请求超时，请重试');
      await page.locator('.pro-table__body[aria-busy=false]').waitFor();
      fault = undefined;
      const [response] = await Promise.all([
        page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/system/config/list')),
        refresh.click()
      ]);
      assert.equal((await response.json()).code, 200);
      await rows.first().waitFor();
      report.pass(mode === 'offline' ? '断网提示和重新加载' : '请求超时和重新加载');
    }

    const exportButton = toolbar.getByRole('button', { name: '导出', exact: true });
    await doubleClick(exportButton);
    await toast('回归导出失败');
    assert.equal(calls.export, 1);
    await exportButton.click();
    await toast('请求失败，请重试');
    assert.equal(calls.export, 2);
    assert.equal(downloads, 0);
    report.pass('重复导出只请求一次，失败可重试，错误页不会保存为文件');

    await page.goto('/system/user', { waitUntil: 'domcontentloaded' });
    await toolbar.getByRole('button', { name: '更多列表操作' }).click();
    await page.locator('.v-menu:visible').getByText('导入用户', { exact: true }).click();
    const dialog = page.locator('.v-dialog:visible');
    const file = {
      name: 'check.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from('check')
    };
    await dialog.locator('input[type=file]').setInputFiles(file);
    const submit = dialog.getByRole('button', { name: '确认导入' });
    await doubleClick(submit);
    await toast('回归导入失败1');
    assert.equal(calls.import, 1);
    await submit.click();
    await toast('回归导入失败2');
    assert.equal(calls.import, 2);
    await dialog.getByRole('button', { name: '取消' }).click();
    report.pass('导入避免重复提交，失败后保留文件可重试');

    await page.goto('/system/oss', { waitUntil: 'domcontentloaded' });
    const input = toolbar.locator('input[type=file]');
    await input.setInputFiles(file);
    await toast('回归上传失败');
    await input.setInputFiles(file);
    await toast('请求失败，请重试');
    assert.equal(calls.upload, 2);
    assert.equal(await input.isEnabled(), true);
    assert.deepEqual(unexpected, []);
    report.pass('上传失败可重选同一文件，缺少文件标识时不提示成功');
  });
