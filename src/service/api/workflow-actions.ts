import { request } from '@/service/request';
import type { UserOption } from './system/department';

export type TaskOperation = 'transferTask' | 'delegateTask' | 'addSignature' | 'reductionSignature';
export interface Variable {
  key: string;
  value: unknown;
}

export function fetchHandlers(taskId: string) {
  return request<UserOption[]>({ url: '/workflow/task/currentTaskAllUser/' + taskId });
}
export function operateTask(action: TaskOperation, taskId: string, targets: string[], message: string) {
  const handlers =
    action === 'transferTask' || action === 'delegateTask' ? { userId: targets[0] } : { userIds: targets };
  return request({
    url: '/workflow/task/taskOperation/' + action,
    method: 'post',
    data: { taskId, message, ...handlers }
  });
}
export function reassignTask(taskId: string, userId: string) {
  return request({ url: '/workflow/task/updateAssignee/' + userId, method: 'put', data: [taskId] });
}
export function remindTask(taskId: string, message: string) {
  return request({
    url: '/workflow/task/urgeTask',
    method: 'post',
    data: { taskIdList: [taskId], messageType: ['1'], message }
  });
}
export function fetchVariables(instanceId: string) {
  return request<{ variableList: Variable[] }>({ url: '/workflow/instance/instanceVariable/' + instanceId });
}
export function updateVariable(instanceId: string, key: string, value: string) {
  return request({ url: '/workflow/instance/updateVariable', method: 'put', data: { instanceId, key, value } });
}
