<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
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
    { title: $t('page.manage.menu.id'), key: 'id', sortable: false, width: 80, nowrap: true },
    { title: $t('page.manage.menu.menuType'), key: 'menuType', sortable: false, width: 96, nowrap: true },
    { title: $t('page.manage.menu.menuName'), key: 'menuName', sortable: false, minWidth: 220, nowrap: true },
    { title: $t('page.manage.menu.icon'), key: 'icon', sortable: false, width: 70, align: 'center', nowrap: true },
    { title: $t('page.manage.menu.routeName'), key: 'routeName', sortable: false, minWidth: 180, nowrap: true },
    { title: $t('page.manage.menu.routePath'), key: 'routePath', sortable: false, minWidth: 200, nowrap: true },
    { title: $t('page.manage.menu.menuStatus'), key: 'status', sortable: false, width: 100, nowrap: true },
    { title: $t('page.manage.menu.hideInMenu'), key: 'hideInMenu', sortable: false, width: 100, nowrap: true },
    { title: $t('page.manage.menu.parentId'), key: 'parentId', sortable: false, width: 110, nowrap: true },
    { title: $t('page.manage.menu.order'), key: 'order', sortable: false, width: 70, nowrap: true },
    {
      title: $t('common.operate'),
      key: 'operate',
      sortable: false,
      width: 250,
      align: 'end',
      fixed: 'end',
      nowrap: true
    }
  ]
});

const expandedKeys = ref<number[]>([]);
const expandInitialized = ref(false);

function collectParentIds(items: Api.SystemManage.Menu[]): number[] {
  const ids: number[] = [];

  const walk = (list: Api.SystemManage.Menu[]) => {
    list.forEach(item => {
      if (!item.children?.length) return;

      ids.push(item.id);
      walk(item.children);
    });
  };

  walk(items);

  return ids;
}

/** 首次拿到数据时默认展开全部父级 */
watch(
  data,
  rows => {
    if (expandInitialized.value || !rows.length) return;

    expandedKeys.value = collectParentIds(rows);
    expandInitialized.value = true;
  },
  { immediate: true }
);

interface MenuTableRow extends Api.SystemManage.Menu {
  level: number;
  hasChildren: boolean;
}

/** 整棵树的全部节点（按 id 查找编辑行时用） */
const allRows = computed(() => {
  const result: Api.SystemManage.Menu[] = [];

  const walk = (items: Api.SystemManage.Menu[]) => {
    items.forEach(item => {
      result.push(item);

      if (item.children?.length) walk(item.children);
    });
  };

  walk(data.value);

  return result;
});

/** 按展开状态拍平成表格行 */
const tableRows = computed<MenuTableRow[]>(() => {
  const result: MenuTableRow[] = [];

  const walk = (items: Api.SystemManage.Menu[], level: number) => {
    items.forEach(item => {
      const hasChildren = Boolean(item.children?.length);

      result.push({ ...item, level, hasChildren });

      if (hasChildren && expandedKeys.value.includes(item.id)) {
        walk(item.children!, level + 1);
      }
    });
  };

  walk(data.value, 0);

  return result;
});

const indentClasses = ['', 'pl-6', 'pl-12', 'pl-18'];

function getIndentClass(level: number) {
  return indentClasses[Math.min(level, indentClasses.length - 1)];
}

function isExpanded(row: Api.SystemManage.Menu) {
  return expandedKeys.value.includes(row.id);
}

function toggleExpand(row: Api.SystemManage.Menu) {
  const index = expandedKeys.value.indexOf(row.id);

  if (index >= 0) {
    expandedKeys.value.splice(index, 1);
  } else {
    expandedKeys.value.push(row.id);
  }
}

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
} = useTableOperate<Api.SystemManage.Menu, OperateType>(allRows, 'id', getData);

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
        <TableHeaderOperation
          v-model:columns="columnChecks"
          :add-label="$t('page.manage.menu.addMenu')"
          :disabled-delete="!checkedRowKeys.length"
          :loading="loading"
          @add="handleAdd"
          @delete="handleBatchDelete"
          @refresh="getData"
        />
      </VCardTitle>

      <VDataTable
        v-model="checkedRowKeys"
        :headers="columns"
        :items="tableRows"
        :loading="loading"
        :header-props="{ class: 'text-center!' }"
        item-value="id"
        show-select
        fixed-header
        height="100%"
        density="comfortable"
        :items-per-page="-1"
        hide-default-footer
        class="grow min-h-0"
      >
        <template #item.menuType="{ item }">
          <VChip :color="item.menuType === '1' ? 'default' : 'primary'" size="small" variant="tonal">
            {{ $t(menuTypeRecord[item.menuType]) }}
          </VChip>
        </template>

        <template #item.menuName="{ item }">
          <div class="flex-y-center gap-1" :class="getIndentClass(item.level)">
            <VBtn
              v-if="item.hasChildren"
              :icon="isExpanded(item) ? 'mdi-chevron-down' : 'mdi-chevron-right'"
              size="x-small"
              variant="text"
              :ripple="false"
              @click.stop="toggleExpand(item)"
            />
            <span v-else class="inline-block w-24px" />
            <span>{{ menuNameOf(item) }}</span>
          </div>
        </template>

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
          <div class="flex-y-center justify-end flex-nowrap gap-1">
            <VBtn
              v-if="item.menuType === '1'"
              variant="text"
              color="primary"
              size="small"
              class="text-nowrap"
              @click="openAddChildModal(item)"
            >
              {{ $t('page.manage.menu.addChildMenu') }}
            </VBtn>
            <VBtn variant="text" color="primary" size="small" class="text-nowrap" @click="handleEdit(item.id)">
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
          </div>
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
