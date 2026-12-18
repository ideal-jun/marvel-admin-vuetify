import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVariables, timerAction, timerParams } from '../src/views/workflow/timer/modules/options';

test('定时任务筛选保留字符串编号，状态与事件多选传 CSV，日期覆盖首尾两天', () => {
  assert.deepEqual(
    timerParams({
      businessId: '2133752892924956673',
      flowCode: '  abc ',
      statuses: ['WAITING', 'RETRY'],
      eventTypes: ['TIMER_START', 'TIMER_CATCH'],
      start: '2026-12-18',
      end: '2026-12-20'
    }),
    {
      businessId: '2133752892924956673',
      flowCode: 'abc',
      statuses: 'WAITING,RETRY',
      eventTypes: 'TIMER_START,TIMER_CATCH',
      nextTriggerAtFrom: '2026-12-18 00:00:00',
      nextTriggerAtTo: '2026-12-20 23:59:59'
    }
  );
  assert.deepEqual(timerParams({ start: null, end: null, eventTypes: [], statuses: [], nodeCode: '  ' }), {});
});
test('只允许在合适的事件类型和状态下补发或恢复', () => {
  const start = { eventType: 'TIMER_START', status: 'WAITING' };
  assert.equal(timerAction(start), 'trigger');
  for (const status of ['DEAD', 'RUNNING', 'CANCELLED', 'SUCCESS'])
    assert.equal(timerAction({ ...start, status }), undefined);
  assert.equal(timerAction({ eventType: 'TIMER_CATCH', status: 'WAITING' }), undefined);
  assert.equal(timerAction({ eventType: 'TIMER_BOUNDARY', status: 'DEAD' }), 'revive');
});
test('空变量沿用节点默认值，拒绝数组、空值和无效 JSON', () => {
  assert.equal(parseVariables('  '), undefined);
  assert.deepEqual(parseVariables('{"days":2}'), { days: 2 });
  for (const invalid of ['[]', 'null', '123', '{', '"abc"']) assert.throws(() => parseVariables(invalid));
});
