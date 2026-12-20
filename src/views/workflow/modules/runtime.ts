import { $t, getLocale } from '@/locales/core';
import type { Queue, WorkItem } from '@/service/api/workflow-runtime';

const statuses: Record<string, App.I18n.I18nKey> = {
  transfer: 'page.workflow.transfer',
  delegate: 'page.workflow.delegate',
  add_signer: 'page.workflow.addSign',
  remove_signer: 'page.workflow.removeSign',
  take_back: 'page.workflow.takeBack',
  auto_pass: 'page.workflow.auto',
  pending: 'page.workflow.awaiting',
  pass: 'page.workflow.approved',
  reject: 'page.workflow.rejected',
  copy: 'page.workflow.copied',
  draft: 'page.workflow.draft',
  waiting: 'page.workflow.inReview',
  finish: 'page.workflow.complete',
  cancel: 'page.workflow.withdrawn',
  invalid: 'page.workflow.invalid',
  back: 'page.workflow.returned',
  termination: 'page.workflow.terminated'
};
export function statusLabel(value: string) {
  return flowStatusLabel({ flowStatus: value });
}
export function flowStatusLabel({
  flowStatus: value,
  flowStatusName: fallback
}: Pick<WorkItem, 'flowStatus' | 'flowStatusName'>) {
  if (Object.hasOwn(statuses, value) && (!fallback || getLocale() === 'en-US')) return $t(statuses[value]);
  return fallback || value || '—';
}
export function canResubmit(row: Pick<WorkItem, 'flowStatus' | 'activityStatus'>) {
  return row.activityStatus === 1 && (row.flowStatus === 'back' || row.flowStatus === 'cancel');
}

// 只有实例列表的行主键是实例 ID。抄送可能只提供业务编号。
export function historyInstanceId(source: Queue, row: Pick<WorkItem, 'id' | 'instanceId'>) {
  return ['running', 'finished', 'mine'].includes(source) ? row.id : (row.instanceId ?? undefined);
}
