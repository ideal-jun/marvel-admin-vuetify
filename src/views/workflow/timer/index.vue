<script setup lang="ts">
import { computed, ref, onActivated } from 'vue';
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
import { events, statuses, timerAction, timerParams, type Filters } from './modules/options';
import Trigger from './modules/trigger.vue';

const { hasAuth } = useAuth();
const canQuery = hasAuth('workflow:eventWait:query');
const canTrigger = hasAuth('workflow:eventWait:trigger');
const query = ref<Filters>({});
const applied = ref<TimerQuery>({});
const count = computed(() => Object.keys(applied.value).filter(key => key !== 'nextTriggerAtTo').length);
const summary = ref<TimerSummary>();
const detail = ref<TimerRecord>();
const trigger = ref<InstanceType<typeof Trigger>>();
const busy = ref(false);
const { columns, columnChecks, resetColumns } = useProColumns<TimerRecord, 'index' | 'operate'>(
  () => [
    { field: 'index', title: '序号', type: 'seq', align: 'center', width: 72 },
    { field: 'flowName', title: '流程名称', minWidth: 180, slots: { default: 'flowName' } },
    { field: 'eventTypeName', title: '事件类型', minWidth: 118 },
    { field: 'nodeCode', title: '节点编码', minWidth: 135 },
    { field: 'statusName', title: '状态', minWidth: 110, slots: { default: 'statusName' } },
    { field: 'nextTriggerAt', title: '下次触发时间', minWidth: 180 },
    { field: 'retryCount', title: '重试次数', width: 102, align: 'center' },
    { field: 'businessId', title: '业务编号', minWidth: 185 },
    { field: 'createTime', title: '创建时间', minWidth: 180 },
    {
      field: 'operate',
      title: '操作',
      width: 155,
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
    return {
      data: result.error ? null : { records: result.data.rows, total: Number(result.data.total), current, size }
    };
  }
);
let activated = false;
onActivated(() => {
  if (activated) getData();
  activated = true;
});
function search() {
  applied.value = timerParams(query.value);
  getDataByPage();
}
async function inspect(row: TimerRecord) {
  const result = await fetchTimer(row.id);
  if (!result.error) detail.value = result.data;
}
async function revive(row: TimerRecord) {
  if (
    busy.value ||
    !(await confirmAction(
      '确认恢复《' + row.flowName + '》节点 ' + row.nodeCode + ' 的定时任务？系统将重新计算触发时间。'
    ))
  )
    return;
  busy.value = true;
  try {
    const { error } = await reviveTimer(row.id);
    if (!error) {
      message.success('任务已恢复');
      getData();
    }
  } finally {
    busy.value = false;
  }
}
const fields: [keyof TimerRecord, string][] = [
  ['flowName', '流程名称'],
  ['eventTypeName', '事件类型'],
  ['id', '任务编号'],
  ['definitionId', '流程定义编号'],
  ['instanceId', '流程实例编号'],
  ['businessId', '业务编号'],
  ['nodeCode', '节点编码'],
  ['statusName', '状态'],
  ['triggerType', '触发方式'],
  ['triggerInterval', '触发间隔'],
  ['timezone', '时区'],
  ['nextTriggerAt', '下次触发时间'],
  ['repeatCount', '重复次数'],
  ['maxRepeatCount', '最大重复次数'],
  ['retryCount', '重试次数'],
  ['maxRetryCount', '最大重试次数'],
  ['retryAt', '重试时间'],
  ['updateTime', '更新时间']
];
</script>

<template>
  <ListPageLayout>
    <template #search>
      <ProSearchPanel v-model:model="query" :active-count="count" @search="search" @reset="search">
        <VCol><VTextField v-model="query.flowCode" label="流程编码" placeholder="请输入流程编码" /></VCol>
        <VCol><VTextField v-model="query.businessId" label="业务编号" placeholder="请输入业务编号" /></VCol>
        <VCol><VTextField v-model="query.nodeCode" label="节点编码" placeholder="请输入节点编码" /></VCol>
        <VCol>
          <VSelect v-model="query.statuses" label="状态" placeholder="请选择状态" multiple :items="statuses" />
        </VCol>
        <VCol>
          <VSelect v-model="query.eventTypes" label="事件类型" placeholder="请选择事件类型" multiple :items="events" />
        </VCol>
        <VCol class="search-range">
          <DateRange v-model:start="query.start" v-model:end="query.end" label="下次触发时间" />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :toolbar="{ title: '定时任务', refresh: true }"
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
        <div v-if="summary" class="flex flex-wrap gap-3 text-body-2 text-medium-emphasis">
          <span>待触发 {{ summary.waiting }}</span>
          <span>执行中 {{ summary.running }}</span>
          <span>重试中 {{ summary.retry }}</span>
          <span>已失效 {{ summary.dead }}</span>
          <span>已取消 {{ summary.cancelled }}</span>
        </div>
      </template>
      <template #flowName="{ row }">
        <ProTableCell tone="strong">{{ row.flowName }}</ProTableCell>
      </template>
      <template #statusName="{ row }">
        <ProTableStatus :active="['WAITING', 'RUNNING', 'SUCCESS'].includes(row.status)">
          {{ row.status === 'DEAD' ? '已失效' : row.statusName }}
        </ProTableStatus>
      </template>
      <template #operate="{ row }">
        <ProTableActions>
          <VBtn v-if="canQuery" size="small" variant="text" slim @click="inspect(row)">详情</VBtn>
          <template v-if="canTrigger && timerAction(row)" #more>
            <VListItem v-if="timerAction(row) === 'trigger'" title="手动补发" @click="trigger?.open(row)" />
            <VListItem v-else title="恢复任务" @click="revive(row)" />
          </template>
        </ProTableActions>
      </template>
    </ProTable>
    <template #overlay>
      <Trigger ref="trigger" @saved="getData" />
      <AppDialog :model-value="!!detail" title="定时任务详情" @update:model-value="detail = undefined">
        <VRow v-if="detail">
          <VCol v-if="!detail.timerEnabled" cols="12">
            <VAlert type="warning" variant="tonal">定时引擎未启用</VAlert>
          </VCol>
          <VCol v-for="[key, label] in fields" :key="key" cols="12" sm="6">
            <div class="text-body-2 text-medium-emphasis">{{ label }}</div>
            <div class="break-words">{{ detail[key] ?? '—' }}</div>
          </VCol>
          <VCol v-if="detail.lastError" cols="12" class="break-words text-error">最近错误　{{ detail.lastError }}</VCol>
          <VCol v-if="detail.payload" cols="12">
            <div class="text-body-2 text-medium-emphasis">事件数据</div>
            <pre class="whitespace-pre-wrap break-all">{{ detail.payload }}</pre>
          </VCol>
        </VRow>
        <template #footer><VBtn color="primary" @click="detail = undefined">关闭</VBtn></template>
      </AppDialog>
    </template>
  </ListPageLayout>
</template>
