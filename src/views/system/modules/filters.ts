import type { ManagementKey, Row } from './resources';

export type SearchValues = Row & { deptId?: string | null; beginTime?: string | null; endTime?: string | null };

// 文件管理和日志的日期字段由各自的查询接口定义。
export const dateLabels: Partial<Record<ManagementKey, string>> = {
  role: '创建时间',
  dept: '创建时间',
  post: '创建时间',
  dict: '创建时间',
  config: '创建时间',
  oss: '上传时间',
  logininfo: '登录时间',
  operlog: '操作时间'
};

export function cleanFilters<T extends object>(values: T) {
  return Object.fromEntries(
    Object.entries(values)
      .map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value])
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
  ) as Partial<T>;
}

export function listParams(key: ManagementKey, values: SearchValues, dateField?: string) {
  const { beginTime, endTime, ...params } = cleanFilters(values);
  if (key === 'operlog' && params.businessType != null) {
    params.businessTypes = params.businessType;
    delete params.businessType;
  }
  if (beginTime && endTime) {
    const field = dateField || (key === 'oss' ? 'createTime' : 'time');
    const suffix = field[0].toUpperCase() + field.slice(1);
    params[`params[begin${suffix}]`] = beginTime + ' 00:00:00';
    params[`params[end${suffix}]`] = endTime + ' 23:59:59';
  }
  return params;
}
