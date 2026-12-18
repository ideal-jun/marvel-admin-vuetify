import assert from 'node:assert/strict';
import { statusLabel } from '../src/views/workflow/modules/runtime';
import test from 'node:test';
import { candidates, editableVariable, isOperation, taskOptions } from '../src/views/workflow/modules/operations';

const buttonList = ['transfer', 'trust', 'addSign', 'subSign'].map(code => ({ code, show: true }));
const task = { buttonList, nodeRatio: '100' };
test('任务操作遵守节点配置和查询权限，或签节点不开放加减签', () => {
  assert.deepEqual(
    taskOptions(task, true).map(x => x.value),
    ['transferTask', 'delegateTask', 'addSignature', 'reductionSignature']
  );
  assert.deepEqual(
    taskOptions({ ...task, nodeRatio: '0' }, true).map(x => x.code),
    ['transfer', 'trust']
  );
  assert.deepEqual(
    taskOptions(task, false).map(x => x.code),
    ['subSign']
  );
  assert.deepEqual(taskOptions({ ...task, applyNode: true }, true), []);
  assert.deepEqual(taskOptions({ buttonList: [{ code: 'trust', show: false }] }, true), []);
  assert.equal(isOperation('completeTask'), false);
  assert.equal(isOperation('transferTask'), true);
});
test('加签和转办排除本人及已有办理人，减签仅允许其他现有办理人', () => {
  const users = ['2133797740512112641', '2133797740512112642', '2133797740512112643'].map(userId => ({
    userId,
    nickName: userId
  }));
  const handlers = users.slice(0, 2);
  for (const operation of ['transferTask', 'delegateTask', 'addSignature'] as const) {
    assert.deepEqual(candidates(operation, users, handlers, users[0].userId), [users[2]]);
  }
  assert.deepEqual(candidates('reductionSignature', [], handlers, users[0].userId), [users[1]]);
});
test('变量编辑保留非字符串类型并保护引擎字段', () => {
  for (const value of [true, 0, null, { id: '1' }, ['1']])
    assert.equal(editableVariable({ key: 'note', value }), false);
  for (const key of ['businessId', 'initiator', 'initiatorDeptId', 'businessCode', 'handler', 'ignore'])
    assert.equal(editableVariable({ key, value: '1' }), false);
  assert.equal(editableVariable({ key: 'note', value: '原文' }), true);
});

test('审批历史将引擎操作码转换为中文', () => {
  assert.deepEqual(['transfer', 'delegate', 'add_signer', 'remove_signer'].map(statusLabel), [
    '转办',
    '委派',
    '加签',
    '减签'
  ]);
});
