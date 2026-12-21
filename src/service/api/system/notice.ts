import { request } from '@/service/request';
import { fetchManagementDetail, saveManagementRecord } from './management';

export interface NoticeForm {
  noticeId?: string;
  noticeTitle: string;
  noticeType: string;
  noticeScope: NoticeScope;
  targetIds: string;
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

export type NoticeScope = 'ALL' | 'DEPT' | 'ROLE';

export function publishNotice(id: string) {
  return request({ url: `${url}/${id}/publish`, method: 'put' });
}

export function withdrawNotice(id: string) {
  return request({ url: `${url}/${id}/unpublish`, method: 'put' });
}

export function fetchNoticeDepartments() {
  return request<{ deptId: string; deptName: string; parentId: string }[]>({ url: '/system/dept/optionselect' });
}

export function fetchNoticeRoles() {
  return request<{ roleId: string; roleName: string }[]>({ url: '/system/role/optionselect' });
}
