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

export function fetchUserDepartments() {
  return request<Api.SystemManage.DepartmentNode[]>({ url: '/system/user/deptTree' });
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
  const records = data.rows.map<Api.SystemManage.User>(row => ({
    id: String(row.userId),
    userName: row.userName,
    deptName: row.deptName || '—',
    createTime: row.createTime,
    nickName: row.nickName,
    userPhone: row.phoneNumber || '',
    userEmail: row.email || '',
    userGender: row.gender === '0' ? '1' : row.gender === '1' ? '2' : null,
    userRoles: row.roles?.map(role => role.roleKey) || [],
    status: status(row.status)
  }));
  return {
    data: { records, total: Number(data.total), current: params.current ?? 1, size: params.size ?? 10 },
    error: null
  };
}
