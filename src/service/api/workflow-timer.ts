import { request } from '@/service/request';

export interface TimerRecord {
  id: string;
  flowName: string;
  definitionId: string;
  instanceId?: string;
  businessId?: string;
  attachedTaskId?: string;
  eventType: string;
  eventTypeName: string;
  eventName?: string;
  nodeCode: string;
  status: string;
  statusName: string;
  triggerType?: string;
  triggerInterval?: string;
  timezone?: string;
  nextTriggerAt?: string;
  retryAt?: string;
  retryCount: number;
  maxRetryCount?: number;
  repeatCount: number;
  maxRepeatCount?: number;
  timerEnabled: boolean;
  lastError?: string;
  payload?: string;
  createTime: string;
  updateTime: string;
}
export type TimerSummary = Record<'waiting' | 'retry' | 'running' | 'dead' | 'cancelled', number>;
export interface TimerQuery {
  flowCode?: string;
  businessId?: string;
  nodeCode?: string;
  statuses?: string;
  eventTypes?: string;
  nextTriggerAtFrom?: string;
  nextTriggerAtTo?: string;
}
const base = '/workflow/eventWait';
export function fetchTimers(params: TimerQuery & { pageNum: number; pageSize: number }) {
  return request<{ rows: TimerRecord[]; total: number }>({ url: base + '/list', params });
}
export function fetchTimerSummary(params: TimerQuery) {
  return request<TimerSummary>({ url: base + '/summary', params });
}
export function fetchTimer(id: string) {
  return request<TimerRecord>({ url: base + '/' + id });
}
export function triggerTimer(waitId: string, businessId?: string, variables?: Record<string, unknown>) {
  return request<string>({ url: base + '/trigger', method: 'post', data: { waitId, businessId, variables } });
}
export function reviveTimer(id: string) {
  return request({ url: base + '/' + id + '/revive', method: 'post' });
}
