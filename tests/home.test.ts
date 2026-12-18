import assert from 'node:assert/strict';
import test from 'node:test';
import { messageContent, messagePage, messageTitle, visibleQueues } from '../src/views/home/modules/dashboard';

test('首页只加载有菜单且具有查询权限的个人任务', () => {
  assert.deepEqual(
    visibleQueues(() => false, true),
    []
  );
  assert.deepEqual(
    visibleQueues(() => true, false).map(item => item.key),
    ['waiting', 'done', 'copy']
  );
  assert.deepEqual(
    visibleQueues(page => page === 'workflow/task/myDocument', true).map(item => item.key),
    ['mine']
  );
});

test('消息跳转只允许当前账号可访问的任务页', () => {
  const available = visibleQueues(page => page === 'workflow/task/taskWaiting', false);
  assert.equal(messagePage('/task/taskWaiting?taskId=1', available), 'workflow/task/taskWaiting');
  for (const path of [null, '/task/taskFinish', '/system/notice', 'https://example.org/task/taskWaiting']) {
    assert.equal(messagePage(path, available), undefined);
  }
});

test('公告优先展示公告标题与正文，普通消息回退到消息文本', () => {
  const item = { messageId: '1', title: '通知公告', message: '收到新消息', createTime: '' };
  const notice = { ...item, data: { noticeTitle: '公告标题', noticeContent: '正文' } };
  assert.equal(messageTitle(notice), '公告标题');
  assert.equal(messageContent(notice), '正文');
  assert.equal(messageContent(item), item.message);
});
