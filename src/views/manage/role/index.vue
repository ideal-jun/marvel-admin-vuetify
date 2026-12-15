<script setup lang="ts">
import { reactive } from 'vue';
import { $t } from '@/locales';
import { fetchGetRoleList } from '@/service/api';
import { enableStatusRecord } from '@/constants/business';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { useTableOperate } from '@/hooks/common/table';
import RoleSearch from './modules/role-search.vue';
import RoleOperateDrawer from './modules/role-operate-drawer.vue';

defineOptions({ name: 'ManageRole' });

const searchParams = reactive<Api.SystemManage.RoleSearchParams>({
  current: 1,
  size: 10,
  roleName: null,
  roleCode: null,
  status: null
});

type Row = Api.SystemManage.Role;
const { loading, data, page, pageSize, total, getData, getDataByPage } = useProPagination<Row>(params =>
  fetchGetRoleList({ ...searchParams, ...params })
);

const { columns, columnChecks } = useProColumns<Row>(() => [
  { field: 'index', type: 'seq', title: $t('common.index'), width: 72, align: 'center' },
  { field: 'roleName', title: $t('page.manage.role.roleName'), minWidth: 150 },
  { field: 'roleCode', title: $t('page.manage.role.roleCode'), minWidth: 150 },
  { field: 'roleDesc', title: $t('page.manage.role.roleDesc'), minWidth: 210 },
  {
    field: 'status',
    title: $t('page.manage.role.roleStatus'),
    width: 126,
    align: 'center',
    slots: { default: 'status' }
  },
  {
    field: 'operate',
    title: $t('common.operate'),
    width: 170,
    align: 'center',
    headerAlign: 'center',
    fixed: 'right',
    resizable: false,
    slots: { default: 'operate' }
  }
]);

const { drawerVisible, operateType, editingData, checkedRowKeys, handleAdd, handleEdit, onDeleted, onBatchDeleted } =
  useTableOperate(data, 'id', getData);

async function confirmDelete() {
  return (
    (await window.$dialog?.warning({
      title: $t('common.tip'),
      content: $t('common.confirmDelete'),
      positiveText: $t('common.confirm'),
      negativeText: $t('common.cancel')
    })) ?? false
  );
}

async function handleDelete() {
  if (!(await confirmDelete())) return;

  await onDeleted();
}

async function handleBatchDelete() {
  if (!checkedRowKeys.value.length) return;

  if (!(await confirmDelete())) return;

  await onBatchDeleted();
}
</script>

<template>
  <div class="flex flex-col grow min-w-0 min-h-0 gap-4">
    <RoleSearch v-model:model="searchParams" @search="getDataByPage" />

    <VCard class="flex flex-col grow min-w-0 min-h-0 shadow-sm px-4 pb-4">
      <ProTable
        v-model="checkedRowKeys"
        v-model:column-checks="columnChecks"
        v-model:page="page"
        v-model:page-size="pageSize"
        :total="total"
        :toolbar="{
          title: $t('page.manage.role.title'),
          addLabel: $t('page.manage.role.addRole'),
          batchDelete: true,
          refresh: true
        }"
        :aria-label="$t('page.manage.role.title')"
        :columns="columns"
        :data="data"
        :loading="loading"
        show-select
        height="100%"
        class="grow min-h-0"
        @add="handleAdd"
        @batch-delete="handleBatchDelete"
        @refresh="getData"
      >
        <template #status="{ row }">
          <ProTableStatus :active="row.status ? row.status === '1' : null">
            {{ row.status ? $t(enableStatusRecord[row.status]) : '—' }}
          </ProTableStatus>
        </template>
        <template #operate="{ row }">
          <ProTableActions @edit="handleEdit(row.id)" @delete="handleDelete" />
        </template>
      </ProTable>
    </VCard>

    <RoleOperateDrawer
      v-model:visible="drawerVisible"
      :operate-type="operateType"
      :row-data="editingData"
      @submitted="getDataByPage"
    />
  </div>
</template>
