import { $t } from '@/locales/core';
import { generatePage, readGenTable } from './generate';

// 字段名在 readGenTable 中校验。业务文案仅从配置读取，不插入模板表达式。
function renderEditor(page: ReturnType<typeof readGenTable>['page']) {
  const controls = Object.entries(page.fields)
    .filter(([key, f]) => !f.readonly && key !== page.id)
    .map(([key, f]) => {
      const component = f.dict ? 'DictSelect' : f.kind === 'area' ? 'VTextarea' : 'VTextField';
      const extra = f.dict
        ? ` :type="page.fields['${key}'].dict!" searchable`
        : f.kind === 'area'
          ? ' :rows="2"'
          : f.kind === 'number'
            ? ' type="number"'
            : '';
      const when = f.writeOn ? ` v-if="${f.writeOn === 'create' ? '!' : ''}editing"` : '';
      return `      <VCol${when} cols="12" sm="${f.kind === 'area' ? 12 : 6}">
        <${component} v-model="form.${key}" v-bind="field('${key}')"${extra} />
      </VCol>`;
    });
  return `<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref } from 'vue';
import EditorDialog from '@/views/system/modules/editor-dialog.vue';
import { useEditor } from '@/views/system/modules/use-editor';
import { fetchManagementDetail, saveManagementRecord } from '@/service/api/system/management';
import { page } from './page';

const emit = defineEmits<{ saved: [] }>();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
const editing = ref(false);
const form = ref<Record<string, string>>({});
const field = (key: keyof typeof page.fields) => {
  const config = page.fields[key];
  return { label: config.label, rules: config.required ? [(v: unknown) => !!String(v ?? '').trim() || $t('validation.fill', { label: config.label })] : [] };
};

function open(id?: string) {
  return prepare(async () => {
    const detail = id ? await fetchManagementDetail(page.url, id) : null;
    if (detail?.error) return false;
    editing.value = Boolean(id);
    const values: Record<string,string> = {};
    for (const [key, config] of Object.entries(page.fields)) {
      if (config.readonly || key === page.id || config.writeOn === (id ? 'create' : 'edit')) continue;
      values[key] = String(detail?.data?.[key] ?? config.initial ?? '');
    }
    if (id) values[page.id] = id;
    form.value = values;
    return true;
  });
}
function save() {
  return submit(() => saveManagementRecord(page.url, form.value, editing.value));
}
defineExpose({ open });
</script>

<template>
  <EditorDialog v-model="visible" :title="$t(editing ? 'page.manage.system.edit' : 'page.manage.system.add', { name: page.title })" :loading="busy" @submit="save">
    <VRow>
${controls.join('\n')}
    </VRow>
  </EditorDialog>
</template>
`;
}

export function pageFiles(input: unknown, standalone: boolean) {
  const { path, source } = generatePage(input);
  const base = 'src/views/' + path + '/';
  const files: Record<string, string> = { [base + 'index.vue']: source };
  if (standalone) {
    const { page } = readGenTable(input);
    if (page.hierarchy) throw new Error($t('page.generator.treeEditor'));
    const config = JSON.stringify(page, null, 2);
    files[base + 'index.vue'] = `<script setup lang="ts">
import Management from '@/views/system/modules/management.vue';
import { defineListPage } from '@/views/system/modules/list-page';
import Editor from './modules/editor.vue';
import { page } from './modules/page';

const spec = defineListPage(page);
</script>

<template><Management :resource="spec" :editor-component="Editor" /></template>
`;
    files[base + 'modules/page.ts'] = `import type { ListOptions } from '@/views/system/modules/list-page';

export const page: ListOptions<${Object.keys(page.fields)
      .map(k => "'" + k + "'")
      .join(' | ')}> = ${config};
`;
    files[base + 'modules/editor.vue'] = renderEditor(page);
  }
  return files;
}
