import { $t } from '@/locales/core';
import type { WorkItem, Decision } from '@/service/api/workflow-runtime';
import type { TaskOperation, Variable } from '@/service/api/workflow-actions';
import type { UserOption } from '@/service/api/system/department';

export const operations = [
  {
    code: 'transfer',
    value: 'transferTask',
    get title() {
      return $t('page.workflow.transfer');
    }
  },
  {
    code: 'trust',
    value: 'delegateTask',
    get title() {
      return $t('page.workflow.delegate');
    }
  },
  {
    code: 'addSign',
    value: 'addSignature',
    get title() {
      return $t('page.workflow.addSign');
    }
  },
  {
    code: 'subSign',
    value: 'reductionSignature',
    get title() {
      return $t('page.workflow.removeSign');
    }
  }
] as const;
export function taskOptions(task: Pick<WorkItem, 'buttonList' | 'nodeRatio' | 'applyNode'>, canQuery: boolean) {
  if (task.applyNode) return [];
  const enabled = new Set(task.buttonList?.filter(b => b.show).map(b => b.code));
  return operations.filter(
    ({ code }) =>
      enabled.has(code) &&
      (canQuery || code === 'subSign') &&
      (!['addSign', 'subSign'].includes(code) || Number(task.nodeRatio) > 0)
  );
}
export function isOperation(action: Decision | TaskOperation): action is TaskOperation {
  return operations.some(o => o.value === action);
}
export function candidates(action: TaskOperation, users: UserOption[], handlers: UserOption[], self: string) {
  const current = new Set(handlers.map(user => user.userId));
  if (action === 'reductionSignature') return handlers.filter(user => user.userId !== self);
  return users.filter(user => user.userId !== self && !current.has(user.userId));
}
export const userTitle = (user: UserOption) =>
  user.userName ? user.nickName + '（' + user.userName + '）' : user.nickName;

// 后端只支持更新已有字符串变量。引擎维护的身份和业务关联字段仅展示。
const reserved = new Set([
  'initiator',
  'initiatorDeptId',
  'businessId',
  'businessCode',
  'businessTitle',
  'ignore',
  'flowCopyList',
  'handler',
  'assigneeMap'
]);
export function editableVariable(entry: Variable) {
  return typeof entry.value === 'string' && !reserved.has(entry.key);
}
