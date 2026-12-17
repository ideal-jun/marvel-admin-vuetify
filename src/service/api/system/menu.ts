import { fetchManagementDetail, fetchParentOptions, saveManagementRecord } from './management';
import { type MenuForm, menuPayload } from './menu-params';
const url = '/system/menu';
export function fetchMenu(id: string) {
  return fetchManagementDetail<MenuForm>(url, id);
}
export function fetchMenuParents() {
  return fetchParentOptions(url);
}
export function saveMenu(form: MenuForm) {
  return saveManagementRecord(url, menuPayload(form), Boolean(form.menuId));
}
