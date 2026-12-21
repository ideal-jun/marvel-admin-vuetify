import assert from 'node:assert/strict';
import test from 'node:test';
import { nextTick, shallowRef } from 'vue';
import { useDialogContent } from '../src/hooks/common/dialog-content';

test('详情弹窗离场结束后才清空内容，重新打开时忽略上次离场回调', async () => {
  const selection = shallowRef<string | undefined>('A');
  const { content, afterLeave } = useDialogContent(selection);
  selection.value = undefined;
  await nextTick();
  assert.equal(content.value, 'A');
  selection.value = 'B';
  await nextTick();
  afterLeave();
  assert.equal(content.value, 'B');
  selection.value = undefined;
  await nextTick();
  afterLeave();
  assert.equal(content.value, undefined);
});
