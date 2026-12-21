import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import type { Locator } from 'playwright-core';
import { withCleanup } from './cleanup';
import { type BrowserCheck, withSession, type Session } from './session';

const cases = [
  {
    page: 'config',
    api: 'config',
    title: '参数配置',
    key: 'configKey',
    keyLabel: '参数键名',
    id: 'configId',
    name: 'configName',
    nameLabel: '参数名称'
  },
  {
    page: 'dict',
    api: 'dict/type',
    title: '字典类型',
    key: 'dictType',
    keyLabel: '字典类型',
    id: 'dictId',
    name: 'dictName',
    nameLabel: '字典名称'
  },
  {
    page: 'role',
    api: 'role',
    title: '角色',
    key: 'roleKey',
    keyLabel: '权限字符',
    id: 'roleId',
    name: 'roleName',
    nameLabel: '角色名称'
  }
] as const;
type Item = Record<string, string>;
const button = (parent: Locator, name: string) => parent.getByRole('button', { name, exact: true }).last();

async function exercise({ page, api }: Session, spec: (typeof cases)[number], tag: string) {
  const base = 'system/' + spec.api;
  const find = async () => {
    const rows = await api<Item[]>(base + '/list', { params: { [spec.key]: tag } });
    return rows.find(r => r[spec.key] === tag);
  };
  const dialog = page.locator('.v-dialog:visible').last();
  const table = page.locator('.pro-table').first();
  const fill = (label: string, value: string) => dialog.getByLabel(label, { exact: true }).first().fill(value);
  async function save(method: string, path = base) {
    const [response] = await Promise.all([
      page.waitForResponse(r => r.request().method() === method && new URL(r.url()).pathname.endsWith('/' + path)),
      button(dialog, method === 'DELETE' ? '确定' : '确认').click()
    ]);
    const body = await response.json();
    assert.equal(body.code, 200, path + ' ' + body.msg);
    await dialog.waitFor({ state: 'hidden' });
  }
  let id: string | undefined;
  const owned = (record: Item | undefined) => {
    assert.ok(record && record[spec.key] === tag, '找不到本次测试记录');
    assert.ok(record[spec.name] === tag || record[spec.name] === tag + 'edit', '名称与本次测试不符');
    assert.match(record[spec.id], /^\d+$/);
    if (id) assert.equal(record[spec.id], id);
    if (spec.page === 'config') assert.equal(record.configType, 'N');
    return record;
  };
  assert.equal(await find(), undefined);
  await withCleanup(async defer => {
    defer(async () => {
      const record = await find();
      if (record) await api(base + '/' + owned(record)[spec.id], { method: 'DELETE' });
      assert.equal(await find(), undefined, '测试记录未清理');
    });
    await page.goto('/system/' + spec.page, { waitUntil: 'domcontentloaded' });
    await button(table, '新增' + spec.title).click();
    await fill(spec.nameLabel, tag);
    await fill(spec.keyLabel, tag);
    if (spec.page === 'config') await fill('参数键值', tag);
    await save('POST');
    const created = owned(await find());
    id = created[spec.id];
    assert.equal(created[spec.name], tag);
    const form = page.locator('.search-form');
    await form.getByLabel(spec.nameLabel, { exact: true }).first().fill(tag);
    await form.locator('button[type=submit]').click();
    const row = table.locator('tr[rowid="' + id + '"]');
    const requestDelete = async () => {
      await button(row, '更多操作').click();
      await page.locator('.v-menu:visible').getByText('删除', { exact: true }).click();
    };
    await button(row, '编辑').click();
    assert.equal(await dialog.getByLabel(spec.nameLabel, { exact: true }).first().inputValue(), tag);
    await fill(spec.nameLabel, tag + 'edit');
    await save('PUT');
    assert.equal(owned(await find())[spec.name], tag + 'edit');
    await row
      .getByText(tag + 'edit', { exact: true })
      .first()
      .waitFor();
    await requestDelete();
    await dialog.getByText('确认删除 ' + tag + 'edit？', { exact: true }).waitFor();
    await button(dialog, '取消').click();
    await dialog.waitFor({ state: 'hidden' });
    owned(await find());
    await requestDelete();
    await dialog.getByText('确认删除 ' + tag + 'edit？', { exact: true }).waitFor();
    await save('DELETE', base + '/' + id);
    await row.first().waitFor({ state: 'detached' });
    assert.equal(await find(), undefined, '确认删除后记录仍存在');
  });
}

const tag = 'qa' + randomBytes(6).toString('hex');
console.log('系统管理写入回归', tag);
export const run: BrowserCheck = (browser, report) =>
  withSession(browser, report, async session => {
    for (const spec of cases) {
      await exercise(session, spec, tag);
      report.pass(spec.title + ' 新增、查询、编辑、取消删除、确认删除及清理');
    }
  });
