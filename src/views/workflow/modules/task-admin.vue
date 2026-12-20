<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref } from 'vue';
import { fetchLeaderOptions, type UserOption } from '@/service/api/system/department';
import { fetchHandlers, remindTask, reassignTask } from '@/service/api/workflow-actions';
import type { WorkItem } from '@/service/api/workflow-runtime';
import EditorDialog from '@/views/system/modules/editor-dialog.vue';
import { confirmAction } from '@/views/system/modules/actions';
import { message } from '@/utils/ui';
import { userTitle } from './operations';

const emit = defineEmits<{ saved: [] }>();
const visible = ref(false);
const busy = ref(false);
const task = ref<WorkItem>();
const mode = ref<'remind' | 'assign'>('remind');
const handlers = ref<UserOption[]>([]);
const users = ref<UserOption[]>([]);
const target = ref<string>();
const content = ref('');
async function open(row: WorkItem, action: 'remind' | 'assign') {
  if (busy.value) return;
  busy.value = true;
  try {
    const current = await fetchHandlers(row.id);
    if (current.error) return;
    handlers.value = current.data ?? [];
    if (action === 'assign') {
      const result = await fetchLeaderOptions();
      if (result.error) return;
      users.value = result.data ?? [];
    } else if (!handlers.value.length) {
      message.warning($t('page.workflow.noAssignees'));
      return;
    }
    mode.value = action;
    task.value = row;
    target.value = undefined;
    content.value = '';
    visible.value = true;
  } finally {
    busy.value = false;
  }
}
async function submit() {
  if (!task.value || busy.value) return;
  busy.value = true;
  try {
    const id = task.value.id;
    const assigning = mode.value === 'assign';
    const user = assigning ? users.value.find(item => item.userId === target.value) : undefined;
    if (assigning && !user) return;
    const question = user
      ? $t('page.workflow.assignConfirm', { name: userTitle(user) })
      : $t('page.workflow.remindConfirm');
    if (!(await confirmAction(question))) return;
    const latest = await fetchHandlers(id);
    if (latest.error) return;
    const current = latest.data ?? [];
    if (
      (!assigning && !current.length) ||
      current.length !== handlers.value.length ||
      current.some(person => !handlers.value.some(previous => previous.userId === person.userId))
    ) {
      visible.value = false;
      message.warning($t('page.workflow.changed'));
      emit('saved');
      return;
    }
    const result = user ? await reassignTask(id, user.userId) : await remindTask(id, content.value.trim());
    if (result.error) return;
    message.success(user ? $t('page.workflow.assigned') : $t('page.workflow.reminded'));
    visible.value = false;
    emit('saved');
  } finally {
    busy.value = false;
  }
}
defineExpose({ open });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :loading="busy"
    :title="mode === 'assign' ? $t('page.workflow.assign') : $t('page.workflow.reminder')"
    @submit="submit"
  >
    <VRow>
      <VCol cols="12" class="break-words">
        <strong>{{ task?.flowName }}</strong>
        · {{ task?.nodeName }}
        <div class="text-body-medium">
          {{ $t('page.workflow.handlers') }}　{{ handlers.map(userTitle).join('、') || '—' }}
        </div>
      </VCol>
      <VCol cols="12">
        <VAutocomplete
          v-if="mode === 'assign'"
          v-model="target"
          :label="$t('page.workflow.handler')"
          :items="users"
          item-value="userId"
          :item-title="userTitle"
          :rules="[v => !!v || $t('page.workflow.chooseHandler')]"
        />
        <VTextarea
          v-else
          v-model="content"
          :label="$t('page.workflow.content')"
          rows="3"
          :rules="[v => !!v?.trim() || $t('page.workflow.needContent')]"
        />
      </VCol>
    </VRow>
  </EditorDialog>
</template>
