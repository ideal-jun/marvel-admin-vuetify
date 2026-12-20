import { request } from '@/service/request';
export type UserOption = { userId: string; nickName: string; userName?: string };
export type PostOption = { postId: string; postName: string };

export function fetchDepartments(source: 'user' | 'post', deptCategory?: string) {
  return request<Api.SystemManage.DepartmentNode[]>({ url: `/system/${source}/deptTree`, params: { deptCategory } });
}
export function fetchPostOptions(deptId: string) {
  return request<PostOption[]>({ url: '/system/post/optionselect', params: { deptId } });
}
export function fetchLeaderOptions(deptId?: string) {
  return request<UserOption[]>({ url: '/system/user/optionselect', params: { deptId } });
}
