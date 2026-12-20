import type { PageKey } from '@/typings/generated/pages';
import type { ClearTarget, InboxMessage, MessageCount, UnreadCounts, MessageCategory } from '@/service/api/message-box';
import type { Queue } from '@/service/api/workflow-runtime';

// 按全部可见消息计算清空范围，保留长整型 ID 的精度。
export function clearTarget(
  rows: MessageCount[],
  scope: ClearTarget['scope'],
  filter: ClearTarget['filter'] = 'all'
): ClearTarget {
  const target = { scope, filter, total: 0, unread: 0, lastId: '0' };
  for (const row of rows) {
    if (scope !== 'all' && scope !== row.category) continue;
    target.total += Number(row.total);
    target.unread += Number(row.unread);
    if (BigInt(row.lastId) > BigInt(target.lastId)) target.lastId = row.lastId;
  }
  if (filter === 'read') {
    target.total -= target.unread;
    target.unread = 0;
  } else if (filter === 'unread') {
    target.total = target.unread;
  }
  return target;
}

export function defaultMessageCategory(counts: UnreadCounts): MessageCategory {
  const order: MessageCategory[] = ['system', 'notice', 'workflow'];
  return order.find(key => counts[key] > 0) ?? 'system';
}

export const queues = [
  { key: 'waiting', page: 'workflow/task/taskWaiting' },
  { key: 'done', page: 'workflow/task/taskFinish' },
  { key: 'mine', page: 'workflow/task/myDocument' },
  { key: 'copy', page: 'workflow/task/taskCopyList' }
] as const satisfies readonly { key: Queue; page: PageKey }[];
export type PersonalQueue = (typeof queues)[number]['key'];

export function visibleQueues(hasPage: (page: PageKey) => boolean, canListOwn: boolean) {
  return queues.filter(item => (item.key !== 'mine' || canListOwn) && hasPage(item.page));
}

// 消息中的链接只映射到当前用户可访问的任务页。
export function messagePage(path: string | null | undefined, available: readonly (typeof queues)[number][]) {
  const route = path?.split('?')[0];
  return available.find(item => '/' + item.page.slice('workflow/'.length) === route)?.page;
}

export function messageTitle(item: InboxMessage) {
  return item.data?.noticeTitle || item.message || item.title;
}
export function messageContent(item: InboxMessage) {
  return item.content || item.data?.noticeContent || item.message || item.title;
}
