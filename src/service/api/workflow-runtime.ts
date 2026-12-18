import { request } from '@/service/request';

export interface Leave {
  id: string;
  applyCode: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  leaveDays: number;
  remark: string;
  status: string;
  flowCode?: string;
}
export type LeaveInput = Pick<Leave, 'startDate' | 'endDate' | 'leaveType' | 'remark' | 'leaveDays' | 'flowCode'> &
  Partial<Pick<Leave, 'id' | 'applyCode'>>;
export interface WorkItem {
  id: string;
  instanceId?: string | null;
  businessId: string;
  flowCode: string;
  flowName: string;
  flowStatus: string;
  flowStatusName?: string;
  formPath?: string;
  nodeCode: string;
  nodeName: string;
  createByName?: string;
  createTime: string;
  updateTime?: string | null;
  activityStatus?: number;
  assigneeNames?: string;
  approverName?: string;
  message?: string;
  targetNodeName?: string;
  buttonList?: { code: string; show: boolean }[];
  applyNode?: boolean;
  nodeRatio?: string;
}
export const lists = {
  running: 'instance/pageByRunning',
  finished: 'instance/pageByFinish',
  mine: 'instance/pageByCurrent',
  waiting: 'task/pageByTaskWait',
  done: 'task/pageByTaskFinish',
  copy: 'task/pageByTaskCopy',
  all: 'task/pageByAllTaskWait',
  allDone: 'task/pageByAllTaskFinish'
};
export type Queue = keyof typeof lists;
type Page<T> = { rows: T[]; total: number };
const root = '/workflow/';
export function fetchWorkItems(queue: Queue, params: object) {
  return request<Page<WorkItem>>({ url: root + lists[queue], params });
}
export function fetchHistory(instanceId?: string, businessId?: string) {
  return request<{ list: WorkItem[] }>({ url: root + 'instance/flowHisTaskList', params: { instanceId, businessId } });
}
export function fetchTask(id: string) {
  return request<WorkItem>({ url: root + 'task/getTask/' + id });
}
export function fetchBackNodes(id: string, code: string) {
  return request<{ nodeCode: string; nodeName: string }[]>({
    url: root + 'task/getBackTaskNode/' + id + '/' + encodeURIComponent(code)
  });
}
export type Decision = 'completeTask' | 'backProcess' | 'terminationTask';
export function decide(
  taskId: string,
  action: Decision,
  message: string,
  nodeCode?: string,
  flowCopyList?: { userId: string; nickName: string }[]
) {
  const data =
    action === 'terminationTask'
      ? { taskId, comment: message }
      : { taskId, message, variables: {}, ...(action === 'backProcess' ? { nodeCode } : { flowCopyList }) };
  return request<boolean | void>({ url: root + 'task/' + action, method: 'post', data });
}
export function cancelApplication(businessId: string) {
  return request({
    url: root + 'instance/cancelProcessApply',
    method: 'put',
    data: { businessId, message: '申请人撤销' }
  });
}
export function toggleInstance(id: string, active: boolean) {
  return request<boolean>({ url: root + 'instance/active/' + id, method: 'put', params: { active } });
}
export function invalidateInstance(id: string, comment: string) {
  return request<boolean>({ url: root + 'instance/invalid', method: 'post', data: { id, comment } });
}
export function deleteInstance(id: string, finished: boolean) {
  return request({
    url: root + 'instance/' + (finished ? 'deleteHisByInstanceIds/' : 'deleteByInstanceIds/') + id,
    method: 'delete'
  });
}
export function fetchLeaves(params: object) {
  return request<Page<Leave>>({ url: root + 'leave/list', params });
}
export function fetchLeave(id: string) {
  return request<Leave>({ url: root + 'leave/' + id });
}
export function saveLeave(data: LeaveInput, start: boolean) {
  return request<Leave>({
    url: root + 'leave' + (start ? '/submitAndFlowStart' : ''),
    method: data.id && !start ? 'put' : 'post',
    data: start ? { ...data, params: { leaveDays: data.leaveDays, leaveType: data.leaveType } } : data
  });
}
export function deleteLeave(id: string) {
  return request({ url: root + 'leave/' + id, method: 'delete' });
}
