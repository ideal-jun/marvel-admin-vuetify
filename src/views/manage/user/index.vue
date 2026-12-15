<script setup lang="ts">
import { reactive } from 'vue';
import { $t } from '@/locales';
import { fetchGetUserList } from '@/service/api';
import { enableStatusRecord, userGenderRecord } from '@/constants/business';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { useTableOperate } from '@/hooks/common/table';
import UserSearch from './modules/user-search.vue';
import UserOperateDrawer from './modules/user-operate-drawer.vue';

defineOptions({ name: 'ManageUser' });

const searchParams = reactive<Api.SystemManage.UserSearchParams>({
  current: 1,
  size: 10,
  status: null,
  userName: null,
  userGender: null,
  nickName: null,
  userPhone: null,
  userEmail: null
});

type Row = Api.SystemManage.User;
const { loading, data, page, pageSize, total, getData, getDataByPage } = useProPagination<Row>(params =>
  fetchGetUserList({ ...searchParams, ...params })
);

const { columns, columnChecks } = useProColumns<Row>(() => [
  { field: 'index', type: 'seq', title: $t('common.index'), width: 72, align: 'center' },
  { field: 'userName', title: $t('page.manage.user.userName'), minWidth: 136 },
  {
    field: 'userGender',
    title: $t('page.manage.user.userGender'),
    width: 100,
    align: 'center',
    slots: { default: 'userGender' }
  },
  { field: 'nickName', title: $t('page.manage.user.nickName'), minWidth: 130 },
  { field: 'userPhone', title: $t('page.manage.user.userPhone'), minWidth: 150 },
  { field: 'userEmail', title: $t('page.manage.user.userEmail'), minWidth: 200 },
  {
    field: 'status',
    title: $t('page.manage.user.userStatus'),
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

async function handleDelete(_row: Api.SystemManage.User) {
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
    <UserSearch v-model:model="searchParams" @search="getDataByPage" />

    <VCard class="flex flex-col grow min-w-0 min-h-0 shadow-sm px-4 pb-4">
      <ProTable
        v-model="checkedRowKeys"
        v-model:column-checks="columnChecks"
        v-model:page="page"
        v-model:page-size="pageSize"
        :total="total"
        :toolbar="{
          title: $t('page.manage.user.title'),
          addLabel: $t('page.manage.user.addUser'),
          batchDelete: true,
          refresh: true
        }"
        :aria-label="$t('page.manage.user.title')"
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
        <template #userGender="{ row }">
          <ProTableCell v-if="row.userGender" chip :tone="row.userGender === '1' ? 'accent' : 'danger'">
            {{ $t(userGenderRecord[row.userGender]) }}
          </ProTableCell>
          <span v-else>—</span>
        </template>
        <template #status="{ row }">
          <ProTableStatus :active="row.status ? row.status === '1' : null">
            {{ row.status ? $t(enableStatusRecord[row.status]) : '—' }}
          </ProTableStatus>
        </template>
        <template #operate="{ row }">
          <ProTableActions @edit="handleEdit(row.id)" @delete="handleDelete(row)" />
        </template>
      </ProTable>
    </VCard>

    <UserOperateDrawer
      v-model:visible="drawerVisible"
      :operate-type="operateType"
      :row-data="editingData"
      @submitted="getDataByPage"
    />
  </div>
</template>
