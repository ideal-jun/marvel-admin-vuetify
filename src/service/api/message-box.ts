import { clientId } from '@/service/encryption';
import { getAuthorization } from '@/service/request/shared';
import { readMessageStream } from './message-stream';
import { request, serviceBaseURL } from '@/service/request';

export interface InboxMessage {
  messageId: string;
  title: string;
  message: string;
  content?: string | null;
  path?: string | null;
  createTime: string;
  data?: { noticeTitle?: string; noticeContent?: string } | null;
}
export type MessageBox = Record<'noticeList' | 'systemList' | 'workflowList', InboxMessage[]>;

export function fetchMessageBox() {
  return request<MessageBox>({ url: '/resource/message/box' });
}

// EventSource 不支持自定义鉴权头，使用 fetch 避免令牌进入 URL。
export async function listenForMessages(signal: AbortSignal, notify: () => void) {
  const authorization = getAuthorization();
  if (!authorization) return 'stop';
  const response = await fetch(`${serviceBaseURL.replace(/\/$/, '')}/resource/message`, {
    signal,
    headers: { authorization, clientid: clientId, Accept: 'text/event-stream' }
  });
  if (response.status >= 500) return 'closed';
  if (!response.ok || !response.body || !response.headers.get('content-type')?.startsWith('text/event-stream')) {
    return 'stop';
  }
  return readMessageStream(response.body, notify);
}
