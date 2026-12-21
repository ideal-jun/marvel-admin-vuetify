<script lang="ts">
import { VxeUI } from 'vxe-table';
import 'vxe-pc-ui/es/loading';

VxeUI.setConfig({ emptyCell: '—' });

// 按需加载 VxeLoading 时，补齐独立使用 VxeGrid 缺少的默认配置。
if (!VxeUI.getConfig().loading) {
  VxeUI.setConfig({ loading: { showIcon: true, showText: true } });
}
</script>

<script setup lang="ts" generic="T extends object">
import { computed, provide, shallowRef, watch, useTemplateRef } from 'vue';
import { tableDensityKey, useTableDensity } from '@/hooks/common/table-density';
import { equalValueSpan, tableDensities, type TableDensity, type ProColumnCheck } from '@/hooks/common/pro-table';
import { useElementSize } from '@vueuse/core';
import { useLocale } from 'vuetify';
import { VxeGrid } from 'vxe-table';
import type { VxeGridInstance, VxeGridPropTypes, VxeTableDefines, VxeTablePropTypes } from 'vxe-table';
import { $t } from '@/locales';
import 'vxe-table/es/style.css';
import 'vxe-pc-ui/es/loading/style.css';
import 'vxe-pc-ui/es/scrollbar/style.css';
import '@/styles/vxe-table.css';

defineOptions({ inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    onResetColumns?: () => void;
    data: T[];
    columns: VxeGridPropTypes.Columns<T>;
    rowKey?: string;
    size?: TableDensity;
    height?: number | string;
    maxHeight?: number | string;
    mergeCells?: VxeTablePropTypes.MergeCells<T>;
    spanMethod?: VxeTablePropTypes.SpanMethod<T>;
    mergeFields?: (keyof T & string)[];
    virtualXConfig?: VxeTablePropTypes.VirtualXConfig;
    virtualYConfig?: VxeTablePropTypes.VirtualYConfig;
    treeConfig?: VxeTablePropTypes.TreeConfig<T>;
    showSelect?: boolean;
    selectable?: (row: T) => boolean;
    loading?: boolean;
    searching?: boolean;
    filtered?: boolean;
    emptyText?: string;
    total?: number;
    pageSizes?: number[];
    toolbar?: {
      title?: string;
      search?: boolean;
      expandLabel?: string;
      collapseLabel?: string;
      addLabel?: string;
      batchDelete?: boolean;
      refresh?: boolean;
      actions?: { label: string; icon: string; run: () => void; danger?: boolean }[];
    };
  }>(),
  {
    rowKey: 'id',
    size: undefined,
    onResetColumns: undefined,
    selectable: undefined,
    emptyText: undefined,
    height: undefined,
    maxHeight: undefined,
    mergeCells: undefined,
    spanMethod: undefined,
    mergeFields: undefined,
    virtualXConfig: undefined,
    virtualYConfig: undefined,
    total: undefined,
    pageSizes: () => [10, 15, 20, 25, 30],
    treeConfig: undefined,
    toolbar: undefined
  }
);

type CellScope = Pick<VxeTableDefines.CellRenderBodyParams<T>, 'row' | 'rowIndex' | 'column' | 'columnIndex'>;
defineSlots<
  { toolbarActions?: () => unknown; toolbarInfo?: () => unknown } & {
    [name: string]: (scope: CellScope) => unknown;
  }
>();
const emit = defineEmits<{ add: []; batchDelete: []; refresh: [] }>();
const columnChecks = defineModel<ProColumnCheck[]>('columnChecks');
const { t } = useLocale();
const { density, selectDensity } = useTableDensity();
const tableSize = computed(() => props.size ?? density.value);
provide(tableDensityKey, tableSize);
const page = defineModel<number>('page', { default: 1 });
const pageSize = defineModel<number>('pageSize', { default: 10 });
const offset = computed(() => (page.value - 1) * pageSize.value);
const search = defineModel<string | null>('search');
const requiredColumns = computed(() => props.columns.flatMap(col => (col.treeNode && col.field ? [col.field] : [])));
type Key = number | string;
const selected = defineModel<Key[]>({ default: () => [] });
const grid = shallowRef<VxeGridInstance<T>>();
const { width } = useElementSize(useTemplateRef<HTMLElement>('container'));
const narrow = computed(() => width.value > 0 && width.value < 640);
const compactTools = computed(() => width.value > 0 && width.value < 760);
const phone = computed(() => width.value > 0 && width.value < 480);
const columns = computed<VxeGridPropTypes.Columns<T>>(() => {
  // 小尺寸容器中保留横向滚动空间，避免固定操作列遮挡树节点。
  const list = narrow.value
    ? props.columns.map(col => ({
        ...col,
        fixed: undefined,
        ...(phone.value && col.type === 'seq' && { visible: false })
      }))
    : props.columns;
  return props.showSelect
    ? [{ type: 'checkbox', width: narrow.value ? 40 : 44, align: 'center', fixed: 'left', resizable: false }, ...list]
    : list;
});
function cellClass({ row, column }: Pick<CellScope, 'row' | 'column'>) {
  if (
    column.type ||
    column.slots?.default ||
    column.formatter ||
    column.cellRender ||
    !column.field ||
    !(column.field in row)
  )
    return '';
  const value = row[column.field as keyof T];
  return value == null || value === '' ? 'is-empty-value' : '';
}
const grouped = computed(() => props.columns.some(col => col.children?.length));
const span = computed(() => {
  if (props.mergeCells?.length) return undefined;
  if (props.spanMethod) return props.spanMethod;
  if (!props.treeConfig && props.mergeFields?.length) return equalValueSpan<T>(props.mergeFields);
  return undefined;
});
const virtualX = computed(() => ({
  gt: 20,
  enabled: true,
  ...props.virtualXConfig,
  ...(span.value ? { enabled: false } : {})
}));
const virtualY = computed(() => {
  const supported =
    (props.height || props.maxHeight) && !span.value && (!props.treeConfig || props.treeConfig.transform);
  return { gt: 100, enabled: true, ...props.virtualYConfig, ...(!supported ? { enabled: false } : {}) };
});
const keyOf = (row: T) => row[props.rowKey as keyof T] as Key;
const tree = computed<VxeTablePropTypes.TreeConfig<T> | undefined>(
  () =>
    props.treeConfig && {
      indent: 24,
      showLine: true,
      showRootLine: false,
      lineType: 'solid',
      lineColor: 'var(--outline)',
      iconOpen: 'mdi mdi-chevron-down',
      iconClose: 'mdi mdi-chevron-right',
      ...props.treeConfig
    }
);

function syncSelection() {
  const api = grid.value;
  if (!api) return;
  const records = [...api.getCheckboxRecords(), ...api.getCheckboxReserveRecords()];
  // 转换树的全选范围包含折叠节点，批量操作只保留当前展开的行。
  if (props.treeConfig?.transform) {
    const visible = new Set(api.getTableData().visibleData.map(keyOf));
    const hidden = records.filter(row => !visible.has(keyOf(row)));
    if (hidden.length) api.setCheckboxRow(hidden, false);
    selected.value = [...new Set(records.map(keyOf).filter(key => visible.has(key)))];
    return;
  }
  selected.value = [...new Set(records.map(keyOf))];
}
watch(selected, keys => {
  const api = grid.value;
  if (!api || !props.showSelect) return;
  const current = new Set([...api.getCheckboxRecords(), ...api.getCheckboxReserveRecords()].map(keyOf));
  if (keys.length === current.size && keys.every(key => current.has(key))) return;
  api.clearCheckboxReserve();
  api.clearCheckboxRow();
  if (keys.length) api.setCheckboxRowByKey(keys, true);
});

let loadedPage = page.value;
let loadedSize = pageSize.value;
// 搜索时临时展开匹配路径。退出搜索后按主键恢复原来的展开状态。
let beforeSearch: Key[] | undefined;
watch(
  [grid, () => props.data, () => props.searching],
  async ([api, data, searching], _, onCleanup) => {
    if (!api) return;
    let stale = false;
    onCleanup(() => {
      stale = true;
    });
    if (searching && !beforeSearch) beforeSearch = api.getTreeExpandRecords().map(keyOf);
    await api.loadData(data);
    if (stale) return;
    // VXE 加载数据时会恢复旧位置，翻页后再回到首行，同页刷新保留位置。
    if (loadedPage !== page.value || loadedSize !== pageSize.value) {
      loadedPage = page.value;
      loadedSize = pageSize.value;
      await api.scrollTo({ top: 0 });
      if (stale) return;
    }
    if (props.showSelect && selected.value.length) api.setCheckboxRowByKey(selected.value, true);
    if (!tree.value) return;
    if (searching) {
      if (!tree.value.lazy) await api.setAllTreeExpand(true);
    } else if (beforeSearch) {
      const rows = beforeSearch.map(key => api.getRowById(key)).filter(Boolean);
      beforeSearch = undefined;
      await api.clearTreeExpand();
      if (!stale && rows.length) await api.setTreeExpand(rows, true);
    }
  },
  { flush: 'post' }
);

const expandAll = () => grid.value?.setAllTreeExpand(true);
function syncTreeSelection() {
  if (props.showSelect && props.treeConfig?.transform) syncSelection();
}
async function collapseAll() {
  await grid.value?.setAllTreeExpand(false);
  syncTreeSelection();
}
defineExpose({ grid, expandAll, collapseAll });
</script>

<template>
  <div ref="container" class="pro-table" :class="$attrs.class" :style="$attrs.style">
    <div v-if="toolbar" class="pro-table__toolbar" :class="{ 'pro-table__toolbar--phone': phone }">
      <span v-if="toolbar.title" class="text-section-title font-semibold">{{ toolbar.title }}</span>
      <VTextField
        v-if="toolbar.search"
        v-model="search"
        class="max-w-240px min-w-160px"
        :placeholder="$t('common.search')"
        :aria-label="$t('common.search')"
        prepend-inner-icon="mdi-magnify"
        clearable
        hide-details
        variant="solo-filled"
        flat
        density="compact"
      />
      <slot name="toolbarInfo" />
      <div class="pro-table__controls">
        <div class="pro-table__tools">
          <VBtn
            v-if="!compactTools && tree && toolbar.expandLabel"
            slim
            density="comfortable"
            variant="text"
            prepend-icon="mdi-unfold-more-horizontal"
            :disabled="searching"
            @click="expandAll"
          >
            {{ toolbar.expandLabel }}
          </VBtn>
          <VBtn
            v-if="!compactTools && tree && toolbar.collapseLabel"
            slim
            density="comfortable"
            variant="text"
            prepend-icon="mdi-unfold-less-horizontal"
            :disabled="searching"
            @click="collapseAll"
          >
            {{ toolbar.collapseLabel }}
          </VBtn>
          <VBtn
            v-if="toolbar.addLabel"
            :slim="phone && selected.length > 0"
            variant="flat"
            color="primary"
            density="comfortable"
            prepend-icon="mdi-plus"
            @click="emit('add')"
          >
            {{ toolbar.addLabel }}
          </VBtn>
          <VBtn
            v-if="toolbar.batchDelete && showSelect && (!compactTools || selected.length)"
            variant="tonal"
            slim
            density="comfortable"
            :class="{ 'pro-table__danger': selected.length }"
            :color="selected.length ? 'error' : undefined"
            :disabled="!selected.length"
            prepend-icon="mdi-delete-sweep-outline"
            @click="emit('batchDelete')"
          >
            {{ $t('common.batchDelete') }}
            <span v-if="selected.length">（{{ selected.length }}）</span>
          </VBtn>
          <VDefaultsProvider :defaults="{ VBtn: { variant: 'outlined', density: 'comfortable' } }">
            <slot name="toolbarActions" />
            <template v-if="!compactTools">
              <VBtn
                v-for="action in toolbar.actions"
                :key="action.label"
                :prepend-icon="action.icon"
                :variant="action.danger ? 'tonal' : 'outlined'"
                :color="action.danger ? 'error' : undefined"
                @click="action.run()"
              >
                {{ action.label }}
              </VBtn>
            </template>
          </VDefaultsProvider>
          <VMenu
            v-if="compactTools && (toolbar.actions?.length || (tree && (toolbar.expandLabel || toolbar.collapseLabel)))"
            location="bottom end"
          >
            <template #activator="{ props: trigger }">
              <ButtonIcon
                v-bind="trigger"
                size="32"
                icon="mdi-dots-horizontal"
                :tooltip-content="$t('common.moreListActions')"
              />
            </template>
            <VList density="compact">
              <VListItem
                v-if="tree && toolbar.expandLabel"
                prepend-icon="mdi-unfold-more-horizontal"
                :title="toolbar.expandLabel"
                :disabled="searching"
                @click="expandAll"
              />
              <VListItem
                v-if="tree && toolbar.collapseLabel"
                prepend-icon="mdi-unfold-less-horizontal"
                :title="toolbar.collapseLabel"
                :disabled="searching"
                @click="collapseAll"
              />
              <VListItem
                v-for="action in toolbar.actions"
                :key="action.label"
                :prepend-icon="action.icon"
                :class="{ 'text-error': action.danger }"
                :title="action.label"
                @click="action.run()"
              />
            </VList>
          </VMenu>
        </div>
        <div class="pro-table__settings flex items-center">
          <ButtonIcon
            v-if="toolbar.refresh"
            size="32"
            icon="mdi-refresh"
            :tooltip-content="$t('common.refresh')"
            :class="loading ? 'animate-spin' : ''"
            @click="emit('refresh')"
          />
          <VMenu v-if="!size" location="bottom end" :offset="6">
            <template #activator="{ props: menuProps }">
              <ButtonIcon
                v-bind="menuProps"
                size="32"
                icon="mdi-format-line-spacing"
                :tooltip-content="$t('common.tableDensity.title')"
              />
            </template>
            <VList density="compact" min-width="128" color="primary">
              <VListItem
                v-for="option in tableDensities"
                :key="option"
                :title="$t(`common.tableDensity.${option}`)"
                :active="tableSize === option"
                @click="selectDensity(option)"
              >
                <template #append>
                  <VIcon v-if="tableSize === option" icon="mdi-check" size="18" />
                </template>
              </VListItem>
            </VList>
          </VMenu>
          <TableColumnSetting
            v-if="columnChecks"
            v-model:columns="columnChecks"
            :required-columns="requiredColumns"
            :on-reset="onResetColumns"
          />
        </div>
      </div>
    </div>
    <div class="pro-table__body" :aria-busy="loading">
      <VxeGrid
        ref="grid"
        :size="tableSize"
        class="marvel-grid"
        :loading="loading"
        :loading-config="{ icon: 'pro-table-loading-ring', text: t('$vuetify.loading') }"
        round
        use-scrollbar
        :scrollbar-config="{ padding: false, autoHide: true, height: 14, width: 14 }"
        fit
        auto-resize
        :height="height"
        :max-height="maxHeight"
        :merge-cells="span ? undefined : mergeCells"
        :span-method="span"
        :virtual-x-config="virtualX"
        :virtual-y-config="virtualY"
        :seq-config="{ startIndex: offset }"
        :columns="columns"
        :header-align="grouped ? 'center' : undefined"
        :tree-config="tree"
        :row-config="{ keyField: rowKey, isHover: true }"
        :checkbox-config="{
          checkStrictly: true,
          showHeader: true,
          highlight: true,
          reserve: true,
          checkMethod: selectable ? ({ row }) => selectable?.(row) ?? true : undefined
        }"
        :cell-class-name="cellClass"
        :column-config="{ resizable: true }"
        :sort-config="{ multiple: true }"
        show-overflow="title"
        show-header-overflow="title"
        border="default"
        v-bind="{ ...$attrs, class: undefined, style: undefined }"
        @toggle-tree-expand="syncTreeSelection"
        @checkbox-change="syncSelection"
        @checkbox-all="syncSelection"
      >
        <template v-if="!$slots.empty" #empty>
          <AppEmptyState
            v-if="!loading"
            :icon="filtered ? 'mdi-magnify-close' : 'mdi-inbox-outline'"
            :text="filtered ? $t('common.noMatches') : (emptyText ?? $t('common.emptyList'))"
          />
        </template>
        <template
          v-for="name in Object.keys($slots).filter(n => n !== 'toolbarInfo' && n !== 'toolbarActions')"
          :key="name"
          #[name]="scope"
        >
          <slot :name="name" v-bind="scope" />
        </template>
      </VxeGrid>
    </div>
    <div
      v-if="total !== undefined && total > 0"
      class="pro-table__pagination"
      :class="{ 'pro-table__pagination--phone': phone }"
    >
      <span v-if="!narrow">{{ t('$vuetify.dataFooter.itemsPerPageText') }}</span>
      <VSelect
        v-model="pageSize"
        :items="pageSizes"
        :aria-label="t('$vuetify.dataFooter.itemsPerPageText')"
        density="compact"
        variant="outlined"
        hide-details
        class="pro-table__size"
      />
      <span>
        {{ t('$vuetify.dataFooter.pageText', offset + 1, Math.min(offset + pageSize, total), total) }}
      </span>
      <VPagination
        v-model="page"
        :length="Math.max(1, Math.ceil(total / pageSize))"
        :total-visible="narrow ? 1 : 5"
        :show-first-last-page="!narrow"
        density="compact"
        active-color="primary"
      />
    </div>
  </div>
</template>

<style scoped>
.pro-table {
  --action-tone: 76%;
  --table-accent: color-mix(in srgb, rgb(var(--v-theme-primary)) var(--action-tone), rgb(var(--v-theme-on-surface)));
  --table-danger: color-mix(in srgb, rgb(var(--v-theme-error)) var(--action-tone), rgb(var(--v-theme-on-surface)));
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
.v-theme--dark .pro-table {
  --action-tone: 52%;
}
.pro-table__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding-block: 10px;
}
.pro-table__controls,
.pro-table__tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
  gap: 8px;
}
.pro-table__tools:empty {
  display: none;
}
.pro-table__controls {
  margin-inline-start: auto;
}
/* 手机端将图标与标题放在同一行，有文字的业务操作另起一行。 */
.pro-table__toolbar--phone {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  justify-items: start;
}
.pro-table__toolbar--phone > .text-section-title {
  grid-area: 1 / 1;
}
.pro-table__toolbar--phone .pro-table__controls,
.pro-table__toolbar--phone .pro-table__settings {
  grid-area: 1 / 2;
}
.pro-table__toolbar--phone .pro-table__controls:has(.pro-table__tools > .v-btn:not(.v-btn--icon)) {
  display: contents;
}
.pro-table__toolbar--phone > :slotted(*),
.pro-table__toolbar--phone > .v-input,
.pro-table__toolbar--phone .pro-table__tools {
  grid-column: 1 / -1;
  max-width: 100%;
}
.pro-table__toolbar--phone .pro-table__tools {
  justify-content: flex-start;
}
.pro-table__toolbar :deep(.v-btn) {
  letter-spacing: 0;
}
.pro-table__pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 12px;
  font-size: var(--app-font-size-body);
}
.pro-table__pagination--phone {
  justify-content: center;
  gap: 4px;
}
.pro-table__pagination--phone .pro-table__size {
  flex-basis: 76px;
}
.pro-table__size {
  flex: 0 0 88px;
}
.pro-table__body {
  flex: 1 1 auto;
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
</style>
