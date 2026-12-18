import { request } from '@/service/request';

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
