<script setup lang="ts">
import { reactive } from 'vue';
import { $t } from '@/locales';
import { fetchGetRoleList } from '@/service/api';
import { enableStatusRecord } from '@/constants/business';
import { defaultTransform, useTableOperate, useVuetifyPaginatedTable } from '@/hooks/common/table';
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

const { loading, data, columns, columnChecks, page, pageSize, total, getData, getDataByPage } =
  useVuetifyPaginatedTable({
    api: () => fetchGetRoleList(searchParams),
    transform: defaultTransform,
    columns: () => [
      { title: $t('common.index'), key: 'index', sortable: false, width: 64 },
      { title: $t('page.manage.role.roleName'), key: 'roleName', sortable: false },
      { title: $t('page.manage.role.roleCode'), key: 'roleCode', sortable: false },
      { title: $t('page.manage.role.roleDesc'), key: 'roleDesc', sortable: false },
      { title: $t('page.manage.role.roleStatus'), key: 'status', sortable: false, width: 100 },
      { title: $t('common.operate'), key: 'operate', sortable: false, width: 120, align: 'center' }
    ],
    onPaginationParamsChange: params => {
      searchParams.current = params.page;
      searchParams.size = params.pageSize;
    }
  });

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
  <div class="flex flex-col grow min-h-0 gap-4">
    <RoleSearch v-model:model="searchParams" @search="getDataByPage" />

    <VCard class="flex flex-col grow min-h-0 shadow-sm">
      <VCardTitle class="flex flex-wrap items-center gap-2">
        {{ $t('page.manage.role.title') }}
        <VSpacer />
        <VBtn color="primary" slim density="comfortable" variant="outlined" prepend-icon="mdi-plus" @click="handleAdd">
          {{ $t('page.manage.role.addRole') }}
        </VBtn>
        <VBtn
          variant="outlined"
          color="error"
          slim
          density="comfortable"
          prepend-icon="mdi-delete-sweep-outline"
          :disabled="!checkedRowKeys.length"
          @click="handleBatchDelete"
        >
          {{ $t('common.batchDelete') }}
        </VBtn>
        <VBtn variant="outlined" slim density="comfortable" color="primary" @click="getData">
          <template #prepend>
            <VIcon icon="mdi-refresh" :class="{ 'animate-spin': loading }" />
          </template>
          {{ $t('common.refresh') }}
        </VBtn>
        <TableColumnSetting v-model:columns="columnChecks" />
      </VCardTitle>

      <VDataTableServer
        v-model="checkedRowKeys"
        v-model:page="page"
        v-model:items-per-page="pageSize"
        :headers="columns"
        :items="data"
        :items-length="total"
        :items-per-page-options="[10, 15, 20, 25, 30]"
        :loading="loading"
        item-value="id"
        show-select
        fixed-header
        height="100%"
        class="grow min-h-0"
      >
        <template #item.index="{ index }">{{ (page - 1) * pageSize + index + 1 }}</template>

        <template #item.status="{ item }">
          <VChip v-if="item.status" :color="item.status === '1' ? 'success' : 'warning'" size="small" variant="tonal">
            {{ $t(enableStatusRecord[item.status]) }}
          </VChip>
        </template>

        <template #item.operate="{ item }">
          <VBtn
            icon="mdi-pencil-outline"
            size="small"
            variant="text"
            color="primary"
            :title="$t('common.edit')"
            @click="handleEdit(item.id)"
          />
          <VBtn
            icon="mdi-delete-outline"
            size="small"
            variant="text"
            color="error"
            :title="$t('common.delete')"
            @click="handleDelete()"
          />
        </template>
      </VDataTableServer>
    </VCard>

    <RoleOperateDrawer
      v-model:visible="drawerVisible"
      :operate-type="operateType"
      :row-data="editingData"
      @submitted="getDataByPage"
    />
  </div>
</template>
