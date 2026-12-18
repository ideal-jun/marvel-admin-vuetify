import { computed } from 'vue';
import { $t, getLocale } from '@/locales/core';
import dayjs from 'dayjs';
import type { Leave, LeaveInput, Queue, WorkItem } from '@/service/api/workflow-runtime';
import type { Definition } from '@/service/api/workflow';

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
export const canRevise = (status: string) => ['draft', 'cancel', 'back'].includes(status);
// 请假接口直接使用中文类型，切换语言只改变选项标题。
const leaveLabels = new Map<string, App.I18n.I18nKey>([
  ['事假', 'page.leave.personal'],
  ['病假', 'page.leave.sick'],
  ['年假', 'page.leave.annual'],
  ['调休', 'page.leave.timeOff'],
  ['婚假', 'page.leave.marriage'],
  ['产假', 'page.leave.maternity'],
  ['其他', 'page.manage.system.other']
]);
export const leaveTypes = computed(() => Array.from(leaveLabels, ([value, key]) => ({ value, title: $t(key) })));
export function leaveTypeLabel(value: string) {
  const key = leaveLabels.get(value);
  return key ? $t(key) : value;
}
export function isLeave(row: Pick<WorkItem, 'flowCode' | 'formPath'>) {
  return row.formPath?.split('?')[0] === '/workflow/leaveEdit/index' || /^(demo_leave|leave)/.test(row.flowCode);
}
export function availableLeaveFlow(row: Definition) {
  return isLeave(row) && /^(demo|leave)/.test(row.flowCode) && row.activityStatus === 1 && row.isPublish === 1;
}
export function leaveInput(
  form: { start: string | null; end: string | null; leaveType: string; remark: string; flowCode?: string },
  current?: Leave
): LeaveInput | null {
  const { start, end, remark, leaveType, flowCode } = form;
  if (
    !start ||
    !end ||
    end < start ||
    !leaveType ||
    dayjs(start).format('YYYY-MM-DD') !== start ||
    dayjs(end).format('YYYY-MM-DD') !== end
  )
    return null;
  return {
    ...(current ? { id: current.id, applyCode: current.applyCode } : {}),
    leaveType,
    remark: remark.trim(),
    flowCode,
    startDate: start + ' 00:00:00',
    endDate: end + ' 00:00:00',
    leaveDays: dayjs(end).diff(dayjs(start), 'day') + 1
  };
}

// 只有实例列表的行主键是实例 ID。抄送可能只提供业务编号。
export function historyInstanceId(source: Queue, row: Pick<WorkItem, 'id' | 'instanceId'>) {
  return ['running', 'finished', 'mine'].includes(source) ? row.id : (row.instanceId ?? undefined);
}
