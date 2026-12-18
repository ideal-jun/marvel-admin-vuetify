<script setup lang="ts">
import { ref, onActivated } from 'vue';
import { useAuth } from '@/hooks/business/auth';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { fetchLeaves, deleteLeave, type Leave } from '@/service/api/workflow-runtime';
import { message } from '@/utils/ui';
import { cleanFilters } from '@/views/system/modules/filters';
import { confirmAction, download } from '@/views/system/modules/actions';
import { statusLabel, canRevise, leaveTypes } from '../modules/runtime';
import Editor from './modules/editor.vue';
import WorkDialog from '../modules/work-dialog.vue';
const { hasAuth } = useAuth();
const can = (action: string) => hasAuth('workflow:leave:' + action);
const edit = can('edit') && can('query');
const editor = ref<InstanceType<typeof Editor>>();
const detail = ref<InstanceType<typeof WorkDialog>>();
const query = ref<{ leaveType?: string; startLeaveDays?: number; endLeaveDays?: number }>({});
const applied = ref<typeof query.value>({});
const { columns, columnChecks, resetColumns } = useProColumns<Leave, 'index' | 'operate'>(
  () => [
    { field: 'index', title: '序号', type: 'seq', width: 72, align: 'center' },
    { field: 'applyCode', title: '申请编号', minWidth: 166, slots: { default: 'applyCode' } },
    { field: 'leaveType', title: '请假类型', minWidth: 110 },
    { field: 'startDate', title: '开始日期', minWidth: 124, slots: { default: 'startDate' } },
    { field: 'endDate', title: '结束日期', minWidth: 124, slots: { default: 'endDate' } },
    { field: 'leaveDays', title: '天数', width: 78, align: 'center' },
    { field: 'status', title: '状态', minWidth: 108, slots: { default: 'status' } },
    { field: 'remark', title: '请假原因', minWidth: 180 },
    { field: 'operate', title: '操作', width: 220, fixed: 'right', align: 'center', slots: { default: 'operate' } }
  ],
  useColumnStorage('workflow.leave')
);
const { data, loading, page, pageSize, total, getData, getDataByPage } = useProPagination<Leave>(
  async ({ current, size }) => {
    const result = await fetchLeaves({ ...applied.value, pageNum: current, pageSize: size });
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
  const values = cleanFilters(query.value);
  if (
    values.startLeaveDays != null &&
    values.endLeaveDays != null &&
    Number(values.startLeaveDays) > Number(values.endLeaveDays)
  ) {
    message.warning('最少天数不能大于最多天数');
    return;
  }
  applied.value = values;
  getDataByPage();
}
async function remove(row: Leave) {
  if (!(await confirmAction('确认删除请假申请 ' + row.applyCode + '？'))) return;
  const { error } = await deleteLeave(row.id);
  if (!error) {
    message.success('删除成功');
    getData();
  }
}
</script>

<template>
  <ListPageLayout>
    <template #search>
      <ProSearchPanel
        v-model:model="query"
        :active-count="Object.keys(applied).length"
        @search="search"
        @reset="search"
      >
        <VCol>
          <VSelect v-model="query.leaveType" label="请假类型" :items="leaveTypes" placeholder="请选择请假类型" />
        </VCol>
        <VCol>
          <VTextField
            v-model.number="query.startLeaveDays"
            type="number"
            min="1"
            label="最少天数"
            placeholder="请输入最少天数"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model.number="query.endLeaveDays"
            type="number"
            min="1"
            label="最多天数"
            placeholder="请输入最多天数"
          />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :toolbar="{ title: '请假申请', addLabel: can('add') ? '新增请假申请' : undefined, refresh: true }"
      :columns="columns"
      :data="data"
      :loading="loading"
      :total="total"
      height="100%"
      row-key="id"
      @add="editor?.open()"
      @refresh="getData"
      @reset-columns="resetColumns"
    >
      <template #toolbarActions>
        <VBtn
          v-if="can('export')"
          prepend-icon="mdi-export"
          @click="download('/workflow/leave/export', '请假申请.xlsx', applied)"
        >
          导出
        </VBtn>
      </template>
      <template #applyCode="{ row }">
        <ProTableCell tone="strong">{{ row.applyCode }}</ProTableCell>
      </template>
      <template #startDate="{ row }">{{ row.startDate.slice(0, 10) }}</template>
      <template #endDate="{ row }">{{ row.endDate.slice(0, 10) }}</template>
      <template #status="{ row }">
        <ProTableStatus :active="row.status === 'finish' || row.status === 'waiting'">
          {{ statusLabel(row.status) }}
        </ProTableStatus>
      </template>
      <template #operate="{ row }">
        <ProTableActions
          :on-edit="edit && canRevise(row.status) ? () => editor?.open(row.id) : undefined"
          :on-delete="can('remove') && canRevise(row.status) ? () => remove(row) : undefined"
        >
          <VBtn v-if="can('query')" size="small" variant="text" slim @click="detail?.open(undefined, undefined, row)">
            详情
          </VBtn>
          <VBtn
            v-if="edit && can('add') && canRevise(row.status)"
            size="small"
            variant="text"
            slim
            @click="editor?.open(row.id, true)"
          >
            提交
          </VBtn>
        </ProTableActions>
      </template>
    </ProTable>
    <template #overlay>
      <Editor ref="editor" @saved="getData" />
      <WorkDialog ref="detail" />
    </template>
  </ListPageLayout>
</template>
