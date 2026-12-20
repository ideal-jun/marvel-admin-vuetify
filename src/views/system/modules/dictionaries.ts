import type { ListPage } from './list-page';
import { useDict } from '@/store/modules/dict';
import { definition, type Resource, type Field } from './resources';

const dictionaries: Record<string, string> = {
  deptCategory: 'sys_dept_category',
  gender: 'sys_user_gender',
  noticeType: 'sys_notice_type',
  visible: 'sys_show_hide',
  deviceType: 'sys_device_type',
  businessType: 'sys_oper_type'
};

export function useDefinition(resource: Resource | ListPage) {
  const spec = typeof resource === 'string' ? definition(resource) : resource;
  const sources = new Map<string, ReturnType<typeof useDict>>();
  function bind(f: Field) {
    const dict =
      typeof resource !== 'string'
        ? f.dict
        : f.key === 'status'
          ? spec.log
            ? 'sys_common_status'
            : resource === 'notice'
              ? 'sys_notice_status'
              : resource === 'ossConfig'
                ? 'sys_yes_no'
                : 'sys_normal_disable'
          : (dictionaries[f.key] ?? (f.choices?.Y ? 'sys_yes_no' : undefined));
    if (!dict) return f;
    const source = sources.get(dict) ?? useDict(dict);
    sources.set(dict, source);
    return {
      ...f,
      get label() {
        return f.label;
      },
      dict,
      get choices() {
        return source.items.value.length ? source.labels.value : f.choices;
      }
    };
  }
  return {
    ...spec,
    get title() {
      return spec.title;
    },
    fields: spec.fields.map(bind),
    filters: spec.filters.map(bind),
    display: spec.display.map(bind)
  };
}
