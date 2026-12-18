import dayjs from 'dayjs';
import type { Leave, LeaveInput, Queue, WorkItem } from '@/service/api/workflow-runtime';
import type { Definition } from '@/service/api/workflow';

const statuses: Record<string, string> = {
  transfer: '转办',
  delegate: '委派',
  add_signer: '加签',
  remove_signer: '减签',
  take_back: '拿回',
  auto_pass: '自动审批',
  pending: '待审批',
  pass: '已通过',
  reject: '已驳回',
  copy: '抄送',
  draft: '草稿',
  waiting: '待审核',
  finish: '已完成',
  cancel: '已撤销',
  invalid: '已作废',
  back: '已退回',
  termination: '已终止'
};
export const statusLabel = (value: string) => statuses[value] || value || '—';
export const canRevise = (status: string) => ['draft', 'cancel', 'back'].includes(status);
export const leaveTypes = ['事假', '病假', '年假', '调休', '婚假', '产假', '其他'];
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
