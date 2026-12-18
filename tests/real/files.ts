import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { Locator, Page } from 'playwright-core';
import { withCleanup } from './cleanup';
import { type BrowserCheck, type Session, withSession } from './session';
import { userWorkbook } from './workbook';

async function download(page: Page, action: Locator) {
  const [item] = await Promise.all([page.waitForEvent('download'), action.click()]);
  try {
    return { name: item.suggestedFilename(), bytes: await readFile(await item.path()) };
  } finally {
    await item.delete();
  }
}

async function filter(page: Page, label: string, key: string, value: string, id: string) {
  const form = page.locator('.search-form');
  await form.getByLabel(label, { exact: true }).first().fill(value);
  const [response] = await Promise.all([
    page.waitForResponse(r => {
      const url = new URL(r.url());
      return url.pathname.endsWith('/list') && url.searchParams.get(key) === value;
    }),
    form.locator('button[type=submit]').click()
  ]);
  assert.equal((await response.json()).code, 200);
  const row = page.locator('.pro-table tr[rowid="' + id + '"]');
  await row.first().waitFor();
  return row;
}

async function excel({ page, api }: Session, tag: string) {
  type User = { userName: string; nickName: string; userId: string; status: string };
  const find = async () =>
    (await api<User[]>('system/user/list', { params: { userName: tag } })).find(u => u.userName === tag);
  await page.goto('/system/user', { waitUntil: 'domcontentloaded' });
  const more = async (label: string) => {
    await page.getByRole('button', { name: '更多列表操作' }).click();
    return page.locator('.v-menu:visible').getByText(label, { exact: true });
  };
  await (await more('导入用户')).click();
  const dialog = page.locator('.v-dialog:visible');
  const template = await download(page, dialog.getByRole('button', { name: '下载导入模板' }));
  assert.match(template.name, /\.xlsx$/i);
  const { buffer } = await userWorkbook(page, template.bytes, tag);
  assert.ok(buffer);
  const submit = async () => {
    await dialog.locator('input[type=file]').setInputFiles({
      name: tag + '.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer
    });
    assert.equal(await dialog.locator('input[type=checkbox]').isChecked(), false);
    const [response] = await Promise.all([
      page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/system/user/importData')),
      dialog.getByRole('button', { name: '确认导入' }).click()
    ]);
    assert.equal(new URL(response.url()).searchParams.get('updateSupport'), 'false');
    const result = await response.json();
    return result;
  };
  assert.ok(!(await find()), '测试用户名已存在');
  await withCleanup(async defer => {
    let id: string | undefined;
    defer(async () => {
      const user = await find();
      if (!user) return;
      assert.ok(
        user.nickName === tag && (!id || user.userId === id) && /^\d+$/.test(user.userId),
        '测试用户归属不匹配'
      );
      await api('system/user/' + user.userId, { method: 'DELETE' });
      assert.ok(!(await find()), '临时用户未清理');
    });
    const result = await submit();
    assert.equal(result.code, 200, result.msg);
    await dialog.waitFor({ state: 'hidden' });
    const user = await find();
    assert.ok(user && user.nickName === tag && user.status === '1', '未找到新导入的停用账号');
    id = user.userId;
    await (await more('导入用户')).click();
    const duplicate = await submit();
    assert.ok(
      duplicate.code !== 200 && duplicate.msg.includes(tag) && duplicate.msg.includes('已存在'),
      '重复导入未得到预期错误'
    );
    await dialog.getByRole('button', { name: '取消' }).click();
    assert.equal((await find())?.userId, id, '重复导入改变了原账号');
    await filter(page, '用户名', 'userName', tag, id);
    const exported = await download(page, await more('导出用户'));
    assert.match(exported.name, /\.xlsx$/i);
    const { records } = await userWorkbook(page, exported.bytes);
    assert.equal(records?.length, 1, '导出结果未按测试账号筛选');
    assert.deepEqual(records[0], [tag, tag, '停用']);
  });
}

async function storage({ page, api }: Session, tag: string) {
  const name = tag + '.txt';
  const buffer = Buffer.from('文件回归 ' + tag + '\n');
  type Item = { ossId: string; originalName: string };
  const find = async () =>
    (await api<Item[]>('resource/oss/list', { params: { originalName: name } })).find(row => row.originalName === name);
  assert.ok(!(await find()), '测试文件已存在');
  await page.goto('/system/oss', { waitUntil: 'domcontentloaded' });
  await withCleanup(async defer => {
    let id: string | undefined;
    defer(async () => {
      const item = await find();
      if (!item) return;
      assert.ok((!id || item.ossId === id) && /^\d+$/.test(item.ossId), '测试文件归属不匹配');
      await api('resource/oss/' + item.ossId, { method: 'DELETE' });
      assert.ok(!(await find()), '测试文件未清理');
    });
    const [response] = await Promise.all([
      page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/resource/oss/upload')),
      page.locator('.pro-table__toolbar input[type=file]').setInputFiles({ name, mimeType: 'text/plain', buffer })
    ]);
    const result = await response.json();
    assert.equal(result.code, 200, '文件上传失败，请核对本地对象存储');
    id = result.data.ossId;
    assert.ok(id && (await find())?.ossId === id, '文件 ID 与列表不符');
    const row = await filter(page, '原始文件名', 'originalName', name, id);
    await row.getByRole('button', { name: '更多操作' }).first().click();
    const file = await download(page, page.locator('.v-menu:visible').getByText('下载', { exact: true }));
    assert.equal(file.name, name);
    assert.deepEqual(file.bytes, buffer);
  });
}

export const run: BrowserCheck = (browser, report) =>
  withSession(browser, report, async session => {
    const tag = 'qa' + randomBytes(6).toString('hex');
    console.log('文件回归', tag);
    await excel(session, tag);
    report.pass('模板下载、停用用户导入、拒绝重复导入、筛选导出与临时账号清理');
    await storage(session, tag);
    report.pass('上传、查询、下载字节比对及文件清理');
  });
