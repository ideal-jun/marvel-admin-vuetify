import { onActivated, onMounted, reactive } from 'vue';
import { request } from '@/service/request';
import { definition, type Resource, type Choices, type Field } from './resources';

const dictionaries: Record<string, string> = {
  gender: 'sys_user_gender',
  noticeType: 'sys_notice_type',
  visible: 'sys_show_hide',
  deviceType: 'sys_device_type',
  grantTypeList: 'sys_grant_type',
  businessType: 'sys_oper_type'
};

export function useDefinition(resource: Resource) {
  const spec = definition(resource);
  const loaded = reactive<Record<string, Choices>>({});
  const types = new Set<string>();
  function bind(f: Field) {
    const dict =
      f.key === 'status'
        ? spec.log
          ? 'sys_common_status'
          : resource === 'notice'
            ? 'sys_notice_status'
            : resource === 'ossConfig'
              ? 'sys_yes_no'
              : 'sys_normal_disable'
        : (dictionaries[f.key] ?? (f.choices?.Y ? 'sys_yes_no' : undefined));
    if (!dict) return f;
    types.add(dict);
    return {
      ...f,
      get choices() {
        return loaded[dict] ?? f.choices;
      }
    };
  }
  const result = {
    ...spec,
    fields: spec.fields.map(bind),
    filters: spec.filters.map(bind),
    display: spec.display.map(bind)
  };
  function refresh() {
    for (const dict of types) {
      request<{ dictValue: string; dictLabel: string }[]>({ url: '/system/dict/data/type/' + dict }).then(
        ({ data, error }) => {
          if (!error && data?.length) loaded[dict] = Object.fromEntries(data.map(r => [r.dictValue, r.dictLabel]));
        }
      );
    }
  }
  onMounted(refresh);
  let firstActivation = true;
  onActivated(() => {
    if (!firstActivation) refresh();
    firstActivation = false;
  });
  return result;
}
