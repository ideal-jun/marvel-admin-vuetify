<script setup lang="ts">
import { useManagementActions } from './use-management-actions';
import { watchDebounced } from '@vueuse/core';
import ManagementDetailDialog from './management-detail-dialog.vue';
import { useManagementColumns } from './management-columns';
import { useProPagination } from '@/hooks/common/pro-table';
import { computed, ref, watch, type Component } from 'vue';
import { menuIcon } from '@/router/utils/icon';
import { managementAccess } from './permissions';
import { $t } from '@/locales';
import { clearLogs } from '@/service/api/monitor/log';
import { fetchManagementList, fetchManagementDetail, refreshResourceCache } from '@/service/api/system/management';
import { useAuth } from '@/hooks/business/auth';
import { download } from './actions';
import { useDefinition } from './dictionaries';
import { treeSearchPaths } from './parent-tree';
import type { ListPage } from './list-page';
import { departmentCategory, formatCell, isBlankCell, protectedRow, type Resource, type Row } from './resources';
import { cleanFilters, dateLabels, listParams, type SearchValues } from './filters';
import Editor from './editor.vue';

const props = defineProps<{
  resource: Resource | ListPage;
  dictType?: string;
  editorComponent?: Component;
  childAction?: (row: Row) => { label: string; defaults: Row } | undefined;
}>();
const departmentId = defineModel<string | null>('departmentId');
const emit = defineEmits<{ reset: []; saved: []; loaded: [rows: Row[]] }>();
const custom = typeof props.resource === 'string' ? undefined : props.resource;
const key = typeof props.resource === 'string' ? props.resource : 'custom';
const spec = useDefinition(props.resource);
const { hasAuth } = useAuth();
const access = managementAccess(key, spec.permission, hasAuth);
const { can, view: canView } = access;
const { columns, columnChecks, resetColumns, filterLabel } = useManagementColumns(key, spec);
const editor = ref<{ open: (id?: string, defaults?: Row) => void; openScope?: (id: string) => void }>();
const query = ref<SearchValues>({});
const applied = ref<SearchValues>({});
const dateKey = dateLabels[key];
const dateLabel = computed(() => custom?.dateLabel ?? (dateKey && $t(dateKey)));
const activeCount = computed(
  () => Object.keys(applied.value).filter(name => name !== 'endTime' && !name.startsWith('end:')).length
);
const detail = ref<Row>();
const locked = (row: Row) => custom?.protectedRow?.(row) ?? protectedRow(key, row);
const editable = !spec.log && key !== 'oss';

const exportable = custom?.exportable || spec.log || ['role', 'post', 'dict', 'data', 'config'].includes(key);
const batch = custom?.batchDelete !== false && key !== 'dept' && can('remove');
const filters = computed(() => {
  const params = listParams(key, applied.value, custom?.dateField, custom?.ranges);
  if (departmentId.value) params.deptId = departmentId.value;
  if (props.dictType) params.dictType = props.dictType;
  return params;
});

const treeConfig = spec.tree
  ? {
      transform: true,
      rowField: spec.id,
      parentField: custom?.hierarchy?.parent ?? 'parentId',
      childrenField: 'children',
      reserve: true
    }
  : undefined;
const searching = ref(false);
const {
  data: rows,
  loading,
  page,
  pageSize,
  total,
  getData: load,
  getDataByPage
} = useProPagination<Row>(async ({ current, size }) => {
  const params = { ...filters.value };
  if (!treeConfig) {
    return fetchManagementList(spec.url, { ...params, pageNum: current, pageSize: size });
  }

  // 只有部门管理按回显的组织类型在本地筛选。
  const deptCategory = key === 'dept' ? params.deptCategory : undefined;
  if (key === 'dept') delete params.deptCategory;
  const { data } = await fetchManagementList(spec.url, params);
  if (!Array.isArray(data)) return { data };
  const matches = deptCategory ? data.filter(row => departmentCategory(row) === deptCategory) : data;
  if (!matches.length) return { data: [] };

  // 服务端筛选可能移除父级，仅在有命中时从同一权限范围的完整列表补齐路径。
  let nodes = data;
  if (Object.keys(params).length) {
    const all = await fetchManagementList(spec.url, {});
    if (!Array.isArray(all.data)) return { data: null };
    nodes = all.data;
  }
  const visible =
    nodes === matches ? nodes : treeSearchPaths(treeConfig.rowField, nodes, matches, treeConfig.parentField);
  if (key !== 'dept') return { data: visible };
  return { data: visible.map(row => ({ ...row, deptCategory: departmentCategory(row) })) };
});
watch(rows, data => emit('loaded', data));
// 和新列表同时切换展开状态，避免搜索时展开旧数据或重置时只恢复部分目录。
if (spec.tree) {
  watch(rows, () => {
    searching.value = Object.keys(applied.value).length > 0;
  });
}
const { id, selected, change, deleteRow, batchDelete } = useManagementActions(
  spec,
  rows,
  locked,
  afterMutation,
  key === 'menu'
);
const toolbarActions = computed(() => {
  const actions = [];
  if (exportable && can('export')) {
    actions.push({
      label: $t('page.manage.system.exportData'),
      icon: 'mdi-export',
      run: () => download(spec.url + '/export', spec.title + '.xlsx', filters.value)
    });
  }
  if (['dict', 'config'].includes(key) && can('remove')) {
    actions.push({
      label: $t('page.manage.system.refreshCache'),
      icon: 'mdi-cached',
      run: () =>
        change($t('page.manage.system.refreshQuestion', { name: spec.title }), () => refreshResourceCache(spec.url))
    });
  }
  if (spec.log && can('remove')) {
    actions.push({
      label: $t('page.manage.system.clearLog'),
      icon: 'mdi-delete-sweep-outline',
      danger: true,
      run: () => change($t('page.manage.system.clearQuestion', { name: spec.title }), () => clearLogs(spec.url))
    });
  }
  return actions;
});
const toolbar = computed(() => ({
  title:
    key === 'role'
      ? $t('page.manage.role.title')
      : key === 'menu'
        ? $t('page.manage.menu.title')
        : key === 'data'
          ? undefined
          : $t('page.manage.system.list', { name: spec.title }),
  addLabel: editable && access.add ? $t('page.manage.system.add', { name: spec.title }) : undefined,
  batchDelete: batch,
  actions: toolbarActions.value,
  refresh: true,
  expandLabel: spec.tree ? $t('page.manage.menu.expandAll') : undefined,
  collapseLabel: spec.tree ? $t('page.manage.menu.collapseAll') : undefined
}));

watch([() => props.dictType, departmentId], () => getDataByPage());
if (key === 'data') watchDebounced(() => query.value.dictLabel, search, { debounce: 300 });
function afterMutation() {
  emit('saved');
  load();
}
function addChild(row: Row) {
  editor.value?.open(undefined, {
    [custom?.hierarchy?.parent ?? 'parentId']: id(row),
    ...props.childAction?.(row)?.defaults
  });
}
function search() {
  applied.value = cleanFilters(query.value);
  getDataByPage();
}
function reset() {
  emit('reset');
  if (!departmentId.value) return search();
  // 清空部门后由同一个监听器回到第一页，避免重复请求。
  applied.value = {};
  departmentId.value = null;
}
async function show(row: Row) {
  if (!editable) {
    detail.value = row;
    return;
  }
  const r = await fetchManagementDetail(spec.url, id(row));
  if (!r.error) detail.value = key === 'dept' ? { ...r.data, deptCategory: departmentCategory(r.data) } : r.data;
}
</script>

<template>
  <ListPageLayout :plain="key === 'data'">
    <template v-if="key !== 'data'" #search>
      <ProSearchPanel
        v-model:model="query"
        :active-count="activeCount"
        :collapsed="key === 'menu'"
        @search="search"
        @reset="reset"
      >
        <VCol v-for="f in spec.filters" :key="f.key">
          <DeptSelect
            v-if="!custom && f.key === 'deptId'"
            v-model="query.deptId"
            source="post"
            show-path
            :label="filterLabel(f.key, f.label)"
            :placeholder="$t('page.manage.system.select', { label: filterLabel(f.key, f.label) })"
          />
          <DictSelect
            v-else-if="f.dict"
            :model-value="query[f.key] == null ? null : String(query[f.key])"
            :type="f.dict"
            :fallback="f.choices"
            :label="filterLabel(f.key, f.label)"
            :placeholder="$t('page.manage.system.select', { label: filterLabel(f.key, f.label) })"
            @update:model-value="query[f.key] = $event"
          />
          <VSelect
            v-else-if="f.choices"
            v-model="query[f.key]"
            :items="Object.entries(f.choices).map(([value, title]) => ({ value, title }))"
            :label="filterLabel(f.key, f.label)"
            :placeholder="$t('page.manage.system.select', { label: filterLabel(f.key, f.label) })"
          />
          <VTextField
            v-else
            v-model="query[f.key]"
            :label="filterLabel(f.key, f.label)"
            :placeholder="$t('page.manage.system.enter', { label: filterLabel(f.key, f.label) })"
          />
        </VCol>
        <template #range>
          <VCol v-if="dateLabel" class="search-range">
            <DateRange v-model:start="query.beginTime" v-model:end="query.endTime" :label="dateLabel" />
          </VCol>
          <VCol v-for="range in custom?.ranges" :key="range.key" class="search-range">
            <DateRange
              v-model:start="query[`start:${range.key}`]"
              v-model:end="query[`end:${range.key}`]"
              :label="range.label"
            />
          </VCol>
        </template>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model="selected"
      v-model:page="page"
      v-model:page-size="pageSize"
      :filtered="activeCount > 0 || !!departmentId"
      :toolbar="toolbar"
      :columns="columns"
      :data="rows"
      :loading="loading"
      :total="spec.tree ? undefined : total"
      :row-key="spec.id"
      :show-select="batch"
      :selectable="row => !locked(row)"
      :tree-config="treeConfig"
      :searching="searching"
      height="100%"
      :aria-label="spec.title"
      @reset-columns="resetColumns"
      @add="editor?.open(undefined, dictType ? { dictType } : departmentId ? { deptId: departmentId } : {})"
      @batch-delete="batchDelete"
      @refresh="load"
    >
      <template v-if="key === 'data'" #toolbarInfo>
        <VTextField
          v-model="query.dictLabel"
          class="min-w-0 w-full md:max-w-320px"
          :label="$t('page.manage.system.dictLabel')"
          prepend-inner-icon="mdi-magnify"
          clearable
          hide-details
        />
      </template>
      <template #toolbarActions>
        <slot name="toolbarActions" :reload="load" />
      </template>
      <template v-if="$slots.filePreview" #filePreview="{ row }">
        <slot :id="id(row)" name="filePreview" :row="row" :spec="spec" />
      </template>
      <template v-for="f in spec.display" :key="f.key" #[f.key]="{ row }">
        <ProTableCell v-if="isBlankCell(row[f.key]) && !$slots[`field-${f.key}`]" tone="muted">—</ProTableCell>
        <ProTableStatus
          v-else-if="f.key === 'status'"
          :tone="spec.log && String(row.status) === '1' ? 'error' : undefined"
          :active="['Y', '0'].includes(String(row.status))"
        >
          {{
            ['role', 'menu'].includes(key)
              ? $t(row.status === '0' ? 'page.manage.common.status.enable' : 'page.manage.common.status.disable')
              : formatCell(f, row)
          }}
        </ProTableStatus>
        <ProTableCell
          v-else-if="!custom && f.key === 'menuType'"
          chip
          :tone="row.menuType === 'C' ? 'accent' : row.menuType === 'F' ? 'muted' : undefined"
        >
          {{ formatCell(f, row) }}
        </ProTableCell>
        <ProTableCell v-else-if="!custom && f.key === 'menuName'" :tone="row.menuType === 'M' ? 'strong' : undefined">
          {{ row.menuName }}
        </ProTableCell>
        <template v-else-if="!custom && f.key === 'icon'">
          <VIcon
            v-if="row.icon && row.icon !== '#'"
            :icon="menuIcon(String(row.icon), String(row.component || row.path || ''))"
            size="18"
          />
          <ProTableCell v-else tone="muted">—</ProTableCell>
        </template>
        <ProTableCell
          v-else-if="!custom && f.key === 'visible'"
          tone="muted"
          :icon="row.visible === '1' ? 'mdi-eye-off-outline' : undefined"
        >
          {{ row.visible === '1' ? $t('page.manage.system.yes') : $t('page.manage.system.no') }}
        </ProTableCell>
        <DictTag
          v-else-if="f.dict && !Array.isArray(row[f.key])"
          :type="f.dict"
          :value="String(row[f.key] ?? '')"
          :fallback="formatCell(f, row)"
          plain
        />
        <slot v-else :name="`field-${f.key}`" :row="row" :detail="false">
          <span :title="formatCell(f, row)">{{ formatCell(f, row) }}</span>
        </slot>
      </template>
      <template #operate="{ row }">
        <ProTableActions
          delete-in-menu
          :extra-label="
            spec.tree && access.add
              ? childAction
                ? childAction(row)?.label
                : $t('page.manage.system.addChild')
              : undefined
          "
          :on-extra="() => addChild(row)"
          :on-edit="
            editable && access.edit && !((resource === 'role' || resource === 'notice') && locked(row))
              ? () => editor?.open(id(row))
              : undefined
          "
          :on-delete="!locked(row) && can('remove') ? () => deleteRow(row) : undefined"
        >
          <VBtn v-if="!editable && canView" variant="text" size="small" slim @click="show(row)">
            {{ $t('common.details') }}
          </VBtn>
          <slot :id="id(row)" name="actions" :row="row" :change="change" :access="access" />
          <template
            v-if="(editable && canView) || $slots.more || ($slots.editMore && !locked(row) && can('edit'))"
            #more
          >
            <VListItem v-if="editable && canView" :title="$t('common.details')" @click="show(row)" />
            <slot
              v-if="!locked(row) && can('edit')"
              :id="id(row)"
              name="editMore"
              :row="row"
              :spec="spec"
              :access="access"
              :editor="editor"
              :change="change"
            />
            <slot :id="id(row)" name="more" :row="row" :spec="spec" :change="change" />
          </template>
        </ProTableActions>
      </template>
    </ProTable>
    <template #overlay>
      <component :is="editorComponent" v-if="editorComponent" ref="editor" @saved="afterMutation" />
      <Editor
        v-else-if="editable"
        ref="editor"
        :definition="spec"
        :hierarchy="custom?.hierarchy"
        :resource="key"
        @saved="afterMutation"
      />
      <ManagementDetailDialog v-model="detail" :spec="spec">
        <template #default="{ row }"><slot :id="id(row)" name="preview" :row="row" :spec="spec" /></template>
        <template
          v-for="f in spec.fields.filter(field => $slots[`field-${field.key}`])"
          :key="f.key"
          #[`field-${f.key}`]="{ row }"
        >
          <slot :name="`field-${f.key}`" :row="row" :detail="true" />
        </template>
      </ManagementDetailDialog>
      <slot name="overlay" />
    </template>
  </ListPageLayout>
</template>
