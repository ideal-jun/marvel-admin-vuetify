import { withCleanup } from './real/cleanup';
import assert from 'node:assert/strict';
import test from 'node:test';
import { makeDefinition } from './real/workflow-fixtures';

test('回归断言失败时逆序清理，单项清理失败不跳过后续资源', async () => {
  const order: string[] = [];
  const failure = new Error('业务断言失败');
  const cleanup = new Error('清理失败');
  await assert.rejects(
    withCleanup(async defer => {
      defer(async () => {
        order.push('角色');
      });
      defer(async () => {
        order.push('用户');
        throw cleanup;
      });
      defer(async () => {
        order.push('实例');
      });
      throw failure;
    }),
    error => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors, [failure, cleanup]);
      return true;
    }
  );
  assert.deepEqual(order, ['实例', '用户', '角色']);
});

test('两级测试流程连接所有节点，使用指定的长 ID 初审，申请人终审', () => {
  const id = '2133825975429984258';
  const { nodeList } = makeDefinition('orderqa', '100', id);
  assert.deepEqual(
    nodeList.map(n => n.permissionFlag),
    [undefined, 'warmFlowInitiator', id, 'warmFlowInitiator', undefined]
  );
  assert.equal(new Set(nodeList.map(n => n.nodeCode)).size, nodeList.length);
  for (const [index, node] of nodeList.entries()) {
    assert.equal(node.skipList?.[0].nextNodeCode, nodeList[index + 1]?.nodeCode);
  }
});
