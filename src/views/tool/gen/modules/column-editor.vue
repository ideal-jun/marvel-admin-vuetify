<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref } from 'vue';
import type { GenColumn } from '@/service/api/gen';
import EditorDialog from '@/views/system/modules/editor-dialog.vue';
import { flags, controls, required, identifier } from './config';
const visible = ref(false);
const draft = ref<GenColumn>();
const emit = defineEmits<{ apply: [column: GenColumn] }>();
function open(row: GenColumn) {
  draft.value = { ...row };
  visible.value = true;
}
function apply() {
  if (draft.value) emit('apply', draft.value);
  visible.value = false;
}
defineExpose({ open });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :title="$t('page.generator.editColumn') + ' · ' + draft?.columnName"
    :loading="false"
    @submit="apply"
  >
    <VRow v-if="draft">
      <VCol cols="12" sm="6">
        <VTextField v-model="draft.columnComment" :label="$t('page.generator.columnDesc')" :rules="[required]" />
      </VCol>
      <VCol cols="12" sm="6">
        <VTextField v-model="draft.javaField" :label="$t('page.generator.javaField')" :rules="[identifier]" />
      </VCol>
      <VCol cols="12" sm="6">
        <VCombobox
          v-model="draft.javaType"
          :label="$t('page.generator.javaType')"
          :items="['String', 'Long', 'Integer', 'Boolean', 'Double', 'BigDecimal', 'LocalDate', 'LocalDateTime']"
          :rules="[required]"
        />
      </VCol>
      <VCol cols="12" sm="6">
        <VSelect
          v-model="draft.htmlType"
          :label="$t('page.generator.control')"
          :items="Object.entries(controls).map(([value, title]) => ({ value, title: $t(title) }))"
        />
      </VCol>
      <VCol cols="12" sm="6">
        <VTextField
          v-model="draft.dictType"
          :label="$t('page.manage.system.dictType')"
          :placeholder="$t('page.generator.dictHint')"
        />
      </VCol>
      <VCol cols="12" sm="6">
        <VSelect
          v-model="draft.queryType"
          :label="$t('page.generator.query')"
          :disabled="draft.isQuery !== '1'"
          :items="['EQ', 'NE', 'GT', 'GE', 'LT', 'LE', 'LIKE', 'BETWEEN']"
        />
      </VCol>
      <VCol cols="12" class="flex flex-wrap gap-3">
        <VCheckbox
          v-for="(title, key) in flags"
          :key="key"
          v-model="draft[key]"
          :label="$t(title)"
          true-value="1"
          false-value="0"
          hide-details
        />
      </VCol>
    </VRow>
  </EditorDialog>
</template>
