<script setup lang="ts">
import { taskTone } from '@/hooks/common/table-status';
import { computed, ref } from 'vue';
import { useAuth } from '@/hooks/business/auth';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { fetchTasks, retryTask, cleanCompletedTasks, type Task } from '@/service/api/monitor/task';
import { formatTimestamp } from '@/utils/timestamp';
import { $t } from '@/locales';
import { confirmAction } from '../../system/modules/actions';

const { hasAuth } = useAuth();
const types = computed(() => ({
  OSS_DELETE: $t('page.asyncTask.deleteFile'),
  MAIL: $t('page.asyncTask.mail'),
  SMS: $t('page.asyncTask.sms')
}));
const states = computed(() => ({
  WAITING: $t('page.asyncTask.waiting'),
  RUNNING: $t('page.asyncTask.running'),
  SUCCESS: $t('page.asyncTask.success'),
  FAILED: $t('page.asyncTask.failed')
}));
const options = (items: Record<string, string>) => Object.entries(items).map(([value, title]) => ({ value, title }));
const query = ref({ type: '', status: '' });
const filters = ref({ ...query.value });
const busy = ref(false);
const { data, loading, page, pageSize, total, getData, getDataByPage } = useProPagination<Task>(({ current, size }) =>
  fetchTasks({ ...filters.value, pageNum: current, pageSize: size })
);
const { columns, columnChecks, resetColumns } = useProColumns<Task, 'operate'>(
  () => [
    { field: 'taskType', title: $t('page.asyncTask.type'), minWidth: 120, slots: { default: 'type' } },
    { field: 'status', title: $t('page.asyncTask.status'), width: 106, align: 'center', slots: { default: 'status' } },
    { field: 'retryCount', title: $t('page.asyncTask.count'), width: 88 },
    { field: 'errorMessage', title: $t('page.asyncTask.error'), minWidth: 170 },
    { field: 'createTime', title: $t('page.asyncTask.created'), minWidth: 180, slots: { default: 'created' } },
    { field: 'finishTime', title: $t('page.asyncTask.finished'), minWidth: 180, slots: { default: 'finished' } },
    { field: 'taskId', title: $t('page.asyncTask.id'), minWidth: 300, visible: false },
    {
      field: 'operate',
      title: $t('page.asyncTask.actions'),
      width: 90,
      align: 'center',
      fixed: 'right',
      slots: { default: 'operate' }
    }
  ],
  useColumnStorage('monitor.task')
);

function search() {
  filters.value = { ...query.value };
  getDataByPage();
}

async function execute(id?: string) {
  if (busy.value || !(await confirmAction(id ? $t('page.asyncTask.retryConfirm') : $t('page.asyncTask.cleanConfirm'))))
    return;
  busy.value = true;
  try {
    const { error } = await (id ? retryTask(id) : cleanCompletedTasks());
    if (!error) await getData();
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <ListPageLayout>
    <template #search>
      <ProSearchPanel v-model:model="query" @search="search" @reset="search">
        <VCol>
          <VSelect v-model="query.type" :label="$t('page.asyncTask.type')" clearable :items="options(types)" />
        </VCol>
        <VCol>
          <VSelect v-model="query.status" :label="$t('page.asyncTask.status')" clearable :items="options(states)" />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :filtered="Boolean(filters.type || filters.status)"
      :toolbar="{ title: $t('page.asyncTask.title'), refresh: true }"
      :columns="columns"
      :data="data"
      :loading="loading"
      :total="total"
      row-key="taskId"
      height="100%"
      @refresh="getData"
      @reset-columns="resetColumns"
    >
      <template #toolbarActions>
        <VBtn
          v-if="hasAuth('monitor:task:clean')"
          color="error"
          variant="tonal"
          prepend-icon="mdi-delete-sweep-outline"
          :disabled="busy"
          @click="execute()"
        >
          {{ $t('page.asyncTask.clean') }}
        </VBtn>
      </template>
      <template #type="{ row }">
        <ProTableCell>{{ types[row.taskType as keyof typeof types] ?? row.taskType }}</ProTableCell>
      </template>
      <template #status="{ row }">
        <ProTableStatus :tone="taskTone(row.status)">
          {{ states[row.status as keyof typeof states] ?? row.status }}
        </ProTableStatus>
      </template>
      <template #created="{ row }">{{ formatTimestamp(row.createTime) }}</template>
      <template #finished="{ row }">{{ row.finishTime ? formatTimestamp(row.finishTime) : '—' }}</template>
      <template #operate="{ row }">
        <ProTableActions>
          <VBtn
            v-if="row.status === 'FAILED' && hasAuth('monitor:task:retry')"
            variant="text"
            :disabled="busy"
            @click="execute(row.taskId)"
          >
            {{ $t('page.asyncTask.retry') }}
          </VBtn>
          <ProTableCell v-else tone="muted">—</ProTableCell>
        </ProTableActions>
      </template>
    </ProTable>
  </ListPageLayout>
</template>
