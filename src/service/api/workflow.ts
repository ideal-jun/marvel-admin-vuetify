import { request } from '@/service/request';

export interface Category {
  id: string;
  label: string;
  children?: Category[];
}
export interface DefinitionForm {
  flowName: string;
  flowCode: string;
  category: string;
  formPath: string;
}
export interface Definition extends DefinitionForm {
  id: string;
  version: string;
  categoryName?: string;
  isPublish: 0 | 1 | 9;
  activityStatus: 0 | 1;
  createTime: string;
}
const base = '/workflow/definition';
export function fetchCategories() {
  return request<Category[]>({ url: '/workflow/category/categoryTree' });
}
export function fetchDefinitions(
  published: boolean,
  params: Partial<DefinitionForm> & { pageNum: number; pageSize: number }
) {
  return request<{ rows: Definition[]; total: number }>({
    url: base + (published ? '/list' : '/unPublishList'),
    params
  });
}
export function fetchDefinition(id: string) {
  return request<Definition>({ url: base + '/' + id });
}
export function saveDefinition(data: DefinitionForm, id?: string) {
  return request<boolean>({
    url: base,
    method: id ? 'put' : 'post',
    data: id ? { ...data, id } : { ...data, formCustom: 'N', modelValue: 'CLASSICS' }
  });
}
export type DefinitionAction = 'copy' | 'publish' | 'unPublish' | 'active' | 'suspend' | 'remove';
export function changeDefinition(action: DefinitionAction, id: string) {
  if (action === 'remove') return request<void>({ url: base + '/' + id, method: 'delete' });
  const toggle = action === 'active' || action === 'suspend';
  return request<boolean>({
    url: base + '/' + (toggle ? 'active' : action) + '/' + id,
    method: action === 'copy' ? 'post' : 'put',
    params: toggle ? { active: action === 'active' } : undefined
  });
}
export function importDefinition(file: File, category: string) {
  const data = new FormData();
  data.append('file', file);
  data.append('category', category);
  return request<boolean>({ url: base + '/importDef', method: 'post', data });
}
