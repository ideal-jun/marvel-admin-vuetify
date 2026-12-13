<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { $t } from '@/locales';
import { enableStatusRecord, menuTypeRecord } from '@/constants/business';
import { yesOrNoRecord } from '@/constants/common';
import { fetchGetAllPages, fetchGetMenuList } from '@/service/api';
import MenuOperateModal from './modules/menu-operate-modal.vue';
import type { OperateType } from './modules/menu-operate-modal.vue';

defineOptions({ name: 'ManageMenu' });

const rows = ref<Api.SystemManage.Menu[]>([]);

const allPages = ref<string[]>([]);

const loading = ref(false);

const checkedRowKeys = ref<number[]>([]);

const modalVisible = ref(false);

const operateType = ref<OperateType>('add');

const editingRow = ref<Api.SystemManage.Menu | null>(null);

const headers = computed(() => [
  { title: $t('page.manage.menu.id'), key: 'id', sortable: false, width: 80 },
  { title: $t('page.manage.menu.menuType'), key: 'menuType', sortable: false, width: 90 },
  { title: $t('page.manage.menu.menuName'), key: 'menuName', sortable: false },
  { title: $t('page.manage.menu.icon'), key: 'icon', sortable: false, width: 70, align: 'center' as const },
  { title: $t('page.manage.menu.routeName'), key: 'routeName', sortable: false },
  { title: $t('page.manage.menu.routePath'), key: 'routePath', sortable: false },
  { title: $t('page.manage.menu.menuStatus'), key: 'status', sortable: false, width: 90 },
  { title: $t('page.manage.menu.hideInMenu'), key: 'hideInMenu', sortable: false, width: 100 },
  { title: $t('page.manage.menu.parentId'), key: 'parentId', sortable: false, width: 90 },
  { title: $t('page.manage.menu.order'), key: 'order', sortable: false, width: 70 },
  { title: $t('common.operate'), key: 'operate', sortable: false, width: 240, align: 'end' as const }
]);

function menuNameOf(row: Api.SystemManage.Menu) {
  if (!row.i18nKey) return row.menuName;

  const label = $t(row.i18nKey as App.I18n.I18nKey);

  // 后端给的 i18nKey 可能尚未在当前语言包里定义，回退到菜单名而不是显示 key
  return label === row.i18nKey ? row.menuName : label;
}

async function getData() {
  loading.value = true;

  const { data, error } = await fetchGetMenuList();

  loading.value = false;

  if (error) return;

  rows.value = data.records;
}

async function getAllPages() {
  const { data, error } = await fetchGetAllPages();

  if (!error) {
    allPages.value = data;
  }
}

function openAddModal() {
  operateType.value = 'add';
  editingRow.value = null;
  modalVisible.value = true;
}

function openEditModal(row: Api.SystemManage.Menu) {
  operateType.value = 'edit';
  editingRow.value = { ...row };
  modalVisible.value = true;
}

function openAddChildModal(row: Api.SystemManage.Menu) {
  operateType.value = 'addChild';
  editingRow.value = { ...row };
  modalVisible.value = true;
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

  window.$message?.success($t('common.deleteSuccess'));
  getData();
}

async function handleBatchDelete() {
  if (!checkedRowKeys.value.length) return;

  if (!(await confirmDelete())) return;

  window.$message?.success($t('common.deleteSuccess'));
  checkedRowKeys.value = [];
  getData();
}

onMounted(() => {
  getData();
  getAllPages();
});
</script>

<template>
  <div class="d-flex flex-column flex-grow-1 min-h-0">
    <VCard class="d-flex flex-column flex-grow-1 min-h-0 shadow-sm">
      <VCardTitle class="d-flex align-center">
        {{ $t('page.manage.menu.title') }}
        <VSpacer />
        <VBtn icon="mdi-refresh" variant="text" :loading="loading" :title="$t('common.refresh')" @click="getData" />
        <VBtn
          variant="tonal"
          color="error"
          prepend-icon="mdi-delete-sweep-outline"
          :disabled="!checkedRowKeys.length"
          @click="handleBatchDelete"
        >
          {{ $t('common.batchDelete') }}
        </VBtn>
        <VBtn color="primary" variant="flat" prepend-icon="mdi-plus" class="ml-2" @click="openAddModal">
          {{ $t('page.manage.menu.addMenu') }}
        </VBtn>
      </VCardTitle>

      <VDataTable
        v-model="checkedRowKeys"
        :headers="headers"
        :items="rows"
        :loading="loading"
        item-value="id"
        show-select
        fixed-header
        height="100%"
        class="flex-grow-1 min-h-0"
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
          <VBtn variant="text" color="primary" size="small" @click="openEditModal(item)">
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
        :row-data="editingRow"
        :all-pages="allPages"
        @submitted="getData"
      />
    </VCard>
  </div>
</template>
