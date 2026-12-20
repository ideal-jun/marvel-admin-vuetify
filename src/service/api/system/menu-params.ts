export interface MenuForm {
  menuId?: string;
  parentId: string | null;
  menuType: 'M' | 'C' | 'F';
  menuName: string;
  orderNum: number | string;
  path: string;
  component: string;
  perms: string | null;
  icon: string;
  queryParam: string;
  activeMenu: string;
  isFrame: string;
  isCache: string;
  visible: string;
  status: string;
  ext: string;
  remark: string;
}

/** 切换菜单类型保留表单草稿，提交时仅发送当前类型允许的字段。 */
export function menuPayload(form: MenuForm) {
  const { menuId, parentId, menuType, menuName, orderNum, status, remark, path, icon, isFrame, visible, ext } = form;
  const base = { menuId, parentId: parentId || '0', menuType, menuName, orderNum, status, remark };
  const perms = form.perms || null;
  if (menuType === 'F') return { ...base, perms, path: '', visible: '0', isFrame: 'N', isCache: 'N' };
  const route = { ...base, path, icon, isFrame, visible, ext };
  if (menuType === 'M') return { ...route, perms: null };
  return {
    ...route,
    perms,
    component: form.component,
    queryParam: form.queryParam,
    activeMenu: form.activeMenu,
    isCache: form.isCache
  };
}
