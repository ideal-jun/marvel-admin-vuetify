import { request } from '../request';

interface Page<T> {
  rows: T[];
  total: number;
}
interface Role {
  roleId: string;
  roleName: string;
  roleKey: string;
  remark?: string;
  status: string;
}
interface User {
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
function status(value: string): Api.Common.EnableStatus {
  return value === '0' ? '1' : '2';
}

function filters(params: Api.SystemManage.UserSearchParams) {
  return {
    pageNum: params.current,
    pageSize: params.size,
    status: params.status ? Number(params.status) - 1 : undefined
  };
}

export function fetchDepartments(source: 'user' | 'post') {
  return request<Api.SystemManage.DepartmentNode[]>({ url: `/system/${source}/deptTree` });
}

export async function fetchGetUserList(params: Api.SystemManage.UserSearchParams) {
  const { data, error } = await request<Page<User>>({
    url: '/system/user/list',
    params: {
      ...filters(params),
      userName: params.userName,
      nickName: params.nickName,
      deptId: params.deptId || undefined,
      phoneNumber: params.userPhone,
      params:
        params.startDate && params.endDate
          ? {
              beginTime: params.startDate + ' 00:00:00',
              endTime: params.endDate + ' 23:59:59'
            }
          : undefined
    }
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
    status: status(row.status)
  };
}

export async function fetchUserDetail(id: string) {
  const { data, error } = await request<{
    user: User & { remark?: string; loginDate?: string };
    roles: Role[];
    roleIds?: string[];
    posts?: { postId: string; postName: string }[];
    postIds?: string[];
  }>({ url: '/system/user/' + id });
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
