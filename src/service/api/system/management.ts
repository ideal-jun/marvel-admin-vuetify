import { request } from '@/service/request';

export type ManagementRow = Record<string, string | number | boolean | string[] | null | undefined>;
export function fetchManagementList(url: string, params: ManagementRow) {
  return request<ManagementRow[] | { rows: ManagementRow[]; total: number }>({ url: url + '/list', params });
}
export function fetchManagementDetail<T = ManagementRow>(url: string, id: string) {
  return request<T>({ url: url + '/' + id });
}
export function saveManagementRecord(url: string, data: object, editing: boolean) {
  return request({ url, method: editing ? 'put' : 'post', data });
}
export function removeRecords(url: string, ids: (string | number)[], cascade = false) {
  return request({ url: url + (cascade ? '/cascade/' : '/') + ids.join(','), method: 'delete' });
}
export function updateRecordStatus(url: string, data: ManagementRow) {
  return request({ url: url + '/changeStatus', method: 'put', data });
}
export function refreshResourceCache(url: string) {
  return request({ url: url + '/refreshCache', method: 'delete' });
}
export function fetchParentOptions(url: string, excludeId?: string) {
  return request<ManagementRow[]>({ url: url + '/list' + (excludeId ? '/exclude/' + excludeId : '') });
}
