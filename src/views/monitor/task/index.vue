<script setup lang="ts">
import { ref } from 'vue';
import { useAuth } from '@/hooks/business/auth';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { request } from '@/service/request';
import { loginTime } from '@/service/api/monitor/online';
import { confirmAction } from '../../system/modules/actions';

interface Task {
  taskId: string;
  taskType: string;
  status: string;
  retryCount: number;
  errorMessage?: string;
  createTime: number;
  finishTime?: number;
}

const { hasAuth } = useAuth();
const types = { OSS_DELETE: '删除文件', MAIL: '邮件', SMS: '短信' };
const states = { WAITING: '等待执行', RUNNING: '执行中', SUCCESS: '成功', FAILED: '失败' };
const options = (items: Record<string, string>) => Object.entries(items).map(([value, title]) => ({ value, title }));
const query = ref({ type: '', status: '' });
const filters = ref({ ...query.value });
const busy = ref(false);
const { data, loading, page, pageSize, total, getData, getDataByPage } = useProPagination<Task>(({ current, size }) =>
  request<{ rows: Task[]; total: number }>({
    url: '/resource/task/list',
    params: { ...filters.value, pageNum: current, pageSize: size }
  })
);
const { columns, columnChecks, resetColumns } = useProColumns<Task, 'operate'>(
  () => [
    { field: 'taskType', title: '任务类型', minWidth: 120, slots: { default: 'type' } },
    { field: 'status', title: '执行状态', minWidth: 115, slots: { default: 'status' } },
    { field: 'retryCount', title: '失败次数', minWidth: 100 },
    { field: 'errorMessage', title: '最近错误', minWidth: 170 },
    { field: 'createTime', title: '创建时间', minWidth: 180, slots: { default: 'created' } },
    { field: 'finishTime', title: '结束时间', minWidth: 180, slots: { default: 'finished' } },
    { field: 'taskId', title: '任务编号', minWidth: 300 },
    { field: 'operate', title: '操作', width: 90, fixed: 'right', slots: { default: 'operate' } }
  ],
  useColumnStorage('monitor.task')
);

function search() {
  filters.value = { ...query.value };
  getDataByPage();
}

async function execute(id?: string) {
  if (
    busy.value ||
    !(await confirmAction(id ? '确认重新执行该任务？请先核对供应商投递结果。' : '确认清理全部成功任务的记录？'))
  )
    return;
  busy.value = true;
  try {
    const { error } = await request({
      url: id ? `/resource/task/${id}/retry` : '/resource/task/completed',
      method: id ? 'POST' : 'DELETE'
    });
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
        <VCol><VSelect v-model="query.type" label="任务类型" clearable :items="options(types)" /></VCol>
        <VCol><VSelect v-model="query.status" label="执行状态" clearable :items="options(states)" /></VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :toolbar="{ title: '异步任务', refresh: true }"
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
        <VBtn v-if="hasAuth('monitor:task:clean')" color="error" variant="tonal" :disabled="busy" @click="execute()">
          清理成功记录
        </VBtn>
      </template>
      <template #type="{ row }">
        <ProTableCell>{{ types[row.taskType as keyof typeof types] }}</ProTableCell>
      </template>
      <template #status="{ row }">
        <ProTableCell>{{ states[row.status as keyof typeof states] }}</ProTableCell>
      </template>
      <template #created="{ row }">{{ loginTime(row.createTime) }}</template>
      <template #finished="{ row }">{{ row.finishTime ? loginTime(row.finishTime) : '—' }}</template>
      <template #operate="{ row }">
        <ProTableActions>
          <VBtn
            v-if="row.status === 'FAILED' && hasAuth('monitor:task:retry')"
            variant="text"
            :disabled="busy"
            @click="execute(row.taskId)"
          >
            重试
          </VBtn>
          <span v-else>—</span>
        </ProTableActions>
      </template>
    </ProTable>
  </ListPageLayout>
</template>
