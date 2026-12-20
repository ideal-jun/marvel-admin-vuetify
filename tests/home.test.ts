import assert from 'node:assert/strict';
import test from 'node:test';
import { readMessageStream } from '../src/service/api/message-stream';
import {
  defaultMessageCategory,
  messageContent,
  messagePage,
  messageTitle,
  visibleQueues
} from '../src/hooks/business/message';

test('消息中心按标签顺序优先展示有未读的分类，没有未读时展示系统', () => {
  assert.equal(defaultMessageCategory({ system: 0, notice: 0, workflow: 2 }), 'workflow');
  assert.equal(defaultMessageCategory({ system: 0, notice: 1, workflow: 2 }), 'notice');
  assert.equal(defaultMessageCategory({ system: 1, notice: 1, workflow: 2 }), 'system');
  assert.equal(defaultMessageCategory({ system: 0, notice: 0, workflow: 0 }), 'system');
});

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

function streamOf(text: string) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const byte of new TextEncoder().encode(text)) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    }
  });
}

test('消息流分片和多行正文只触发一次刷新，忽略心跳和未完成的事件', async () => {
  let calls = 0;
  const stream = streamOf(
    ':connected\n\n:heartbeat\r\n\r\nevent:message\r\ndata:消息\r\ndata:第二行\r\n\r\ndata:unfinished'
  );
  assert.equal(await readMessageStream(stream, () => calls++), 'closed');
  assert.equal(calls, 1);
});

test('后端将连接转交给其他窗口时停止监听', async () => {
  let calls = 0;
  const stream = streamOf('event:message\ndata:1\n\nevent:message\ndata: kicked\n\ndata:2\n\n');
  assert.equal(await readMessageStream(stream, () => calls++), 'kicked');
  assert.equal(calls, 1);
});

test('only workflow changes refresh task queues', async () => {
  const events: boolean[] = [];
  await readMessageStream(streamOf('data:{"type":"notice"}\n\ndata:{"type":"workflow"}\n\n'), flag =>
    events.push(flag)
  );
  assert.deepEqual(events, [false, true]);
});
