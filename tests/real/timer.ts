import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import type { Category } from '../../src/service/api/workflow';
import type { TimerRecord } from '../../src/service/api/workflow-timer';
import { requireLocalSite, withBrowser, withSession } from './session';
import { withCleanup } from './cleanup';
import { instanceLookup, makeDefinition, publish } from './workflow-fixtures';

const code = 'timerqa' + randomBytes(6).toString('hex');

function timerDefinition(category: string, userId: string) {
  const definition = makeDefinition(code, category, userId);
  definition.formPath = '';
  definition.nodeList = definition.nodeList.map((node, i) => {
    if (i !== 1 && i !== 2) return node;
    const eventType = i === 1 ? 'TIMER_START' : 'TIMER_CATCH';
    return {
      ...node,
      nodeName: eventType,
      eventType,
      permissionFlag: undefined,
      ext: '[]',
      nodeConfig: JSON.stringify({ event: { timerType: 'AFTER', timerValue: 'PT12H', timezone: 'Asia/Shanghai' } })
    };
  });
  return definition;
}

// 仅在显式指定本地测试库时构造失效状态。恢复操作始终由浏览器提交。
function expire(timer: TimerRecord, definitionId: string, instanceId: string) {
  const {
    MARVEL_TIMER_MYSQL_CONFIG: config,
    MARVEL_TIMER_DATABASE: database,
    MARVEL_TIMER_SOCKET: socket
  } = process.env;
  assert.ok(config && socket && database && /^\w+$/.test(database), '请指定测试库、MySQL 配置和本地 socket');
  for (const id of [timer.id, definitionId, instanceId]) assert.match(id, /^\d+$/);
  const sql = `UPDATE flow_event_wait w JOIN flow_definition d ON d.id=w.definition_id
 SET w.status='DEAD', w.retry_count=3, w.last_error='regression', w.next_trigger_at=NULL
 WHERE d.flow_code='${code}' AND w.id=${timer.id} AND w.definition_id=${definitionId}
 AND w.instance_id=${instanceId} AND w.status='WAITING' AND w.event_type='TIMER_CATCH'
 AND w.del_flag='0' AND w.next_trigger_at>NOW();
 SELECT ROW_COUNT();`;
  const count = execFileSync(
    'mysql',
    ['--defaults-file=' + config, '--protocol=SOCKET', '--socket=' + socket, '-N', '-B', database],
    { input: sql, encoding: 'utf8', timeout: 10000 }
  );
  assert.equal(count.trim(), '1', '未定位到唯一的本次测试等待记录');
}

requireLocalSite();
console.log('定时任务回归', code);
await withBrowser('timer', (browser, report) =>
  withSession(browser, report, async ({ page, api }) => {
    const timers = () => api<TimerRecord[]>('workflow/eventWait/list', { params: { flowCode: code } });
    await withCleanup(async defer => {
      const { user } = await api<{ user: { userId: string } }>('system/user/getInfo');
      const tree = await api<Category[]>('workflow/category/categoryTree');
      let category = tree[0];
      while (category?.children?.length) category = category.children[0];
      assert.ok(category?.id);
      const id = await publish(api, timerDefinition(category.id, user.userId), defer);
      const instance = instanceLookup(api, code);
      defer(async () => {
        for (const running of [true, false]) {
          const row = await instance(running);
          if (row)
            await api('workflow/instance/' + (running ? 'deleteByInstanceIds/' : 'deleteHisByInstanceIds/') + row.id, {
              method: 'DELETE'
            });
        }
        assert.ok(!(await instance(true)) && !(await instance(false)));
      });
      const start = (await timers()).find(t => t.definitionId === id && t.eventType === 'TIMER_START');
      assert.ok(start && start.status === 'WAITING' && start.nextTriggerAt, '未生成启动任务');
      const detail = (timer: TimerRecord) => api<TimerRecord>('workflow/eventWait/' + timer.id);
      const dialog = page.locator('.v-dialog:visible').last();
      const open = async (timer: TimerRecord, label: string) => {
        await page
          .locator('tr[rowid="' + timer.id + '"]')
          .getByLabel('更多操作')
          .last()
          .click();
        await page.locator('.v-menu:visible').getByText(label, { exact: true }).click();
      };
      const search = async () => {
        await page.getByPlaceholder('请输入流程编码').fill(code);
        const [response] = await Promise.all([
          page.waitForResponse(
            r => r.url().includes('/eventWait/list') && new URL(r.url()).searchParams.get('flowCode') === code
          ),
          page.locator('.search-form button[type=submit]').click()
        ]);
        assert.equal((await response.json()).code, 200);
      };
      await page.goto('/workflow/processMonitor/timer', { waitUntil: 'domcontentloaded' });
      await page.locator('.pro-table__toolbar').waitFor();
      await search();
      await open(start, '手动补发');
      const variables = dialog.locator('textarea:visible').first();
      await variables.fill('[]');
      await dialog.getByRole('button', { name: '确认', exact: true }).click();
      await dialog.getByText('流程变量必须是有效的 JSON 对象').waitFor();
      assert.ok(!(await instance(true)) && !(await instance(false)));
      await variables.fill(JSON.stringify({ check: code }));
      const [trigger] = await Promise.all([
        page.waitForResponse(r => r.url().endsWith('/eventWait/trigger')),
        dialog.getByRole('button', { name: '确认', exact: true }).click()
      ]);
      const result = await trigger.json();
      assert.equal(result.code, 200, result.msg);
      await dialog.waitFor({ state: 'hidden' });
      const created = (await instance(true)) ?? (await instance(false));
      assert.ok(created && created.id === result.data, '补发实例与返回编号不一致');
      assert.equal((await detail(start)).nextTriggerAt, start.nextTriggerAt);
      report.pass('补发变量校验、新实例及原定触发时间');
      if (!process.argv.includes('--revive')) return;
      const timer = (await timers()).find(t => t.instanceId === created.id && t.eventType === 'TIMER_CATCH');
      assert.ok(timer, '未生成实例等待任务');
      expire(timer, id, created.id);
      assert.equal((await detail(timer)).status, 'DEAD');
      await search();
      await page.getByText('已失效', { exact: true }).first().waitFor();
      await open(timer, '恢复任务');
      await dialog.getByRole('button', { name: '取消', exact: true }).click();
      await dialog.waitFor({ state: 'hidden' });
      assert.equal((await detail(timer)).status, 'DEAD');
      await open(timer, '恢复任务');
      const [response] = await Promise.all([
        page.waitForResponse(r => r.url().endsWith('/eventWait/' + timer.id + '/revive')),
        dialog.getByRole('button', { name: '确定', exact: true }).click()
      ]);
      assert.equal((await response.json()).code, 200);
      const recovered = await detail(timer);
      assert.equal(recovered.status, 'WAITING');
      assert.ok(recovered.nextTriggerAt, '恢复后缺少下次触发时间');
      assert.equal(recovered.retryCount, 0);
      // 最近错误是历史信息，部分引擎版本恢复后仍保留这条记录。
      if (recovered.lastError) assert.equal(recovered.lastError, 'regression');
      await page
        .locator('tr[rowid="' + timer.id + '"]')
        .getByText('待触发', { exact: true })
        .first()
        .waitFor();
      report.pass('失效任务取消恢复、确认恢复及重新排期');
    });
    assert.equal((await timers()).length, 0, '存在未清理的等待记录');
    report.pass('定时任务清理 ' + code);
  })
);
