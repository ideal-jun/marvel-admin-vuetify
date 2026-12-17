<script setup lang="ts">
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
  <EditorDialog v-model="visible" :title="'编辑字段 · ' + draft?.columnName" :loading="false" @submit="apply">
    <VRow v-if="draft">
      <VCol cols="12" sm="6"><VTextField v-model="draft.columnComment" label="字段描述" :rules="[required]" /></VCol>
      <VCol cols="12" sm="6"><VTextField v-model="draft.javaField" label="Java 属性" :rules="[identifier]" /></VCol>
      <VCol cols="12" sm="6">
        <VCombobox
          v-model="draft.javaType"
          label="Java 类型"
          :items="['String', 'Long', 'Integer', 'Boolean', 'Double', 'BigDecimal', 'LocalDate', 'LocalDateTime']"
          :rules="[required]"
        />
      </VCol>
      <VCol cols="12" sm="6">
        <VSelect
          v-model="draft.htmlType"
          label="显示类型"
          :items="Object.entries(controls).map(([value, title]) => ({ value, title }))"
        />
      </VCol>
      <VCol cols="12" sm="6">
        <VTextField v-model="draft.dictType" label="字典类型" placeholder="例如 sys_normal_disable" />
      </VCol>
      <VCol cols="12" sm="6">
        <VSelect
          v-model="draft.queryType"
          label="查询方式"
          :disabled="draft.isQuery !== '1'"
          :items="['EQ', 'NE', 'GT', 'GE', 'LT', 'LE', 'LIKE', 'BETWEEN']"
        />
      </VCol>
      <VCol cols="12" class="flex flex-wrap gap-3">
        <VCheckbox
          v-for="(title, key) in flags"
          :key="key"
          v-model="draft[key]"
          :label="title"
          true-value="1"
          false-value="0"
          hide-details
        />
      </VCol>
    </VRow>
  </EditorDialog>
</template>
