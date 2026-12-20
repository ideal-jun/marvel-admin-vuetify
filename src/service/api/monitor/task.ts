import { request } from '@/service/request';

export interface Task {
  taskId: string;
  taskType: string;
  status: string;
  retryCount: number;
  errorMessage?: string;
  createTime: number;
  finishTime?: number;
}

export function fetchTasks(params: { type: string; status: string; pageNum: number; pageSize: number }) {
  return request<{ rows: Task[]; total: number }>({ url: '/resource/task/list', params });
}

export function retryTask(id: string) {
  return request({ url: '/resource/task/' + encodeURIComponent(id) + '/retry', method: 'POST' });
}

export function cleanCompletedTasks() {
  return request({ url: '/resource/task/completed', method: 'DELETE' });
}
