import type { TimerQuery, TimerRecord } from '@/service/api/workflow-timer';
import { cleanFilters } from '../../../system/modules/filters';
export const statuses = [
  { value: 'WAITING', title: '待触发' },
  { value: 'RUNNING', title: '执行中' },
  { value: 'RETRY', title: '重试中' },
  { value: 'SUCCESS', title: '成功' },
  { value: 'DEAD', title: '已失效' },
  { value: 'CANCELLED', title: '已取消' }
];
export const events = [
  { value: 'TIMER_START', title: '定时启动' },
  { value: 'TIMER_CATCH', title: '定时捕获' },
  { value: 'TIMER_BOUNDARY', title: '定时边界' }
];
export interface Filters {
  flowCode?: string;
  businessId?: string;
  nodeCode?: string;
  statuses?: string[];
  eventTypes?: string[];
  start?: string | null;
  end?: string | null;
}
export function timerParams(filters: Filters): TimerQuery {
  const { start, end, statuses: selectedStatuses, eventTypes, ...rest } = filters;
  return cleanFilters({
    ...rest,
    statuses: selectedStatuses?.join(','),
    eventTypes: eventTypes?.join(','),
    nextTriggerAtFrom: start ? start + ' 00:00:00' : undefined,
    nextTriggerAtTo: end ? end + ' 23:59:59' : undefined
  });
}
export function timerAction(row: Pick<TimerRecord, 'eventType' | 'status'>) {
  if (row.eventType === 'TIMER_START')
    return row.status === 'WAITING' || row.status === 'RETRY' ? 'trigger' : undefined;
  return row.status === 'DEAD' ? 'revive' : undefined;
}
export function parseVariables(text: string): Record<string, unknown> | undefined {
  if (!text.trim()) return undefined;
  const parsed: unknown = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('请输入 JSON 对象');
  return parsed as Record<string, unknown>;
}
