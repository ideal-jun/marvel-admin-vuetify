import assert from 'node:assert/strict';
import { test } from 'node:test';
import { message, toastQueue } from '../src/utils/ui/message';

test('请求错误在排队和展示期间去重，关闭后允许再次提示', t => {
  t.after(message.clear);
  const send = () => message.error('请求失败', { deduplicate: true });
  send();
  send();
  assert.equal(toastQueue.value.length, 1);
  const active = toastQueue.value.shift()!;
  send();
  assert.equal(toastQueue.value.length, 0);
  active.onDismiss();
  send();
  assert.equal(toastQueue.value.length, 1);
  message.success('保存成功');
  message.success('保存成功');
  assert.equal(toastQueue.value.length, 3);
});
