import test from 'node:test';
import assert from 'node:assert/strict';
import {
  availableLeaveFlow,
  historyInstanceId,
  canRevise,
  leaveInput,
  statusLabel
} from '../src/views/workflow/modules/runtime';
const form = { leaveType: '年假', start: '2026-12-31', end: '2027-01-01', remark: ' 调休 ' };
test('请假天数包含首尾日期且保持本地日期', () => {
  const input = leaveInput(form);
  assert.equal(input?.leaveDays, 2);
  assert.equal(input?.endDate, '2027-01-01 00:00:00');
  assert.equal(leaveInput({ ...form, end: form.start })?.leaveDays, 1);
  for (const end of [null, '2026-02-30', '2026-12-30']) assert.equal(leaveInput({ ...form, end }), null);
});
test('只允许修改草稿、退回和已撤销的请假，更新保留长 ID 和申请编号', () => {
  const item = { ...leaveInput(form)!, id: '2133750077137686530', applyCode: '002', status: 'draft' };
  const payload = leaveInput(form, item)!;
  assert.equal(payload.id, item.id);
  assert.equal(payload.applyCode, item.applyCode);
  assert.equal('status' in payload, false);
  assert.ok(['draft', 'cancel', 'back'].every(canRevise));
  assert.ok(['waiting', 'finish', 'invalid', 'termination', 'unknown'].every(status => !canRevise(status)));
  assert.equal(statusLabel('pending'), '待审批');
});
test('请假仅选择有业务监听的激活发布版本', () => {
  const flow = {
    id: '1',
    category: '1',
    flowCode: 'demo_leave1',
    flowName: '请假',
    formPath: '/workflow/leaveEdit/index',
    isPublish: 1,
    activityStatus: 1,
    version: '1',
    createTime: ''
  } as const;
  assert.ok(availableLeaveFlow(flow));
  assert.ok(!availableLeaveFlow({ ...flow, activityStatus: 0 }));
  assert.ok(!availableLeaveFlow({ ...flow, isPublish: 9 }));
  assert.ok(!availableLeaveFlow({ ...flow, flowCode: 'demo_other', formPath: '/other' }));
});

test('抄送缺少实例 ID 时只按业务编号查历史，不传抄送记录 ID', () => {
  const row = { id: '2133752317185429505', instanceId: null };
  assert.equal(historyInstanceId('copy', row), undefined);
  assert.equal(historyInstanceId('waiting', { ...row, instanceId: '2133752225908985858' }), '2133752225908985858');
  for (const queue of ['running', 'finished', 'mine'] as const) assert.equal(historyInstanceId(queue, row), row.id);
});
