import test from 'node:test';
import assert from 'node:assert/strict';
import { definitionActions } from '../src/views/workflow/processDefinition/modules/options';

test('流程定义按版本状态限制操作', () => {
  const all = () => true;
  const draft = definitionActions({ isPublish: 0 }, all);
  assert.ok(draft.edit && draft.publish && draft.remove && !draft.active && !draft.unPublish);
  const published = definitionActions({ isPublish: 1 }, all);
  assert.ok(published.active && published.unPublish && !published.edit && !published.remove && !published.publish);
  const expired = definitionActions({ isPublish: 9 }, all);
  assert.ok(expired.copy && !expired.publish && !expired.edit && !expired.active && !expired.unPublish);
});
test('流程编辑同时需要查询和编辑权限，其他按钮独立授权', () => {
  const actions = definitionActions({ isPublish: 0 }, key => ['edit', 'export'].includes(key));
  assert.deepEqual(actions, {
    edit: false,
    remove: false,
    publish: false,
    unPublish: false,
    active: false,
    copy: false,
    export: true
  });
});
