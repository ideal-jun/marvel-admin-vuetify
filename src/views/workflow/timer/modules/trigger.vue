<script setup lang="ts">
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
    return '流程变量必须是有效的 JSON 对象';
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
    message.success('已补发，流程实例编号 ' + data);
    emit('saved');
  } finally {
    busy.value = false;
  }
}
defineExpose({ open });
</script>

<template>
  <EditorDialog v-model="visible" title="手动补发" :loading="busy" @submit="submit">
    <VRow>
      <VCol cols="12">确认立即为《{{ target?.flowName }}》创建一个新实例？原定触发时间保持不变。</VCol>
      <VCol cols="12"><VTextField v-model="businessId" label="业务编号" placeholder="留空由系统生成" /></VCol>
      <VCol cols="12">
        <VTextarea
          v-model="variables"
          label="流程变量"
          rows="4"
          placeholder="可选，填写 JSON 对象"
          :rules="[validate]"
        />
      </VCol>
    </VRow>
  </EditorDialog>
</template>
