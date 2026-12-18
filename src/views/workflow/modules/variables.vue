<script setup lang="ts">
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
    if (!(await confirmAction('确认修改流程变量 ' + entry.key + '？'))) return;
    const latest = await fetchVariables(item.id);
    if (latest.error) return;
    rows.value = latest.data.variableList;
    const original = rows.value.find(v => v.key === entry.key);
    if (!original || original.value !== entry.value) {
      editing.value = undefined;
      message.warning('变量已变化，请核对最新值后再修改');
      return;
    }
    const result = await updateVariable(item.id, entry.key, value.value);
    if (result.error) return;
    original.value = value.value;
    editing.value = undefined;
    message.success('流程变量已更新');
  } finally {
    busy.value = false;
  }
}
defineExpose({ open });
</script>

<template>
  <AppDialog
    v-model="visible"
    title="流程变量"
    :loading="busy"
    :confirm-disabled="value === editing?.value"
    confirm-text="保存"
    @confirm="save"
  >
    <div class="flex flex-col gap-4">
      <strong>{{ current?.flowName }} · {{ current?.businessId }}</strong>
      <template v-if="editing">
        <VTextarea v-model="value" :label="editing.key" rows="4" hide-details="auto" />
      </template>
      <template v-else>
        <div v-if="!rows.length">暂无流程变量</div>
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
              编辑
            </VBtn>
          </div>
          <pre class="whitespace-pre-wrap break-all">{{ format(entry.value) }}</pre>
        </div>
      </template>
    </div>
    <template #footer>
      <template v-if="editing">
        <VBtn :disabled="busy" @click="editing = undefined">取消</VBtn>
        <VBtn color="primary" variant="flat" :loading="busy" :disabled="value === editing.value" @click="save">
          保存
        </VBtn>
      </template>
      <VBtn v-else @click="visible = false">关闭</VBtn>
    </template>
  </AppDialog>
</template>
