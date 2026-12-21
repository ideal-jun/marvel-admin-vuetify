<script setup lang="ts">
import { taskTone } from '@/hooks/common/table-status';
import { useDialogContent } from '@/hooks/common/dialog-content';
import { $t } from '@/locales/core';
import { computed, ref } from 'vue';
import { onReactivated } from '@/hooks/common/on-reactivated';
import { useAuth } from '@/hooks/business/auth';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import {
  fetchTimers,
  fetchTimerSummary,
  fetchTimer,
  reviveTimer,
  type TimerQuery,
  type TimerRecord,
  type TimerSummary
} from '@/service/api/workflow-timer';
import { confirmAction } from '@/views/system/modules/actions';
import { message } from '@/utils/ui';
import { events, statuses, timerLabel, timerAction, timerParams, type Filters } from './modules/options';
import Trigger from './modules/trigger.vue';

const { hasAuth } = useAuth();
const canQuery = hasAuth('workflow:eventWait:query');
const canTrigger = hasAuth('workflow:eventWait:trigger');
const query = ref<Filters>({});
const applied = ref<TimerQuery>({});
const count = computed(() => Object.keys(applied.value).filter(key => key !== 'nextTriggerAtTo').length);
const summary = ref<TimerSummary>();
const summaryItems = computed(
  () =>
    [
      { key: 'waiting', label: $t('page.timer.waiting') },
      { key: 'running', label: $t('page.timer.running') },
      { key: 'retry', label: $t('page.timer.retry') },
      { key: 'dead', label: $t('page.flowDefinition.expired') },
      { key: 'cancelled', label: $t('page.timer.cancelled') }
    ] as const
);
const selection = ref<TimerRecord>();
const { content: detail, afterLeave } = useDialogContent(selection);
const trigger = ref<InstanceType<typeof Trigger>>();
const busy = ref(false);
const { columns, columnChecks, resetColumns } = useProColumns<TimerRecord, 'index' | 'operate'>(
  () => [
    { field: 'index', title: $t('common.index'), type: 'seq', align: 'center', width: 56 },
    { field: 'flowName', title: $t('page.flowDefinition.name'), minWidth: 156, slots: { default: 'flowName' } },
    { field: 'eventTypeName', title: $t('page.timer.event'), minWidth: 118, slots: { default: 'eventTypeName' } },
    { field: 'nodeCode', title: $t('page.timer.node'), minWidth: 112 },
    {
      field: 'statusName',
      title: $t('page.manage.system.status'),
      width: 100,
      align: 'center',
      slots: { default: 'statusName' }
    },
    { field: 'nextTriggerAt', title: $t('page.timer.next'), minWidth: 180 },
    { field: 'retryCount', title: $t('page.timer.retries'), width: 96, align: 'center' },
    { field: 'businessId', title: $t('page.workflow.businessId'), minWidth: 185, visible: false },
    { field: 'createTime', title: $t('page.manage.system.created'), minWidth: 180, visible: false },
    {
      field: 'operate',
      title: $t('common.operate'),
      width: 104,
      align: 'center',
      fixed: 'right',
      visible: canQuery || canTrigger,
      slots: { default: 'operate' }
    }
  ],
  useColumnStorage('workflow.timer')
);
let sequence = 0;
const { data, loading, page, pageSize, total, getData, getDataByPage } = useProPagination<TimerRecord>(
  async ({ current, size }) => {
    const requestId = ++sequence;
    const [result, counts] = await Promise.all([
      fetchTimers({ ...applied.value, pageNum: current, pageSize: size }),
      fetchTimerSummary(applied.value)
    ]);
    if (requestId === sequence) summary.value = counts.error ? undefined : counts.data;
    return result;
  }
);
onReactivated(getData);
function search() {
  applied.value = timerParams(query.value);
  getDataByPage();
}
async function inspect(row: TimerRecord) {
  const result = await fetchTimer(row.id);
  if (!result.error) selection.value = result.data;
}
async function revive(row: TimerRecord) {
  if (busy.value || !(await confirmAction($t('page.timer.revive', { name: row.flowName, node: row.nodeCode })))) return;
  busy.value = true;
  try {
    const { error } = await reviveTimer(row.id);
    if (!error) {
      message.success($t('page.timer.restored'));
      getData();
    }
  } finally {
    busy.value = false;
  }
}
const fields = computed<[keyof TimerRecord, string][]>(() => [
  ['flowName', $t('page.flowDefinition.name')],
  ['eventTypeName', $t('page.timer.event')],
  ['id', $t('page.timer.id')],
  ['definitionId', $t('page.timer.definition')],
  ['instanceId', $t('page.timer.instance')],
  ['businessId', $t('page.workflow.businessId')],
  ['nodeCode', $t('page.timer.node')],
  ['statusName', $t('page.manage.system.status')],
  ['triggerType', $t('page.timer.triggerType')],
  ['triggerInterval', $t('page.timer.interval')],
  ['timezone', $t('page.timer.timezone')],
  ['nextTriggerAt', $t('page.timer.next')],
  ['repeatCount', $t('page.timer.repeat')],
  ['maxRepeatCount', $t('page.timer.maxRepeat')],
  ['retryCount', $t('page.timer.retries')],
  ['maxRetryCount', $t('page.timer.maxRetry')],
  ['retryAt', $t('page.timer.retryAt')],
  ['updateTime', $t('page.timer.updated')]
]);
</script>

<template>
  <ListPageLayout>
    <template #search>
      <ProSearchPanel v-model:model="query" :active-count="count" @search="search" @reset="search">
        <VCol>
          <VTextField
            v-model="query.flowCode"
            :label="$t('page.flowDefinition.code')"
            :placeholder="$t('page.flowDefinition.codeHint')"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model="query.businessId"
            :label="$t('page.workflow.businessId')"
            :placeholder="$t('page.timer.businessHint')"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model="query.nodeCode"
            :label="$t('page.timer.node')"
            :placeholder="$t('page.timer.nodeHint')"
          />
        </VCol>
        <VCol>
          <VSelect
            v-model="query.statuses"
            :label="$t('page.manage.system.status')"
            :placeholder="$t('page.timer.statusHint')"
            multiple
            :items="statuses"
          />
        </VCol>
        <VCol>
          <VSelect
            v-model="query.eventTypes"
            :label="$t('page.timer.event')"
            :placeholder="$t('page.timer.eventHint')"
            multiple
            :items="events"
          />
        </VCol>
        <template #range>
          <VCol class="search-range">
            <DateRange v-model:start="query.start" v-model:end="query.end" :label="$t('page.timer.next')" />
          </VCol>
        </template>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :filtered="count > 0"
      :toolbar="{ title: $t('page.timer.title'), refresh: true }"
      :columns="columns"
      :data="data"
      :loading="loading || busy"
      :total="total"
      height="100%"
      row-key="id"
      @refresh="getData"
      @reset-columns="resetColumns"
    >
      <template #toolbarInfo>
        <div v-if="summary" class="flex flex-wrap gap-x-4 gap-y-1 text-body-medium">
          <ProTableStatus v-for="item in summaryItems" :key="item.key" :tone="taskTone(item.key.toUpperCase())">
            <span class="text-medium-emphasis">{{ item.label }}</span>
            <strong class="font-medium tabular-nums">{{ summary[item.key] }}</strong>
          </ProTableStatus>
        </div>
      </template>
      <template #flowName="{ row }">
        <ProTableCell tone="strong">{{ row.flowName }}</ProTableCell>
      </template>
      <template #eventTypeName="{ row }">{{ timerLabel(row, 'eventTypeName') }}</template>
      <template #statusName="{ row }">
        <ProTableStatus :tone="taskTone(row.status)">
          {{ row.status === 'DEAD' ? $t('page.flowDefinition.expired') : timerLabel(row, 'statusName') }}
        </ProTableStatus>
      </template>
      <template #operate="{ row }">
        <ProTableActions>
          <VBtn v-if="canQuery" size="small" variant="text" slim @click="inspect(row)">{{ $t('common.details') }}</VBtn>
          <template v-if="canTrigger && timerAction(row)" #more>
            <VListItem
              v-if="timerAction(row) === 'trigger'"
              :title="$t('page.timer.trigger')"
              @click="trigger?.open(row)"
            />
            <VListItem v-else :title="$t('page.timer.restore')" @click="revive(row)" />
          </template>
        </ProTableActions>
      </template>
    </ProTable>
    <template #overlay>
      <Trigger ref="trigger" @saved="getData" />
      <AppDialog
        :model-value="!!selection"
        :title="$t('page.timer.details')"
        @update:model-value="selection = undefined"
        @after-leave="afterLeave"
      >
        <VRow v-if="detail">
          <VCol v-if="!detail.timerEnabled" cols="12">
            <VAlert type="warning" variant="tonal">{{ $t('page.timer.off') }}</VAlert>
          </VCol>
          <VCol v-for="[key, label] in fields" :key="key" cols="12" sm="6">
            <div class="text-body-medium text-medium-emphasis">{{ label }}</div>
            <div class="break-words">
              {{ key === 'eventTypeName' || key === 'statusName' ? timerLabel(detail, key) : (detail[key] ?? '—') }}
            </div>
          </VCol>
          <VCol v-if="detail.lastError" cols="12" class="break-words text-error">
            {{ $t('page.timer.error') }}　{{ detail.lastError }}
          </VCol>
          <VCol v-if="detail.payload" cols="12">
            <div class="text-body-medium text-medium-emphasis">{{ $t('page.timer.payload') }}</div>
            <pre class="whitespace-pre-wrap break-all">{{ detail.payload }}</pre>
          </VCol>
        </VRow>
        <template #footer>
          <VBtn color="primary" @click="selection = undefined">{{ $t('common.close') }}</VBtn>
        </template>
      </AppDialog>
    </template>
  </ListPageLayout>
</template>
