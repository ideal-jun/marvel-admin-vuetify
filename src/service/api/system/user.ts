import { request } from '@/service/request';
import { encodePayload } from '@/service/encryption';
import type { PostOption } from './department';
import { userFilters } from './user-params';

interface Page<T> {
  rows: T[];
  total: number;
}
export interface Role {
  roleId: string;
  roleName: string;
  roleKey: string;
  remark?: string;
  status: string;
}
interface User {
  deptId?: string;
  remark?: string;
  loginDate?: string;
  userId: string;
  deptName?: string;
  createTime?: string;
  userName: string;
  nickName: string;
  gender: string;
  phoneNumber?: string;
  email?: string;
  status: string;
  roles?: Role[];
}
function userStatus(value: string): Api.Common.EnableStatus {
  return value === '0' ? '1' : '2';
}

export async function fetchGetUserList(params: Api.SystemManage.UserSearchParams) {
  const { data, error } = await request<Page<User>>({
    url: '/system/user/list',
    params: { ...userFilters(params), pageNum: params.current, pageSize: params.size }
  });
  if (error) return { data: null, error };
  const records = data.rows.map(userRecord);
  return {
    data: { records, total: Number(data.total), current: params.current ?? 1, size: params.size ?? 10 },
    error: null
  };
}

function userRecord(row: User): Api.SystemManage.User {
  return {
    id: String(row.userId),
    userName: row.userName,
    deptName: row.deptName || '—',
    createTime: row.createTime,
    nickName: row.nickName,
    userPhone: row.phoneNumber || '',
    userEmail: row.email || '',
    userGender: row.gender === '0' ? '1' : row.gender === '1' ? '2' : null,
    userRoles: row.roles?.map(role => role.roleName) || [],
    status: userStatus(row.status)
  };
}

export interface UserForm {
  userId?: string;
  userName: string;
  nickName: string;
  password?: string;
  deptId?: string | null;
  phoneNumber?: string | null;
  email?: string;
  gender: string;
  roleIds: string[];
  postIds: string[];
  status: string;
  remark?: string;
}
export function fetchUserEditor(id?: string) {
  return request<{ user?: User; roles: Role[]; posts?: PostOption[]; roleIds?: string[]; postIds?: string[] }>({
    url: '/system/user/' + (id ?? '')
  });
}
export function saveUser(form: UserForm) {
  const { password, ...data } = form;
  return request({
    url: '/system/user',
    method: form.userId ? 'put' : 'post',
    data: { ...data, phoneNumber: data.phoneNumber || null, ...(form.userId ? {} : { password }) }
  });
}
export async function resetUserPassword(userId: string, password: string) {
  return request({ url: '/system/user/resetPwd', method: 'put', ...(await encodePayload({ userId, password })) });
}
export function removeUsers(ids: (string | number)[]) {
  return request({ url: '/system/user/' + ids.join(','), method: 'delete' });
}
export function unlockUser(id: string) {
  return request({ url: '/system/user/unlock/' + id });
}
export function changeUserStatus(userId: string, status: '0' | '1') {
  return request({ url: '/system/user/changeStatus', method: 'put', data: { userId, status } });
}
export type AssignedRole = Role & { flag: boolean };
export type AssignmentUser = Pick<User, 'nickName' | 'userName'>;
export function fetchUserRoles(userId: string) {
  return request<{ roles: AssignedRole[]; user: AssignmentUser }>({ url: '/system/user/authRole/' + userId });
}
export function assignUserRoles(userId: string, roleIds: (string | number)[]) {
  return request({ url: '/system/user/authRole', method: 'put', params: { userId, roleIds: roleIds.join(',') } });
}
export async function fetchUserDetail(id: string) {
  const { data, error } = await fetchUserEditor(id);
  if (error || !data?.user) return null;
  const roles = new Set(data.roleIds?.map(String));
  const posts = new Set(data.postIds?.map(String));
  const record = userRecord(data.user);
  return {
    ...record,
    userRoles: data.roleIds
      ? data.roles.filter(role => roles.has(String(role.roleId))).map(role => role.roleName)
      : record.userRoles,
    postNames: data.posts?.filter(post => posts.has(String(post.postId))).map(post => post.postName) ?? [],
    remark: data.user.remark,
    loginDate: data.user.loginDate
  };
}
