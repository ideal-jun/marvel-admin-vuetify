import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import type { Page } from 'playwright-core';
import { permissionAccounts } from './accounts';
import { withCleanup } from './cleanup';
import { type BrowserCheck, submitLogin, withSession } from './session';

async function open(page: Page, path: string) {
  const api = path === 'oss-config/index' ? 'resource/oss/config' : 'system/' + path;
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/' + api + '/list')),
    page.goto('/system/' + path, { waitUntil: 'domcontentloaded' })
  ]);
  assert.equal((await response.json()).code, 200, path + ' 列表不可用');
  const table = page.locator('.pro-table');
  await table.locator('tr[rowid]').first().waitFor();
  assert.equal(await table.getByText('删除', { exact: true }).count(), 0);
  return table;
}

async function edit(page: Page) {
  await page.locator('.pro-table').getByText('编辑', { exact: true }).first().click();
  const dialog = page.locator('.v-dialog:visible').last();
  await dialog.locator('input').first().waitFor();
  await dialog.getByRole('button', { name: '关闭', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
}

async function more(page: Page) {
  await page.locator('.pro-table-actions').getByRole('button', { name: '更多操作' }).first().click();
  const menu = page.locator('.v-menu:visible');
  await menu.waitFor();
  return menu;
}

export const run: BrowserCheck = (browser, report) =>
  withSession(browser, report, async admin => {
    const tag = 'qa' + randomBytes(6).toString('hex');
    console.log('权限回归', tag);
    await withCleanup(async defer => {
      const { limited, editor } = await permissionAccounts(admin.api, tag, defer);
      await withSession(
        browser,
        report,
        async ({ page, api }) => {
          const info = await api<{ permissions: string[] }>('system/user/getInfo');
          for (const key of ['system:user:query', 'system:notice:query', 'system:menu:query', '*:*:*'])
            assert.ok(!info.permissions.includes(key), key);
          const notice = await open(page, 'notice');
          assert.equal(await notice.getByText('编辑', { exact: true }).count(), 0);
          report.pass('缺少公告查询权限时仅显示列表');
          const users = await open(page, 'user');
          assert.equal(await users.getByText('编辑', { exact: true }).count(), 0);
          const actions = await more(page);
          await actions.getByText('重置密码', { exact: true }).waitFor();
          assert.equal(await actions.getByText('分配角色', { exact: true }).count(), 0);
          await page.keyboard.press('Escape');
          report.pass('用户重置密码入口与编辑、分配角色权限独立');
          await open(page, 'oss-config/index');
          await edit(page);
          report.pass('存储配置仅需列表和编辑权限即可打开编辑器');
          await page.goto('/system/menu');
          await page.waitForURL('**/403');
          await open(page, 'role');
          await edit(page);
          const roleMenu = await more(page);
          assert.equal(await roleMenu.getByText('分配权限', { exact: true }).count(), 0);
          await page.keyboard.press('Escape');
          report.pass('无权直达菜单管理，普通角色编辑可用且隐藏分配权限');
          const roleTab = page.locator('[data-tab-id]').filter({ hasText: '角色管理' });
          await roleTab.first().waitFor();
          const other = await page.context().newPage();
          await open(other, 'user');
          const sessionsForUser = () =>
            admin.api<{ userName: string; tokenId: string }[]>('monitor/online/list', {
              params: { userName: limited.name }
            });
          const sessions = await sessionsForUser();
          assert.ok(
            sessions.length === 1 && sessions[0].userName === limited.name && sessions[0].tokenId,
            '未找到唯一的临时会话'
          );
          await withSession(
            browser,
            report,
            async second => {
              const active = await sessionsForUser();
              assert.ok(
                active.length === 2 &&
                  active.every(item => item.userName === limited.name) &&
                  new Set(active.map(item => item.tokenId)).size === 2,
                '需要开启并发登录并为每次登录生成独立会话'
              );
              // 不将带有会话标识的请求路径写入终端或报告。
              try {
                await admin.api('monitor/online/' + encodeURIComponent(sessions[0].tokenId), { method: 'DELETE' });
              } catch {
                throw new Error('临时账号强制下线失败');
              }
              const [expired] = await Promise.all([
                page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/system/role/list')),
                page.locator('.pro-table__toolbar').getByRole('button', { name: '刷新', exact: true }).click()
              ]);
              assert.ok(expired.status() === 401 || Number((await expired.json()).code) === 401);
              await page.waitForURL('**/login?**');
              assert.equal(new URL(page.url()).searchParams.get('redirect'), '/system/role');
              await other.waitForURL('**/login?**');
              assert.equal(new URL(other.url()).searchParams.get('redirect'), '/system/user');
              report.pass('管理员强制下线后两个标签均返回登录，各自保留原地址');

              await open(second.page, 'notice');
              const remaining = await sessionsForUser();
              assert.ok(
                remaining.length === 1 && remaining[0].tokenId !== sessions[0].tokenId,
                '强制下线不能影响另一独立会话'
              );
              report.pass('同账号独立登录后，仅指定会话下线，另一会话仍可用');
            },
            limited
          );
          await submitLogin(page, editor, '**/403');
          await other.waitForURL('**/home');
          await other.locator('button').filter({ hasText: editor.name }).first().waitFor();
          await other.goto('/system/user');
          await other.waitForURL('**/403');
          await other.close();
          report.pass('其他标签同步新账号，无法访问旧账号的用户管理页面');
          await page.getByRole('button', { name: '返回首页' }).click();
          await page.waitForURL('**/home');
          await page.locator('button').filter({ hasText: editor.name }).first().waitFor();
          assert.equal(await roleTab.count(), 0);
          const drawer = page.locator('.v-navigation-drawer:visible').first();
          const noticeLink = drawer.getByText('通知公告', { exact: true });
          if (!(await noticeLink.isVisible())) await drawer.getByText('系统管理', { exact: true }).click();
          await noticeLink.waitFor();
          assert.equal(await page.locator('.v-navigation-drawer').getByText('角色管理', { exact: true }).count(), 0);
          await noticeLink.click();
          await page.waitForURL('**/system/notice');
          await edit(page);
          report.pass('同标签切换账号后旧地址受限，公告查询和编辑可用');
        },
        limited
      );
    });
    report.pass('清理两组临时角色和账号 ' + tag);
  });
