<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref } from 'vue';
import { triggerTimer, type TimerRecord } from '@/service/api/workflow-timer';
import { message } from '@/utils/ui';
import EditorDialog from '@/views/system/modules/editor-dialog.vue';
import { parseVariables } from './options';
const emit = defineEmits<{ saved: [] }>();
const visible = ref(false);
const busy = ref(false);
const target = ref<TimerRecord>();
const businessId = ref('');
const variables = ref('');
function open(row: TimerRecord) {
  target.value = row;
  businessId.value = '';
  variables.value = '';
  visible.value = true;
}
function validate(value: string | null) {
  try {
    parseVariables(value ?? '');
    return true;
  } catch {
    return $t('page.timer.invalid');
  }
}
async function submit() {
  if (!target.value || busy.value) return;
  busy.value = true;
  try {
    const { error, data } = await triggerTimer(
      target.value.id,
      businessId.value?.trim() || undefined,
      parseVariables(variables.value ?? '')
    );
    if (error) return;
    visible.value = false;
    message.success($t('page.timer.triggered', { id: data }));
    emit('saved');
  } finally {
    busy.value = false;
  }
}
defineExpose({ open });
</script>

<template>
  <EditorDialog v-model="visible" :title="$t('page.timer.trigger')" :loading="busy" @submit="submit">
    <VRow>
      <VCol cols="12">{{ $t('page.timer.question', { name: target?.flowName }) }}</VCol>
      <VCol cols="12">
        <VTextField
          v-model="businessId"
          :label="$t('page.workflow.businessId')"
          :placeholder="$t('page.timer.idHint')"
        />
      </VCol>
      <VCol cols="12">
        <VTextarea
          v-model="variables"
          :label="$t('page.workflow.variables')"
          rows="4"
          :placeholder="$t('page.timer.variablesHint')"
          :rules="[validate]"
        />
      </VCol>
    </VRow>
  </EditorDialog>
</template>
