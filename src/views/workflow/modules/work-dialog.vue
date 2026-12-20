<script setup lang="ts">
import { $t } from '@/locales/core';
import { computed, ref } from 'vue';
import { useAuthStore } from '@/store/modules/auth';
import { fetchHandlers, operateTask, type TaskOperation } from '@/service/api/workflow-actions';
import { candidates, isOperation, taskOptions, userTitle } from './operations';
import { useAuth } from '@/hooks/business/auth';
import { fetchLeaderOptions, type UserOption } from '@/service/api/system/department';
import { message } from '@/utils/ui';
import { confirmAction } from '@/views/system/modules/actions';
import { useEditor } from '@/views/system/modules/use-editor';
import {
  fetchTask,
  fetchHistory,
  fetchMyHistory,
  fetchBackNodes,
  decide,
  type Decision,
  type Queue,
  type WorkItem
} from '@/service/api/workflow-runtime';
import { canResubmit, historyInstanceId, flowStatusLabel } from './runtime';
const emit = defineEmits<{ saved: [] }>();
const { hasAuth } = useAuth();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
const row = ref<WorkItem>();
const history = ref<WorkItem[]>([]);
const task = ref<WorkItem>();
const resubmitTaskId = ref<string>();
const submitLabel = computed(() =>
  resubmitTaskId.value ? $t('page.workflow.resubmit') : $t('page.workflow.submitDecision')
);
const recipients = ref<UserOption[]>([]);
const selected = ref<string[]>([]);
const allowCopy = computed(
  () => hasAuth('system:user:query') && task.value?.buttonList?.some(button => button.show && button.code === 'copy')
);
const nodes = ref<{ nodeCode: string; nodeName: string }[]>([]);
const auth = useAuthStore();
const handlers = ref<UserOption[]>([]);
const chosen = ref<string[]>([]);
const single = ref<string>();
const actions = computed(() => (task.value ? taskOptions(task.value, hasAuth('system:user:query')) : []));
const decision = ref<Decision | TaskOperation>('completeTask');
const choices = computed(() =>
  isOperation(decision.value) ? candidates(decision.value, recipients.value, handlers.value, auth.userInfo.userId) : []
);
const multiple = computed(() => decision.value === 'addSignature' || decision.value === 'reductionSignature');
const target = ref('');
const opinion = ref('');
const options = computed(() => {
  const buttons = task.value?.buttonList?.filter(b => b.show).map(b => b.code) ?? [];
  return [
    { title: task.value?.applyNode ? $t('page.workflow.resubmit') : $t('page.workflow.agree'), value: 'completeTask' },
    ...(buttons.includes('back') && nodes.value.length
      ? [{ title: $t('page.workflow.returnTask'), value: 'backProcess' }]
      : []),
    ...(buttons.includes('termination') ? [{ title: $t('page.workflow.terminate'), value: 'terminationTask' }] : []),
    ...actions.value
  ];
});
function open(item: WorkItem, source: Queue, resubmit = false) {
  const approve = source === 'waiting';
  return prepare(async () => {
    row.value = item;
    task.value = undefined;
    resubmitTaskId.value = undefined;
    selected.value = [];
    chosen.value = [];
    single.value = undefined;
    handlers.value = [];
    recipients.value = [];
    history.value = [];
    nodes.value = [];
    target.value = '';
    decision.value = 'completeTask';
    opinion.value = '';
    if (approve) {
      const detail = await fetchTask(item.id);
      if (detail.error || !detail.data) return false;
      task.value = detail.data;
      if (actions.value.length) {
        const result = await fetchHandlers(item.id);
        if (!result.error) handlers.value = result.data ?? [];
      }
      if (allowCopy.value || actions.value.some(a => a.value !== 'reductionSignature')) {
        const users = await fetchLeaderOptions();
        if (!users.error) recipients.value = users.data ?? [];
      }
      if (detail.data.buttonList?.some(b => b.code === 'back' && b.show)) {
        const result = await fetchBackNodes(item.id, detail.data.nodeCode);
        if (result.error) return false;
        nodes.value = result.data ?? [];
      }
    }
    if (source === 'mine') {
      const result = await fetchMyHistory(item.id);
      if (result.error || !result.data) return false;
      // 历史接口也包含当前申请人任务，避免将其误显示为第二次退回或撤销。
      const { list, resubmitTaskId: currentTaskId } = result.data;
      history.value = currentTaskId ? list.filter(entry => entry.id !== currentTaskId) : list;
      if (resubmit) {
        if (!canResubmit(item) || !currentTaskId) {
          message.warning($t('page.workflow.resubmitUnavailable'));
          emit('saved');
          return false;
        }
        resubmitTaskId.value = currentTaskId;
      }
    } else if (hasAuth('workflow:instance:query')) {
      const result = await fetchHistory(historyInstanceId(source, item), item.businessId);
      if (result.error && approve) return false;
      if (!result.error) history.value = result.data?.list ?? [];
    }
    return true;
  });
}
function confirm() {
  const applyId = resubmitTaskId.value;
  if (applyId) {
    submit(async () => {
      const { error, data } = await decide(
        applyId,
        'completeTask',
        opinion.value.trim() || $t('page.workflow.resubmit')
      );
      return { error: error || data === false };
    });
    return;
  }
  if (!task.value) {
    visible.value = false;
    return;
  }
  const id = task.value.id;
  const action = decision.value;
  const text = opinion.value.trim();
  if (isOperation(action)) {
    const operation = actions.value.find(o => o.value === action);
    const targets = multiple.value ? chosen.value : single.value ? [single.value] : [];
    if (!operation || !targets.length || targets.some(userId => !choices.value.some(u => u.userId === userId))) {
      message.warning($t('page.workflow.chooseHandler'));
      return;
    }
    if (action === 'reductionSignature' && targets.length >= handlers.value.length) {
      message.warning($t('page.workflow.keepOne'));
      return;
    }
    const names = choices.value
      .filter(u => targets.includes(u.userId))
      .map(userTitle)
      .join('、');
    submit(async () => {
      if (!(await confirmAction($t('page.workflow.operationConfirm', { action: operation.title, names }))))
        return { error: true };
      return operateTask(action, id, targets, text);
    });
    return;
  }
  if (action !== 'completeTask' && !text) {
    message.warning($t('page.workflow.needOpinion'));
    return;
  }
  if (action === 'backProcess' && !target.value) {
    message.warning($t('page.workflow.chooseStep'));
    return;
  }
  submit(async () => {
    if (action === 'terminationTask' && !(await confirmAction($t('page.workflow.terminateConfirm'))))
      return { error: true };
    const copies =
      allowCopy.value && action === 'completeTask' && selected.value.length
        ? recipients.value
            .filter(user => selected.value.includes(user.userId))
            .map(({ userId, nickName }) => ({ userId, nickName }))
        : undefined;
    const { error, data } = await decide(id, action, text, target.value, copies);
    return { error: error || data === false };
  });
}
defineExpose({ open });
</script>

<template>
  <AppDialog
    v-model="visible"
    :title="resubmitTaskId ? submitLabel : task ? $t('page.workflow.review') : $t('page.workflow.details')"
    :loading="busy"
    :confirm-text="task || resubmitTaskId ? submitLabel : $t('common.close')"
    @confirm="confirm"
  >
    <div class="flex flex-col gap-4">
      <div v-if="row">
        <strong>{{ row.flowName }}</strong>
        · {{ row.nodeName }} · {{ flowStatusLabel(row) }}
        <div class="text-body-medium">
          {{ $t('page.workflow.initiator') }} {{ row.createByName || '—' }}　{{ $t('page.workflow.businessId') }}
          {{ row.businessId }}
        </div>
      </div>
      <template v-if="history.length">
        <VDivider />
        <strong>{{ $t('page.workflow.history') }}</strong>
        <VList density="compact">
          <VListItem
            v-for="entry in history"
            :key="entry.id"
            :title="[entry.nodeName, entry.approverName, flowStatusLabel(entry)].filter(Boolean).join(' · ')"
          >
            <div class="text-body-medium break-words">
              {{ entry.updateTime ?? entry.createTime }}　{{ entry.message }}
            </div>
          </VListItem>
        </VList>
      </template>
      <template v-if="resubmitTaskId">
        <VDivider />
        <p>{{ $t('page.workflow.resubmitHint') }}</p>
        <VTextarea v-model="opinion" :label="$t('page.workflow.resubmitNote')" rows="2" hide-details="auto" />
      </template>
      <template v-else-if="task">
        <VDivider />
        <VSelect
          v-model="decision"
          :label="$t('page.workflow.action')"
          :items="options"
          hide-details="auto"
          @update:model-value="
            chosen = [];
            single = undefined;
          "
        />
        <template v-if="isOperation(decision)">
          <VAutocomplete
            v-if="multiple"
            v-model="chosen"
            :items="choices"
            :item-title="userTitle"
            item-value="userId"
            :label="decision === 'addSignature' ? $t('page.workflow.addUsers') : $t('page.workflow.removeUsers')"
            multiple
            chips
            closable-chips
            hide-details="auto"
            :no-data-text="$t('page.workflow.noUsers')"
          />
          <VAutocomplete
            v-else
            v-model="single"
            :items="choices"
            :item-title="userTitle"
            item-value="userId"
            :label="decision === 'transferTask' ? $t('page.workflow.transferTo') : $t('page.workflow.delegateTo')"
            hide-details="auto"
            :no-data-text="$t('page.workflow.noUsers')"
          />
        </template>
        <VSelect
          v-if="decision === 'backProcess'"
          v-model="target"
          :label="$t('page.workflow.returnStep')"
          :items="nodes"
          item-title="nodeName"
          item-value="nodeCode"
          hide-details="auto"
        />
        <VAutocomplete
          v-if="allowCopy && decision === 'completeTask'"
          v-model="selected"
          :label="$t('page.workflow.cc')"
          :placeholder="$t('page.workflow.ccHint')"
          multiple
          chips
          closable-chips
          clearable
          hide-details="auto"
          :items="recipients"
          item-value="userId"
          :item-title="user => (user.userName ? user.nickName + '（' + user.userName + '）' : user.nickName)"
        />
        <VTextarea v-model="opinion" :label="$t('page.workflow.opinion')" rows="3" hide-details="auto" />
      </template>
    </div>
    <template v-if="!task && !resubmitTaskId" #footer>
      <VBtn color="primary" @click="confirm">{{ $t('common.close') }}</VBtn>
    </template>
  </AppDialog>
</template>
