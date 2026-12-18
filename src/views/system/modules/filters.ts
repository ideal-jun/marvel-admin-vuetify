import type { ManagementKey, Row } from './resources';

export type SearchValues = Row &
  Partial<Record<`start:${string}` | `end:${string}`, string | null>> & {
    deptId?: string | null;
    beginTime?: string | null;
    endTime?: string | null;
  };

// 文件管理和日志的日期字段由各自的查询接口定义。
export const dateLabels: Partial<Record<ManagementKey, App.I18n.I18nKey>> = {
  role: 'page.manage.system.created',
  dept: 'page.manage.system.created',
  post: 'page.manage.system.created',
  dict: 'page.manage.system.created',
  config: 'page.manage.system.created',
  oss: 'page.manage.system.uploaded',
  logininfo: 'page.manage.system.loginTime',
  operlog: 'page.manage.system.operationTime'
};

export function cleanFilters<T extends object>(values: T) {
  return Object.fromEntries(
    Object.entries(values)
      .map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value])
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
  ) as Partial<T>;
}

export function listParams(
  key: ManagementKey,
  values: SearchValues,
  dateField?: string,
  ranges: { key: string }[] = []
) {
  const { beginTime, endTime, ...params } = cleanFilters(values);
  if (key === 'operlog' && params.businessType != null) {
    params.businessTypes = params.businessType;
    delete params.businessType;
  }
  function range(field: string, start: unknown, end: unknown) {
    if (typeof start !== 'string' || typeof end !== 'string' || !start || !end) return;

    const suffix = field[0].toUpperCase() + field.slice(1);
    params[`params[begin${suffix}]`] = start + ' 00:00:00';
    params[`params[end${suffix}]`] = end + ' 23:59:59';
  }
  range(dateField || (key === 'oss' ? 'createTime' : 'time'), beginTime, endTime);
  for (const { key: field } of ranges) {
    range(field, params['start:' + field], params['end:' + field]);
    delete params['start:' + field];
    delete params['end:' + field];
  }
  return params;
}
