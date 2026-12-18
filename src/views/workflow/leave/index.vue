<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref } from 'vue';
import { onReactivated } from '@/hooks/common/on-reactivated';
import { useAuth } from '@/hooks/business/auth';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { fetchLeaves, deleteLeave, type Leave } from '@/service/api/workflow-runtime';
import { message } from '@/utils/ui';
import { cleanFilters } from '@/views/system/modules/filters';
import { confirmAction, download } from '@/views/system/modules/actions';
import { statusLabel, canRevise, leaveTypes, leaveTypeLabel } from '../modules/runtime';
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
    { field: 'index', title: $t('common.index'), type: 'seq', width: 72, align: 'center' },
    { field: 'applyCode', title: $t('page.leave.code'), minWidth: 166, slots: { default: 'applyCode' } },
    { field: 'leaveType', title: $t('page.leave.type'), minWidth: 110, slots: { default: 'leaveType' } },
    { field: 'startDate', title: $t('page.leave.start'), minWidth: 124, slots: { default: 'startDate' } },
    { field: 'endDate', title: $t('page.leave.end'), minWidth: 124, slots: { default: 'endDate' } },
    { field: 'leaveDays', title: $t('page.leave.days'), width: 78, align: 'center' },
    { field: 'status', title: $t('page.manage.system.status'), minWidth: 108, slots: { default: 'status' } },
    { field: 'remark', title: $t('page.leave.reason'), minWidth: 180 },
    {
      field: 'operate',
      title: $t('common.operate'),
      width: 220,
      fixed: 'right',
      align: 'center',
      slots: { default: 'operate' }
    }
  ],
  useColumnStorage('workflow.leave')
);
const { data, loading, page, pageSize, total, getData, getDataByPage } = useProPagination<Leave>(({ current, size }) =>
  fetchLeaves({ ...applied.value, pageNum: current, pageSize: size })
);
onReactivated(getData);
function search() {
  const values = cleanFilters(query.value);
  if (
    values.startLeaveDays != null &&
    values.endLeaveDays != null &&
    Number(values.startLeaveDays) > Number(values.endLeaveDays)
  ) {
    message.warning($t('page.leave.rangeError'));
    return;
  }
  applied.value = values;
  getDataByPage();
}
async function remove(row: Leave) {
  if (!(await confirmAction($t('page.leave.confirmDelete', { code: row.applyCode })))) return;
  const { error } = await deleteLeave(row.id);
  if (!error) {
    message.success($t('common.deleteSuccess'));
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
          <VSelect
            v-model="query.leaveType"
            :label="$t('page.leave.type')"
            :items="leaveTypes"
            :placeholder="$t('page.leave.typeHint')"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model.number="query.startLeaveDays"
            type="number"
            min="1"
            :label="$t('page.leave.minimum')"
            :placeholder="$t('page.leave.minimumHint')"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model.number="query.endLeaveDays"
            type="number"
            min="1"
            :label="$t('page.leave.maximum')"
            :placeholder="$t('page.leave.maximumHint')"
          />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :toolbar="{
        title: $t('page.leave.title'),
        addLabel: can('add') ? $t('page.leave.add') : undefined,
        refresh: true
      }"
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
          @click="download('/workflow/leave/export', $t('page.leave.title') + '.xlsx', applied)"
        >
          {{ $t('page.manage.system.exportData') }}
        </VBtn>
      </template>
      <template #applyCode="{ row }">
        <ProTableCell tone="strong">{{ row.applyCode }}</ProTableCell>
      </template>
      <template #leaveType="{ row }">{{ leaveTypeLabel(row.leaveType) }}</template>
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
            {{ $t('common.details') }}
          </VBtn>
          <VBtn
            v-if="edit && can('add') && canRevise(row.status)"
            size="small"
            variant="text"
            slim
            @click="editor?.open(row.id, true)"
          >
            {{ $t('page.leave.submit') }}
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
