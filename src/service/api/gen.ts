import { getToken } from '@/store/modules/auth/shared';
import { request } from '@/service/request';

export interface DbTable {
  tableName: string;
  tableComment: string;
  createTime?: string;
  updateTime?: string;
}
export interface GenTable extends DbTable {
  tableId: string;
  dataName: string;
  className: string;
  tplCategory: 'crud' | 'tree';
  frontendType: 'vue' | 'react';
  packageName: string;
  moduleName: string;
  businessName: string;
  functionName: string;
  functionAuthor: string;
  remark?: string;
  options?: string;
  params: Record<string, unknown>;
}
export interface GenColumn {
  columnId: string;
  tableId: string;
  columnName: string;
  columnType: string;
  columnComment: string;
  javaType: string;
  javaField: string;
  isPk: string;
  isRequired: string;
  isInsert: string;
  isEdit: string;
  isList: string;
  isQuery: string;
  queryType: string;
  htmlType: string;
  dictType: string;
  sort: number;
}

interface Page<T> {
  rows: T[];
  total: number;
}
const base = '/tool/gen';
export const fetchDataNames = () => request<string[]>({ url: base + '/getDataNames' });
export const fetchGenTables = (params: object) => request<Page<GenTable>>({ url: base + '/list', params });
export const fetchDbTables = (params: object) => request<Page<DbTable>>({ url: base + '/db/list', params });
const loadTable = (id: string) => request<{ info: GenTable; rows: GenColumn[] }>({ url: base + '/' + id });

// GenController.getInfo 对 GET 同样限制 5 秒内重复请求。预览和编辑共享读取，表单独立修改。
const details = new Map<
  string,
  { session: string; read: ReturnType<typeof loadTable>; expires: number; stale: boolean }
>();
export async function fetchGenTable(id: string): Promise<Awaited<ReturnType<typeof loadTable>>> {
  const session = getToken();
  const previous = details.get(id);
  if (previous?.session === session && previous.stale) {
    await new Promise(resolve => setTimeout(resolve, Math.max(0, previous.expires - Date.now())));
    if (getToken() !== session) throw new Error('登录状态已变更');
    if (details.get(id) === previous) details.delete(id);
    return fetchGenTable(id);
  }
  let entry = previous;
  if (!entry || entry.session !== session) {
    const current = { session, read: loadTable(id), expires: 0, stale: false };
    details.set(id, current);
    entry = current;
    const clear = () => {
      if (details.get(id) === current) details.delete(id);
    };
    current.read.then(result => {
      if (result.error) {
        clear();
        return;
      }
      current.expires = Date.now() + 5000;
      setTimeout(clear, 5000);
    }, clear);
  }
  const result = await entry.read;
  return result.error ? result : { ...result, data: structuredClone(result.data) };
}
function invalidate(id: string) {
  const entry = details.get(id);
  if (entry) entry.stale = true;
}
export const importTables = (dataName: string, tables: string[]) =>
  request({ url: base + '/importTable', method: 'post', params: { dataName, tables: tables.join(',') } });
export async function saveGenTable(data: GenTable & { columns: GenColumn[] }) {
  const result = await request({ url: base, method: 'put', data });
  if (!result.error) invalidate(data.tableId);
  return result;
}
export const removeGenTables = (ids: string[]) => request({ url: base + '/' + ids.join(','), method: 'delete' });
export async function syncGenTable(id: string) {
  const result = await request({ url: base + '/synchDb/' + id });
  if (!result.error) invalidate(id);
  return result;
}
export const previewGenTable = (id: string) => request<Record<string, string>>({ url: base + '/preview/' + id });
export const genDownloadUrl = (ids: string[]) =>
  ids.length === 1 ? base + '/download/' + ids[0] : base + '/batchGenCode?tableIdStr=' + ids.join(',');
