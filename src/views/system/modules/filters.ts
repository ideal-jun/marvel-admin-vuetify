import type { Resource, Row } from './resources';

export type SearchValues = Row & { beginTime?: string | null; endTime?: string | null };

// 文件管理和日志的日期字段由各自的查询接口定义。
const dates: Partial<Record<Resource, string>> = {
  role: '创建时间',
  dept: '创建时间',
  post: '创建时间',
  dict: '创建时间',
  config: '创建时间',
  oss: '上传时间',
  logininfo: '登录时间',
  operlog: '操作时间'
};
const secondary: Partial<Record<Resource, string[]>> = {
  oss: ['fileName'],
  operlog: ['businessType', 'operIp']
};
export function filterLayout(key: Resource) {
  const extra = secondary[key] ?? [];
  const dateLabel = dates[key];
  const dateInMore = Boolean(dateLabel) && key !== 'operlog' && key !== 'logininfo';
  const moreKeys = dateInMore ? [...extra, 'beginTime'] : extra;
  return { dateLabel, dateInMore, extra, moreKeys };
}

export function cleanFilters<T extends object>(values: T) {
  return Object.fromEntries(
    Object.entries(values)
      .map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value])
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
  ) as Partial<T>;
}

export function listParams(key: Resource, values: SearchValues) {
  const { beginTime, endTime, businessType, ...params } = cleanFilters(values);
  if (key === 'operlog' && businessType != null) params.businessTypes = businessType;
  if (beginTime && endTime) {
    params[key === 'oss' ? 'params[beginCreateTime]' : 'params[beginTime]'] = beginTime + ' 00:00:00';
    params[key === 'oss' ? 'params[endCreateTime]' : 'params[endTime]'] = endTime + ' 23:59:59';
  }
  return params;
}
