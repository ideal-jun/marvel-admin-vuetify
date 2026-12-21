<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref } from 'vue';
import type { TreeNode } from '@/components/advanced/tree-options';
import { fetchDefinition, saveDefinition, importDefinition, type DefinitionForm } from '@/service/api/workflow';
import EditorDialog from '@/views/system/modules/editor-dialog.vue';
import { useEditor, fillForm } from '@/views/system/modules/use-editor';
import { message } from '@/utils/ui';

defineProps<{ categories: TreeNode[] }>();
const emit = defineEmits<{ saved: [] }>();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
const defaults = (): DefinitionForm => ({ flowCode: '', flowName: '', category: '', formPath: '' });
const form = ref(defaults());
const editing = ref<string>();
const importing = ref(false);
const file = ref<File>();
function open(id?: string, category = '', upload = false) {
  return prepare(async () => {
    const values = defaults();
    values.category = category;
    if (id) {
      const { error, data } = await fetchDefinition(id);
      if (error || !data || data.isPublish !== 0) return false;
      fillForm(values, data);
    }
    file.value = undefined;
    importing.value = upload;
    editing.value = id;
    form.value = values;
    return true;
  });
}
function save() {
  return submit(async () => {
    const { data, error } = importing.value
      ? await importDefinition(file.value!, form.value.category)
      : await saveDefinition(form.value, editing.value);
    if (!error && data === false) message.error($t('page.flowDefinition.saveError'));
    return { error: error || data === false };
  });
}
const required = (value: unknown) => Boolean(String(value ?? '').trim()) || $t('common.required');
defineExpose({ open });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :title="
      importing
        ? $t('page.flowDefinition.importFlow')
        : editing
          ? $t('page.flowDefinition.edit')
          : $t('page.flowDefinition.add')
    "
    :loading="busy"
    @submit="save"
  >
    <VRow>
      <template v-if="!importing">
        <VCol cols="12" sm="6">
          <VTextField
            v-model.trim="form.flowCode"
            :label="$t('page.flowDefinition.code')"
            :readonly="!!editing"
            maxlength="40"
            required
            :rules="[required]"
          />
        </VCol>
        <VCol cols="12" sm="6">
          <VTextField
            v-model.trim="form.flowName"
            :label="$t('page.flowDefinition.name')"
            maxlength="100"
            required
            :rules="[required]"
          />
        </VCol>
      </template>
      <VCol cols="12" sm="6">
        <TreeSelect
          v-model="form.category"
          :items="categories"
          :label="$t('page.flowDefinition.category')"
          required
          :rules="[required]"
        />
      </VCol>
      <VCol v-if="importing" cols="12" sm="6">
        <VFileInput
          v-model="file"
          :label="$t('page.flowDefinition.file')"
          accept=".json"
          required
          :rules="[required]"
        />
      </VCol>
      <VCol v-else cols="12" sm="6">
        <VTextField v-model.trim="form.formPath" :label="$t('page.flowDefinition.path')" maxlength="100" />
      </VCol>
    </VRow>
  </EditorDialog>
</template>
