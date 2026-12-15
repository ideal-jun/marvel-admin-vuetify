<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { $t, getLocale } from '@/locales';
import { enableStatusRecord, menuTypeRecord } from '@/constants/business';
import { yesOrNoRecord } from '@/constants/common';
import { fetchGetAllPages, fetchGetMenuList } from '@/service/api';
import { jsonClone } from '@sa/utils';
import { useTableOperate } from '@/hooks/common/table';
import { searchTree, toTreeArray } from 'xe-utils';
import { useProColumns } from '@/hooks/common/pro-table';
import ProTable from '@/components/advanced/pro-table.vue';
import MenuOperateModal from './modules/menu-operate-modal.vue';
import type { OperateType } from './modules/menu-operate-modal.vue';

defineOptions({ name: 'ManageMenu' });

const props = withDefaults(defineProps<{ showSearch?: boolean; showSort?: boolean }>(), {
  showSearch: false,
  showSort: false
});

const allPages = ref<string[]>([]);

type Menu = Api.SystemManage.Menu;
const data = ref<Menu[]>([]);
const loading = ref(false);
const search = ref<string | null>('');
const query = computed(() => (props.showSearch ? (search.value?.trim().toLocaleLowerCase() ?? '') : ''));
const allRows = computed(() => toTreeArray<Menu>(data.value, { updated: false }));
const visibleData = computed(() => {
  const term = query.value;
  if (!term) return data.value;
  return searchTree<Menu>(
    data.value,
    row =>
      [
        menuNameOf(row),
        row.routeName,
        row.routePath,
        row.id,
        row.parentId,
        row.order,
        $t(menuTypeRecord[row.menuType]),
        row.status && $t(enableStatusRecord[row.status])
      ].some(value =>
        String(value ?? '')
          .toLocaleLowerCase()
          .includes(term)
      ),
    { isEvery: true }
  );
});

const english = computed(() => getLocale() === 'en-US');
const { columnChecks, columns } = useProColumns<Menu>(() => [
  {
    field: 'menuName',
    title: $t('page.manage.menu.menuName'),
    treeNode: true,
    minWidth: 210,
    sortable: props.showSort,
    sortBy: ({ row }) => menuNameOf(row),
    slots: { default: 'menuName' }
  },
  { field: 'icon', title: $t('page.manage.menu.icon'), width: 64, align: 'center', slots: { default: 'icon' } },
  {
    field: 'menuType',
    title: $t('page.manage.menu.menuType'),
    width: english.value ? 128 : 92,
    align: 'center',
    sortable: props.showSort,
    slots: { default: 'menuType' }
  },
  { field: 'id', title: $t('page.manage.menu.id'), width: 90, sortable: props.showSort, visible: false },
  { field: 'routeName', title: $t('page.manage.menu.routeName'), minWidth: 150, sortable: props.showSort },
  { field: 'routePath', title: $t('page.manage.menu.routePath'), minWidth: 164, sortable: props.showSort },
  {
    field: 'status',
    title: $t('page.manage.menu.menuStatus'),
    width: english.value ? 134 : 94,
    align: 'center',
    sortable: props.showSort,
    slots: { default: 'status' }
  },
  {
    field: 'hideInMenu',
    title: $t('page.manage.menu.hideInMenu'),
    width: english.value ? 134 : 94,
    align: 'center',
    sortable: props.showSort,
    slots: { default: 'hideInMenu' }
  },
  { field: 'parentId', title: $t('page.manage.menu.parentId'), width: 120, sortable: props.showSort, visible: false },
  {
    field: 'order',
    title: $t('page.manage.menu.order'),
    width: english.value ? 86 : 70,
    align: 'center',
    sortable: props.showSort
  },
  {
    field: 'operate',
    title: $t('common.operate'),
    width: english.value ? 284 : 220,
    fixed: 'right',
    align: 'center',
    headerAlign: 'center',
    resizable: false,
    slots: { default: 'operate' }
  }
]);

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

async function getData() {
  if (loading.value) return;
  loading.value = true;
  try {
    const { data: result, error } = await fetchGetMenuList();
    if (!error) {
      data.value = result.records;
      const ids = new Set(allRows.value.map(item => item.id));
      checkedRowKeys.value = checkedRowKeys.value.filter(id => ids.has(Number(id)));
    }
  } finally {
    loading.value = false;
  }
}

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
  editingData.value = jsonClone(allRows.value.find(item => item.id === row.id) ?? row);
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
  getData();
});
</script>

<template>
  <div class="flex flex-col grow min-w-0 min-h-0 gap-4">
    <VCard class="flex flex-col grow min-w-0 min-h-0 shadow-sm px-4 pb-4">
      <ProTable
        v-model:column-checks="columnChecks"
        v-model:search="search"
        v-model="checkedRowKeys"
        :toolbar="{
          title: $t('page.manage.menu.title'),
          search: showSearch,
          expandLabel: $t('page.manage.menu.expandAll'),
          collapseLabel: $t('page.manage.menu.collapseAll'),
          addLabel: $t('page.manage.menu.addMenu'),
          batchDelete: true,
          refresh: true
        }"
        :columns="columns"
        :searching="Boolean(query)"
        :aria-label="$t('page.manage.menu.title')"
        :data="visibleData"
        :tree-config="{ childrenField: 'children' }"
        :virtual-y-config="{ enabled: false }"
        :loading="loading"
        show-select
        height="100%"
        class="grow min-h-0"
        @add="handleAdd"
        @batch-delete="handleBatchDelete"
        @refresh="getData"
      >
        <template #menuType="{ row: item }">
          <ProTableCell chip :tone="item.menuType === '1' ? undefined : 'accent'">
            {{ $t(menuTypeRecord[item.menuType]) }}
          </ProTableCell>
        </template>

        <template #menuName="{ row: item }">
          <ProTableCell :tone="item.menuType === '1' ? 'strong' : undefined">{{ menuNameOf(item) }}</ProTableCell>
        </template>

        <template #icon="{ row: item }">
          <SvgIcon
            v-if="item.icon"
            :icon="item.iconType === '1' ? item.icon : undefined"
            :local-icon="item.iconType === '2' ? item.icon : undefined"
            class="text-icon"
          />
        </template>

        <template #status="{ row: item }">
          <ProTableStatus :active="item.status ? item.status === '1' : null">
            {{ item.status ? $t(enableStatusRecord[item.status]) : '—' }}
          </ProTableStatus>
        </template>

        <template #hideInMenu="{ row: item }">
          <ProTableCell tone="muted" :icon="item.hideInMenu ? 'mdi-eye-off-outline' : undefined">
            {{ $t(yesOrNoRecord[item.hideInMenu ? 'Y' : 'N']) }}
          </ProTableCell>
        </template>

        <template #operate="{ row: item }">
          <ProTableActions
            :extra-label="item.menuType === '1' ? $t('page.manage.menu.addChildMenu') : undefined"
            @extra="openAddChildModal(item)"
            @edit="handleEdit(item.id)"
            @delete="handleDelete"
          />
        </template>
      </ProTable>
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
