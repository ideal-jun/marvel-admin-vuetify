import { request } from '@/service/request';

type Node = Api.SystemManage.DepartmentNode;
export interface RoleUser {
  userId: string;
  userName: string;
  nickName: string;
  phoneNumber?: string;
  deptName?: string;
}
export interface RoleForm {
  roleId?: string;
  roleName: string;
  roleKey: string;
  roleSort: number | string;
  status: string;
  remark: string;
}
export interface RolePermissions {
  dataScope: string;
  menuCheckStrictly: boolean;
  deptCheckStrictly: boolean;
  menuIds: string[];
}
export function fetchRole(id: string) {
  return request<RoleForm & Partial<RolePermissions>>({ url: '/system/role/' + id });
}
export function saveRole(data: RoleForm & Partial<RolePermissions>) {
  return request({ url: '/system/role', method: data.roleId ? 'put' : 'post', data });
}
export function saveRolePermissions(data: RolePermissions & { roleId: string; deptIds: string[] }) {
  return request({ url: '/system/role/permission', method: 'put', data });
}
export function fetchRoleDepartments(roleId: string) {
  return request<{ checkedKeys: string[]; depts: Node[] }>({ url: '/system/role/deptTree/' + roleId });
}
export function fetchRoleMenus(roleId?: string) {
  return request<{ checkedKeys: string[]; menus: Node[] } | Node[]>({
    url: roleId ? '/system/menu/roleMenuTreeselect/' + roleId : '/system/menu/treeselect'
  });
}
export function fetchRoleUsers(
  allocated: boolean,
  params: { roleId: string; userName?: string; phoneNumber?: string; pageNum: number; pageSize: number }
) {
  return request<{ rows: RoleUser[]; total: number }>({
    url: '/system/role/authUser/' + (allocated ? 'allocatedList' : 'unallocatedList'),
    params
  });
}
export function changeRoleUsers(roleId: string, userIds: string, cancel: boolean) {
  return request({
    url: '/system/role/authUser/' + (cancel ? 'cancelAll' : 'selectAll'),
    method: 'put',
    params: { roleId, userIds }
  });
}
