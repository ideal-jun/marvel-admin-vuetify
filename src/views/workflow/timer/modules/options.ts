import { computed } from 'vue';
import { $t, getLocale } from '@/locales/core';
import type { TimerQuery, TimerRecord } from '@/service/api/workflow-timer';
import { cleanFilters } from '../../../system/modules/filters';
export const statuses = computed(() => [
  { value: 'WAITING', title: $t('page.timer.waiting') },
  { value: 'RUNNING', title: $t('page.timer.running') },
  { value: 'RETRY', title: $t('page.timer.retry') },
  { value: 'SUCCESS', title: $t('page.manage.system.success') },
  { value: 'DEAD', title: $t('page.flowDefinition.expired') },
  { value: 'CANCELLED', title: $t('page.timer.cancelled') }
]);
export const events = computed(() => [
  { value: 'TIMER_START', title: $t('page.timer.start') },
  { value: 'TIMER_CATCH', title: $t('page.timer.catchEvent') },
  { value: 'TIMER_BOUNDARY', title: $t('page.timer.boundary') }
]);
export function timerLabel(row: TimerRecord, key: 'statusName' | 'eventTypeName') {
  const status = key === 'statusName';
  if (getLocale() === 'en-US') {
    const options = status ? statuses.value : events.value;
    const code = status ? row.status : row.eventType;
    return options.find(item => item.value === code)?.title ?? row[key];
  }
  return row[key];
}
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
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error($t('page.timer.json'));
  return parsed as Record<string, unknown>;
}
