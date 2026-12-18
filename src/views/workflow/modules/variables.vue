<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref } from 'vue';
import { fetchVariables, updateVariable, type Variable } from '@/service/api/workflow-actions';
import type { WorkItem } from '@/service/api/workflow-runtime';
import { useAuth } from '@/hooks/business/auth';
import { message } from '@/utils/ui';
import { confirmAction } from '@/views/system/modules/actions';
import { editableVariable } from './operations';

const { hasAuth } = useAuth();
const visible = ref(false);
const busy = ref(false);
const rows = ref<Variable[]>([]);
const current = ref<WorkItem>();
const editing = ref<Variable>();
const value = ref('');
const format = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v, null, 2));
async function open(item: WorkItem) {
  if (busy.value) return;
  busy.value = true;
  try {
    const result = await fetchVariables(item.id);
    if (result.error) return;
    rows.value = result.data.variableList;
    current.value = item;
    editing.value = undefined;
    visible.value = true;
  } finally {
    busy.value = false;
  }
}
async function save() {
  const item = current.value;
  const entry = editing.value;
  if (!item || !entry || busy.value || !editableVariable(entry) || !hasAuth('workflow:instance:variable')) return;
  busy.value = true;
  try {
    if (!(await confirmAction($t('page.workflow.variableConfirm', { key: entry.key })))) return;
    const latest = await fetchVariables(item.id);
    if (latest.error) return;
    rows.value = latest.data.variableList;
    const original = rows.value.find(v => v.key === entry.key);
    if (!original || original.value !== entry.value) {
      editing.value = undefined;
      message.warning($t('page.workflow.variableChanged'));
      return;
    }
    const result = await updateVariable(item.id, entry.key, value.value);
    if (result.error) return;
    original.value = value.value;
    editing.value = undefined;
    message.success($t('page.workflow.updated'));
  } finally {
    busy.value = false;
  }
}
defineExpose({ open });
</script>

<template>
  <AppDialog
    v-model="visible"
    :title="$t('page.workflow.variables')"
    :loading="busy"
    :confirm-disabled="value === editing?.value"
    :confirm-text="$t('common.save')"
    @confirm="save"
  >
    <div class="flex flex-col gap-4">
      <strong>{{ current?.flowName }} · {{ current?.businessId }}</strong>
      <template v-if="editing">
        <VTextarea v-model="value" :label="editing.key" rows="4" hide-details="auto" />
      </template>
      <template v-else>
        <div v-if="!rows.length">{{ $t('page.workflow.empty') }}</div>
        <div v-for="entry in rows" :key="entry.key">
          <div class="flex items-center justify-between gap-2">
            <span class="text-medium-emphasis break-all">{{ entry.key }}</span>
            <VBtn
              v-if="editableVariable(entry) && hasAuth('workflow:instance:variable')"
              variant="text"
              size="small"
              @click="
                editing = entry;
                value = String(entry.value);
              "
            >
              {{ $t('common.edit') }}
            </VBtn>
          </div>
          <pre class="whitespace-pre-wrap break-all">{{ format(entry.value) }}</pre>
        </div>
      </template>
    </div>
    <template #footer>
      <template v-if="editing">
        <VBtn :disabled="busy" @click="editing = undefined">{{ $t('common.cancel') }}</VBtn>
        <VBtn color="primary" variant="flat" :loading="busy" :disabled="value === editing.value" @click="save">
          {{ $t('common.save') }}
        </VBtn>
      </template>
      <VBtn v-else @click="visible = false">{{ $t('common.close') }}</VBtn>
    </template>
  </AppDialog>
</template>
