import { withCleanup } from './cleanup';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import type { Locator, Page } from 'playwright-core';
import type { Leave, WorkItem } from '../../src/service/api/workflow-runtime';
import { requireLocalSite, withBrowser, withSession, type Session } from './session';
import { provision } from './workflow-fixtures';

const tag = 'qa' + randomBytes(6).toString('hex');
const dialog = (page: Page) => page.locator('.v-dialog:visible').last();
const button = (parent: Locator, name: string) => parent.getByRole('button', { name, exact: true });
const row = (page: Page, id: string) => page.locator('.pro-table tr[rowid="' + id + '"]');

async function show(page: Page, path: string, endpoint: string, flowCode?: string) {
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/workflow/' + endpoint)),
    page.goto('/' + path, { waitUntil: 'domcontentloaded' })
  ]);
  let result = await response.json();
  assert.equal(result.code, 200, endpoint);
  await page.locator('.pro-table__toolbar').first().waitFor();
  if (flowCode) {
    const form = page.locator('.search-form');
    await form.getByPlaceholder('请输入流程编码').fill(flowCode);
    const [filtered] = await Promise.all([
      page.waitForResponse(r => {
        const url = new URL(r.url());
        return url.pathname.endsWith('/workflow/' + endpoint) && url.searchParams.get('flowCode') === flowCode;
      }),
      form.locator('button[type=submit]').click()
    ]);
    result = await filtered.json();
  }
  assert.equal(result.code, 200, endpoint);
  const records = result.rows ?? result.data?.rows ?? result.data;
  assert.ok(Array.isArray(records), endpoint + ' 缺少 rows');
  return records as WorkItem[];
}

async function submit(page: Page, label: string, endpoint: string) {
  const [response] = await Promise.all([
    page.waitForResponse(
      r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/workflow/' + endpoint)
    ),
    button(dialog(page), label).click()
  ]);
  const body = await response.json();
  assert.equal(body.code, 200, endpoint + ' ' + body.msg);
  assert.notEqual(body.data, false);
  await dialog(page).waitFor({ state: 'hidden' });
}

async function english(page: Page) {
  await page.locator('.mdi-translate').first().hover();
  await page.locator('.v-menu:visible').getByText('English', { exact: true }).click();
  await page.locator('html[lang="en-US"]').waitFor();
}

async function checkWorkflow(
  report: import('./report').RunReport,
  admin: Session,
  approver: Session,
  recipient: Session,
  fixture: Awaited<ReturnType<typeof provision>>
) {
  const { leave, code } = fixture;
  const { page, api } = admin;
  const find = (items: WorkItem[]) => items.find(x => x.flowCode === code && x.businessId === leave.id);
  const waiting = (s: Session) => show(s.page, 'task/taskWaiting', 'task/pageByTaskWait');
  const copies = (s: Session) => show(s.page, 'task/taskCopyList', 'task/pageByTaskCopy');
  const status = async () => (await api<Leave>('workflow/leave/' + leave.id)).status;
  await show(page, 'demo/leave', 'leave/list');
  await button(row(page, leave.id), '提交').last().click();
  await dialog(page).getByText(code, { exact: true }).waitFor();
  await submit(page, '确认', 'leave/submitAndFlowStart');
  assert.equal(await status(), 'waiting');
  const running = find(await show(page, 'workflow/processMonitor/processInstance', 'instance/pageByRunning', code));
  assert.ok(running, '未找到运行中的实例');
  await button(row(page, running.id), '详情').last().click();
  await dialog(page).getByText(tag, { exact: true }).waitFor();
  await dialog(page).locator('.app-dialog__footer').getByText('关闭').click();
  await dialog(page).waitFor({ state: 'hidden' });
  const first = find(await waiting(approver));
  assert.ok(first, '指定审批人缺少待办');
  assert.equal(find(await waiting(recipient)), undefined, '抄送人意外获得待办');
  assert.equal(find(await copies(recipient)), undefined);
  report.pass('请假提交及跨账号待办隔离');

  const reviewer = approver.page;
  await english(reviewer);
  await button(row(reviewer, first.id), 'Review').last().click();
  const review = dialog(reviewer);
  await review.getByText('Personal leave · 2 days', { exact: true }).waitFor();
  assert.equal(await review.locator('.v-autocomplete').count(), 0, '受限角色不应看到抄送选择器');
  await review
    .locator('textarea:visible')
    .first()
    .fill('Reviewed ' + tag);
  await submit(reviewer, 'Submit review', 'task/completeTask');
  assert.equal(find(await waiting(approver)), undefined);
  const done = find(await show(reviewer, 'task/taskFinish', 'task/pageByTaskFinish'));
  assert.ok(done, '审批完成后没有已办记录');
  await button(row(reviewer, done.id), 'Details').last().waitFor();
  report.pass('英文审批、受限角色及已办流转');

  const second = find(await show(page, 'task/taskWaiting', 'task/pageByTaskWait', code));
  assert.ok(second && second.id !== first.id, '未流转至第二个审批节点');
  await button(row(page, second.id), '审批').last().click();
  const final = dialog(page);
  await final.getByText('Reviewed ' + tag, { exact: false }).waitFor();
  await final.locator('.v-autocomplete input:visible').last().fill(fixture.recipient.name);
  await page.locator('.v-menu:visible .v-list-item').filter({ hasText: fixture.recipient.name }).click();
  await final
    .locator('textarea:visible')
    .first()
    .fill('Final ' + tag);
  await submit(page, '提交审批', 'task/completeTask');
  assert.equal(await status(), 'finish');
  const mine = find(await show(page, 'task/myDocument', 'instance/pageByCurrent', code));
  assert.equal(mine?.flowStatus, 'finish', '发起人的流程未结束');
  assert.equal(find(await copies(approver)), undefined, '审批人不应收到抄送');
  const copy = find(await copies(recipient));
  assert.ok(copy, '指定收件人缺少抄送');
  const inbox = recipient.page;
  await english(inbox);
  await inbox.setViewportSize({ width: 632, height: 850 });
  await button(row(inbox, copy.id), 'Details').last().click();
  const history = dialog(inbox);
  for (const text of ['Completed', 'Reviewed ' + tag, 'Final ' + tag])
    await history.getByText(text, { exact: false }).first().waitFor();
  assert.equal(await history.locator('textarea').count(), 0);
  assert.equal(await button(history, 'Submit review').count(), 0);
  await history.locator('.app-dialog__footer').getByText('Close').click();
  report.pass('二级审批、抄送隔离及窄屏只读历史');
}

requireLocalSite();
console.log('工作流真实回归', tag);
await withBrowser('workflow', (browser, report) =>
  withSession(browser, report, async admin => {
    await withCleanup(async defer => {
      const fixture = await provision(admin.api, tag, defer);
      await withSession(
        browser,
        report,
        approver =>
          withSession(
            browser,
            report,
            recipient => checkWorkflow(report, admin, approver, recipient, fixture),
            fixture.recipient
          ),
        fixture.approver
      );
    });
    report.pass('测试数据清理 ' + tag);
  })
);
