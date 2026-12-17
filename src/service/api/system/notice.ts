import { fetchManagementDetail, saveManagementRecord } from './management';

export interface NoticeForm {
  noticeId?: string;
  noticeTitle: string;
  noticeType: string;
  status: string;
  noticeContent: string;
  remark: string;
}
const url = '/system/notice';
export function fetchNotice(id: string) {
  return fetchManagementDetail<NoticeForm>(url, id);
}
export function saveNotice(data: NoticeForm) {
  return saveManagementRecord(url, data, Boolean(data.noticeId));
}
