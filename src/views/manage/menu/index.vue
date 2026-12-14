<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { $t } from '@/locales';
import { enableStatusRecord, menuTypeRecord } from '@/constants/business';
import { yesOrNoRecord } from '@/constants/common';
import { fetchGetAllPages, fetchGetMenuList } from '@/service/api';
import { jsonClone } from '@sa/utils';
import { useTableOperate, useVuetifyTable } from '@/hooks/common/table';
import MenuOperateModal from './modules/menu-operate-modal.vue';
import type { OperateType } from './modules/menu-operate-modal.vue';

defineOptions({ name: 'ManageMenu' });

const allPages = ref<string[]>([]);

const { loading, data, columns, columnChecks, getData } = useVuetifyTable({
  api: () => fetchGetMenuList(),
  transform: response => {
    const { data: result, error } = response;

    if (error) return [];

    return result.records;
  },
  columns: () => [
    { title: $t('page.manage.menu.id'), key: 'id', sortable: false, width: 80 },
    { title: $t('page.manage.menu.menuType'), key: 'menuType', sortable: false, width: 90 },
    { title: $t('page.manage.menu.menuName'), key: 'menuName', sortable: false },
    { title: $t('page.manage.menu.icon'), key: 'icon', sortable: false, width: 70, align: 'center' },
    { title: $t('page.manage.menu.routeName'), key: 'routeName', sortable: false },
    { title: $t('page.manage.menu.routePath'), key: 'routePath', sortable: false },
    { title: $t('page.manage.menu.menuStatus'), key: 'status', sortable: false, width: 90 },
    { title: $t('page.manage.menu.hideInMenu'), key: 'hideInMenu', sortable: false, width: 100 },
    { title: $t('page.manage.menu.parentId'), key: 'parentId', sortable: false, width: 90 },
    { title: $t('page.manage.menu.order'), key: 'order', sortable: false, width: 70 },
    { title: $t('common.operate'), key: 'operate', sortable: false, width: 240, align: 'end' }
  ]
});

const {
  drawerVisible: modalVisible,
  operateType,
  editingData,
  openDrawer: openModal,
  checkedRowKeys,
  handleAdd,
  handleEdit,
  onDeleted,
  onBatchDeleted
} = useTableOperate<Api.SystemManage.Menu, OperateType>(data, 'id', getData);

function menuNameOf(row: Api.SystemManage.Menu) {
  if (!row.i18nKey) return row.menuName;

  const label = $t(row.i18nKey as App.I18n.I18nKey);

  // 后端给的 i18nKey 可能尚未在当前语言包里定义，回退到菜单名而不是显示 key
  return label === row.i18nKey ? row.menuName : label;
}

async function getAllPages() {
  const { data: result, error } = await fetchGetAllPages();

  if (!error) {
    allPages.value = result;
  }
}

function openAddChildModal(row: Api.SystemManage.Menu) {
  operateType.value = 'addChild';
  editingData.value = jsonClone(row);
  openModal();
}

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

onMounted(() => {
  getAllPages();
});
</script>

<template>
  <div class="flex flex-col grow min-h-0 gap-4">
    <VCard class="flex flex-col grow min-h-0 shadow-sm">
      <VCardTitle class="flex flex-wrap items-center gap-2">
        {{ $t('page.manage.menu.title') }}
        <VSpacer />
        <VBtn color="primary" slim density="comfortable" variant="outlined" prepend-icon="mdi-plus" @click="handleAdd">
          {{ $t('page.manage.menu.addMenu') }}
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

      <VDataTable
        v-model="checkedRowKeys"
        :headers="columns"
        :items="data"
        :loading="loading"
        item-value="id"
        show-select
        fixed-header
        height="100%"
        class="grow min-h-0"
      >
        <template #item.menuType="{ item }">
          <VChip :color="item.menuType === '1' ? 'default' : 'primary'" size="small" variant="tonal">
            {{ $t(menuTypeRecord[item.menuType]) }}
          </VChip>
        </template>

        <template #item.menuName="{ item }">{{ menuNameOf(item) }}</template>

        <template #item.icon="{ item }">
          <SvgIcon
            :icon="item.iconType === '1' ? item.icon : undefined"
            :local-icon="item.iconType === '2' ? item.icon : undefined"
            class="text-icon"
          />
        </template>

        <template #item.status="{ item }">
          <VChip v-if="item.status" :color="item.status === '1' ? 'success' : 'warning'" size="small" variant="tonal">
            {{ $t(enableStatusRecord[item.status]) }}
          </VChip>
        </template>

        <template #item.hideInMenu="{ item }">
          <VChip :color="item.hideInMenu ? 'error' : 'default'" size="small" variant="tonal">
            {{ $t(yesOrNoRecord[item.hideInMenu ? 'Y' : 'N']) }}
          </VChip>
        </template>

        <template #item.operate="{ item }">
          <VBtn
            v-if="item.menuType === '1'"
            variant="text"
            color="primary"
            size="small"
            @click="openAddChildModal(item)"
          >
            {{ $t('page.manage.menu.addChildMenu') }}
          </VBtn>
          <VBtn variant="text" color="primary" size="small" @click="handleEdit(item.id)">
            {{ $t('common.edit') }}
          </VBtn>
          <VBtn
            icon="mdi-delete-outline"
            size="small"
            variant="text"
            color="error"
            :title="$t('common.delete')"
            @click="handleDelete()"
          />
        </template>
      </VDataTable>

      <MenuOperateModal
        v-model:visible="modalVisible"
        :operate-type="operateType"
        :row-data="editingData"
        :all-pages="allPages"
        @submitted="getData"
      />
    </VCard>
  </div>
</template>
