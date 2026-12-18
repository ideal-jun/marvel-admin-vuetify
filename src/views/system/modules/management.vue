<script setup lang="ts">
import { useDictStore } from '@/store/modules/dict';
import { message } from '@/utils/ui';
import { useManagementColumns } from './management-columns';
import { useProPagination } from '@/hooks/common/pro-table';
import { computed, onBeforeUnmount, ref, watch, type Component } from 'vue';
import { menuIcon } from '@/router/utils/icon';
import { managementAccess } from './permissions';
import { $t } from '@/locales';
import { clearLogs, unlockLogin } from '@/service/api/monitor/log';
import { fetchFile } from '@/service/api/files';
import {
  fetchManagementList,
  fetchManagementDetail,
  removeRecords,
  updateRecordStatus,
  refreshResourceCache
} from '@/service/api/system/management';
import { useAuth } from '@/hooks/business/auth';
import { useNavigation } from '@/hooks/common/navigation';
import { confirmAction, download } from './actions';
import { useDefinition } from './dictionaries';
import type { ListPage } from './list-page';
import { formatCell, protectedRow, type Resource, type Row } from './resources';
import { cleanFilters, dateLabels, listParams, type SearchValues } from './filters';
import Editor from './editor.vue';

const props = defineProps<{ resource: Resource | ListPage; dictType?: string; editorComponent?: Component }>();
const departmentId = defineModel<string | null>('departmentId');
const emit = defineEmits<{ reset: [] }>();
const custom = typeof props.resource === 'string' ? undefined : props.resource;
const key = typeof props.resource === 'string' ? props.resource : 'custom';
const spec = useDefinition(props.resource);
const { hasAuth } = useAuth();
const { push, hasPage } = useNavigation();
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
const selected = ref<(string | number)[]>([]);

const detail = ref<Row>(),
  dictionary = ref<string>();

const dictStore = useDictStore();
const id = (row: Row) => String(row[spec.id]);
const locked = (row: Row) => custom?.protectedRow?.(row) ?? protectedRow(key, row);
const editable = !spec.log && key !== 'oss';

const exportable = custom?.exportable || spec.log || ['role', 'post', 'dict', 'data', 'config', 'client'].includes(key);
const batch = custom?.batchDelete !== false && key !== 'dept' && can('remove');
const toolbar = computed(() => ({
  title:
    key === 'role'
      ? $t('page.manage.role.title')
      : key === 'menu'
        ? $t('page.manage.menu.title')
        : props.dictType
          ? spec.title + ' · ' + props.dictType
          : $t('page.manage.system.list', { name: spec.title }),
  addLabel: editable && access.add ? $t('page.manage.system.add', { name: spec.title }) : undefined,
  batchDelete: batch,
  refresh: true,
  expandLabel: spec.tree ? $t('page.manage.menu.expandAll') : undefined,
  collapseLabel: spec.tree ? $t('page.manage.menu.collapseAll') : undefined
}));

function hasActions(row: Row) {
  return (
    canView ||
    (key === 'oss' && can('download')) ||
    (!locked(row) && ['role', 'client', 'ossConfig'].includes(key) && can('edit')) ||
    (key === 'logininfo' && can('unlock'))
  );
}
function addChild(row: Row) {
  editor.value?.open(undefined, {
    [custom?.hierarchy?.parent ?? 'parentId']: id(row),
    ...(key === 'menu' ? { menuType: row.menuType === 'C' ? 'F' : 'C' } : {})
  });
}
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
const searching = computed(() => spec.tree && Object.values(applied.value).some(Boolean));
const {
  data: rows,
  loading,
  page,
  pageSize,
  total,
  getData: load,
  getDataByPage
} = useProPagination<Row>(({ current, size }) => {
  return fetchManagementList(spec.url, {
    ...filters.value,
    ...(spec.tree ? {} : { pageNum: current, pageSize: size })
  });
});
watch(rows, () => {
  selected.value = [];
});
watch([() => props.dictType, departmentId], () => getDataByPage());
function afterMutation() {
  if (key === 'data' || key === 'dict') dictStore.refresh(props.dictType);
  load();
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
async function change(question: string, send: () => Promise<{ error: unknown }>) {
  if (!(await confirmAction(question))) return;
  const res = await send();
  if (!res.error) {
    message.success($t('common.done'));
    afterMutation();
  }
}
function deleteRow(row: Row) {
  const name = String(row[spec.columns[0]]);
  return change($t('page.manage.system.deleteOne', { name }), () => removeRecords(spec.url, [id(row)]));
}
function batchDelete() {
  if (!selected.value.length || rows.value.some(row => locked(row) && selected.value.includes(id(row)))) return;
  const ids = [...selected.value];
  if (
    key === 'menu' &&
    rows.value.some(row => selected.value.includes(String(row.parentId)) && !selected.value.includes(id(row)))
  ) {
    message.warning($t('page.manage.system.incomplete'));
    return;
  }
  change($t('page.manage.system.deleteBatch', { count: ids.length }), () =>
    removeRecords(spec.url, ids, key === 'menu')
  );
}
function changeStatus(row: Row) {
  const status = key === 'ossConfig' ? 'Y' : row.status === '0' ? '1' : '0';
  const prompt =
    status === 'Y'
      ? 'page.manage.system.confirmDefault'
      : status === '1'
        ? 'page.manage.system.confirmDisable'
        : 'page.manage.system.confirmEnable';
  change($t(prompt, { name: String(row[spec.columns[0]]) }), () =>
    updateRecordStatus(spec.url, {
      [spec.id]: id(row),
      status,
      clientId: row.clientId,
      configKey: row.configKey
    })
  );
}
const preview = ref('');
function clearPreview() {
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = '';
}
onBeforeUnmount(clearPreview);
watch(detail, clearPreview, { flush: 'sync' });
async function show(row: Row) {
  if (key === 'oss' && can('download') && /\.(png|jpe?g|webp|gif|avif)$/i.test(String(row.originalName))) {
    detail.value = row;
    const r = await fetchFile(spec.url + '/download/' + id(row));
    if (!r.error && detail.value === row) preview.value = URL.createObjectURL(r.data);
    return;
  }
  if (spec.log || key === 'oss') {
    detail.value = row;
    return;
  }
  const r = await fetchManagementDetail(spec.url, id(row));
  if (!r.error) detail.value = r.data;
}
</script>

<template>
  <ListPageLayout>
    <template #search>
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
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model="selected"
      v-model:page="page"
      v-model:page-size="pageSize"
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
      style="min-height: 260px"
      :aria-label="spec.title"
      @reset-columns="resetColumns"
      @add="editor?.open(undefined, dictType ? { dictType } : departmentId ? { deptId: departmentId } : {})"
      @batch-delete="batchDelete"
      @refresh="load"
    >
      <template #toolbarActions>
        <VBtn
          v-if="exportable && can('export')"
          prepend-icon="mdi-export"
          @click="download(spec.url + '/export', spec.title + '.xlsx', filters)"
        >
          {{ $t('page.manage.system.exportData') }}
        </VBtn>

        <VBtn
          v-if="['dict', 'config'].includes(key) && can('remove')"
          prepend-icon="mdi-cached"
          @click="
            change($t('page.manage.system.refreshQuestion', { name: spec.title }), () => refreshResourceCache(spec.url))
          "
        >
          {{ $t('page.manage.system.refreshCache') }}
        </VBtn>
        <VBtn
          v-if="spec.log && can('remove')"
          prepend-icon="mdi-delete-sweep-outline"
          color="error"
          variant="outlined"
          @click="change($t('page.manage.system.clearQuestion', { name: spec.title }), () => clearLogs(spec.url))"
        >
          {{ $t('page.manage.system.clearLog') }}
        </VBtn>
        <template v-if="resource === 'oss'">
          <FileUpload v-if="can('upload')" @uploaded="load" />
          <VBtn
            v-if="hasAuth('system:ossConfig:list') && hasPage('system/oss/config')"
            prepend-icon="mdi-cog-outline"
            @click="push('system/oss/config')"
          >
            {{ $t('page.manage.system.storage') }}
          </VBtn>
        </template>
      </template>
      <template v-for="f in spec.display" :key="f.key" #[f.key]="{ row }">
        <ProTableStatus v-if="f.key === 'status'" :active="['Y', '0'].includes(String(row.status))">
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
          <VIcon v-if="row.icon && row.icon !== '#'" :icon="menuIcon(String(row.icon))" size="18" />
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
        <span v-else :title="formatCell(f, row)">{{ formatCell(f, row) }}</span>
      </template>
      <template #operate="{ row }">
        <ProTableActions
          :extra-label="
            spec.tree && access.add && row.menuType !== 'F'
              ? resource === 'menu'
                ? row.menuType === 'C'
                  ? $t('page.manage.system.addButton')
                  : $t('page.manage.menu.addChildMenu')
                : $t('page.manage.system.addChild')
              : undefined
          "
          :on-extra="() => addChild(row)"
          :on-edit="
            editable && access.edit && !(resource === 'role' && locked(row)) ? () => editor?.open(id(row)) : undefined
          "
          :on-delete="!locked(row) && can('remove') ? () => deleteRow(row) : undefined"
        >
          <VBtn v-if="resource === 'dict'" size="small" variant="text" slim @click="dictionary = String(row.dictType)">
            {{ $t('page.manage.system.data') }}
          </VBtn>
          <template v-if="hasActions(row)" #more>
            <VListItem v-if="canView" :title="$t('common.details')" @click="show(row)" />
            <template v-if="!locked(row) && can('edit')">
              <template v-if="resource === 'role'">
                <VListItem
                  v-if="access.scope"
                  :title="$t('page.manage.system.assignScope')"
                  @click="editor?.openScope?.(id(row))"
                />
                <VListItem
                  v-if="access.assignUsers && hasPage('system/role/authUser')"
                  :title="$t('page.manage.system.assignUsers')"
                  @click="push('system/role/authUser', { roleId: id(row) })"
                />
              </template>
              <VListItem
                v-if="['role', 'client', 'ossConfig'].includes(key)"
                :title="
                  resource === 'ossConfig'
                    ? $t('page.manage.system.makeDefault')
                    : row.status === '0'
                      ? $t('page.manage.system.disable')
                      : $t('page.manage.system.enable')
                "
                @click="changeStatus(row)"
              />
            </template>
            <VListItem
              v-if="resource === 'oss' && can('download')"
              :title="$t('page.manage.system.download')"
              @click="download(spec.url + '/download/' + id(row), String(row.originalName))"
            />
            <VListItem
              v-if="resource === 'logininfo' && can('unlock')"
              :title="$t('page.manage.system.unlock')"
              @click="
                change($t('page.manage.system.unlockQuestion', { name: String(row.userName) }), () =>
                  unlockLogin(String(row.userName))
                )
              "
            />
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
      <VDialog :model-value="!!detail" max-width="720" scrollable @update:model-value="detail = undefined">
        <VCard v-if="detail" :title="$t('page.manage.system.detail', { name: spec.title })">
          <VCardText>
            <img
              v-if="preview"
              :src="preview"
              :alt="$t('page.manage.system.preview')"
              style="max-width: 100%; max-height: 320px; object-fit: contain"
            />
            <AppDescriptions rows>
              <AppDescriptionsItem
                v-for="f in [...spec.fields, ...spec.display.filter(d => !spec.fields.some(x => x.key === d.key))]"
                :key="f.key"
                :label="f.label"
              >
                <span>{{ f.kind === 'secret' ? '••••••' : formatCell(f, detail) }}</span>
              </AppDescriptionsItem>
            </AppDescriptions>
          </VCardText>
          <VCardActions>
            <VSpacer />
            <VBtn @click="detail = undefined">{{ $t('common.close') }}</VBtn>
          </VCardActions>
        </VCard>
      </VDialog>
      <VDialog :model-value="!!dictionary" max-width="1180" @update:model-value="dictionary = undefined">
        <VCard v-if="dictionary" class="pa-3">
          <div class="text-end">
            <VBtn variant="text" @click="dictionary = undefined">{{ $t('common.close') }}</VBtn>
          </div>
          <Management resource="data" :dict-type="dictionary" />
        </VCard>
      </VDialog>
    </template>
  </ListPageLayout>
</template>
