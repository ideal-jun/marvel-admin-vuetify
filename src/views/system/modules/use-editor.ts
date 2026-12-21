import { $t } from '@/locales/core';
import { ref } from 'vue';
import { message } from '@/utils/ui';
import { resources, type Resource } from './resources';
import { validateField } from './validation';

export function useEditor(saved: () => void) {
  const visible = ref(false);
  const busy = ref(false);
  async function open(prepare: () => Promise<boolean>) {
    if (busy.value) return;
    busy.value = true;
    try {
      visible.value = await prepare();
    } finally {
      busy.value = false;
    }
  }
  async function submit(send: () => Promise<{ error: unknown }>) {
    if (busy.value || !visible.value) return;
    busy.value = true;
    try {
      const { error } = await send();
      if (error) return;
      visible.value = false;
      message.success($t('common.saved'));
      saved();
    } finally {
      busy.value = false;
    }
  }
  return { visible, busy, open, submit };
}

/** 独立表单只共享字段文案和校验，布局及联动保留在业务模板中。 */
export function editorFields<T>(resource: Resource, labels: Partial<Record<keyof T, App.I18n.I18nKey>> = {}) {
  const fields = resources[resource].fields;
  const choices = (key: keyof T & string) => fields.find(item => item.key === key)?.choices;
  const options = (key: keyof T & string) =>
    Object.entries(choices(key) ?? {}).map(([value, title]) => ({ value, title }));
  const field = (key: keyof T & string) => {
    const config = fields.find(item => item.key === key);
    if (!config) throw new Error(`未定义表单项 ${resource}.${key}`);
    const labelKey = labels[key];
    const label = labelKey ? $t(labelKey) : config.label;
    return {
      label,
      required: config.required,
      rules: [(value: unknown) => validateField(resource, { ...config, label }, value)]
    };
  };
  return { field, choices, options };
}

/** 详情可能包含审计信息等额外字段，编辑模型仅接收声明过的属性。 */
export function fillForm<T extends object>(defaults: T, record?: Partial<NoInfer<T>>) {
  if (record) {
    for (const key of Object.keys(defaults) as (keyof T)[]) {
      if (record[key] !== undefined) defaults[key] = record[key];
    }
  }
  return defaults;
}
