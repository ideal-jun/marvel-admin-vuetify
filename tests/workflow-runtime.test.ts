import test from 'node:test';
import assert from 'node:assert/strict';
import { canResubmit, historyInstanceId } from '../src/views/workflow/modules/runtime';

test('仅活动的已退回和已撤销申请可重新提交', () => {
  for (const flowStatus of ['back', 'cancel']) {
    assert.ok(canResubmit({ flowStatus, activityStatus: 1 }));
    assert.ok(!canResubmit({ flowStatus, activityStatus: 0 }));
  }
  for (const flowStatus of ['waiting', 'finish', 'draft', 'invalid', 'termination', 'reject']) {
    assert.ok(!canResubmit({ flowStatus, activityStatus: 1 }));
  }
});

test('抄送缺少实例 ID 时只按业务编号查历史，不传抄送记录 ID', () => {
  const row = { id: '2133752317185429505', instanceId: null };
  assert.equal(historyInstanceId('copy', row), undefined);
  assert.equal(historyInstanceId('waiting', { ...row, instanceId: '2133752225908985858' }), '2133752225908985858');
  for (const queue of ['running', 'finished', 'mine'] as const) assert.equal(historyInstanceId(queue, row), row.id);
});
