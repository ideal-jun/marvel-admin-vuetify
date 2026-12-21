import { getAuthorization } from '@/service/request/shared';
import { readMessageStream } from './message-stream';
import { request, serviceBaseURL } from '@/service/request';

export type MessageCategory = 'notice' | 'workflow' | 'system';
export type UnreadCounts = Record<MessageCategory, number>;

export interface InboxMessage {
  messageId: string;
  viewed?: boolean;
  category?: MessageCategory;
  title: string;
  message: string;
  content?: string | null;
  path?: string | null;
  createTime: string;
  data?: { noticeId?: string; noticeTitle?: string; noticeContent?: string } | null;
}
export type MessageBox = Record<'noticeList' | 'systemList' | 'workflowList', InboxMessage[]>;

export function fetchMessageBox() {
  return request<MessageBox>({ url: '/resource/message/box' });
}

// EventSource 不支持自定义鉴权头，使用 fetch 避免令牌进入 URL。
export async function listenForMessages(signal: AbortSignal, notify: (workflow: boolean) => void) {
  const authorization = getAuthorization();
  if (!authorization) return 'stop';
  const response = await fetch(`${serviceBaseURL.replace(/\/$/, '')}/resource/message`, {
    signal,
    headers: { authorization, Accept: 'text/event-stream' }
  });
  if (response.status >= 500) return 'closed';
  if (!response.ok || !response.body || !response.headers.get('content-type')?.startsWith('text/event-stream')) {
    return 'stop';
  }
  return readMessageStream(response.body, notify);
}

export type MessageScope = 'all' | 'unread' | 'read';
export function fetchInbox(category: MessageCategory | 'all', filter: MessageScope, page: number) {
  return request<{ rows: InboxMessage[]; total: number }>({
    url: '/resource/message/inbox',
    params: { category: category === 'all' ? undefined : category, filter, page }
  });
}
export interface MessageCount {
  category: MessageCategory;
  total: number | string;
  unread: number | string;
  lastId: string;
}
export interface ClearTarget {
  filter: MessageScope;
  scope: MessageCategory | 'all';
  total: number;
  unread: number;
  lastId: string;
}
export function fetchMessageSummary() {
  return request<MessageCount[]>({ url: '/resource/message/summary' });
}
export function clearMessages({ scope, filter, total, unread, lastId }: ClearTarget) {
  return request<void>({
    url: '/resource/message/clear/' + scope,
    method: 'PUT',
    params: { filter, total, unread, lastId }
  });
}
export function markMessagesRead(category?: MessageCategory) {
  return request<void>({
    url: '/resource/message/read-all' + (category ? '/' + category : ''),
    method: 'PUT'
  });
}
export function markMessage(id: string, hide = false) {
  return request<void>({
    url: `/resource/message/${id}/read`,
    method: 'PUT',
    params: { hide }
  });
}
