<script setup lang="ts">
import { useDictStore } from '@/store/modules/dict';
import { message } from '@/utils/ui';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { computed, onBeforeUnmount, ref, watch, type Component } from 'vue';
import { menuIcon } from '@/router/utils/icon';
import type { ProColumn } from '@/hooks/common/pro-table';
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
const custom = typeof props.resource === 'string' ? undefined : props.resource;
const key = typeof props.resource === 'string' ? props.resource : 'custom';
const spec = useDefinition(props.resource);
const { hasAuth } = useAuth();
const { push } = useNavigation();
const can = (op: string) => hasAuth(spec.permission + op);
const editor = ref<{ open: (id?: string, defaults?: Row) => void; openScope?: (id: string) => void }>();
const query = ref<SearchValues>({});
const applied = ref<SearchValues>({});
const dateLabel = custom?.dateLabel ?? dateLabels[key];
const activeCount = computed(() => Object.keys(applied.value).filter(name => name !== 'endTime').length);
const selected = ref<(string | number)[]>([]);

const detail = ref<Row>(),
  dictionary = ref<string>();

const dictStore = useDictStore();
const id = (row: Row) => String(row[spec.id]);
const locked = (row: Row) => custom?.protectedRow?.(row) ?? protectedRow(key, row);
const editable = !spec.log && key !== 'oss';

const exportable = spec.log || ['role', 'post', 'dict', 'data', 'config', 'client'].includes(key);
const batch = key !== 'dept' && can('remove');
const toolbar = computed(() => ({
  title:
    key === 'role'
      ? $t('page.manage.role.title')
      : key === 'menu'
        ? $t('page.manage.menu.title')
        : props.dictType
          ? spec.title + ' · ' + props.dictType
          : spec.title + '列表',
  addLabel: editable && can('add') ? '新增' + spec.title : undefined,
  batchDelete: batch,
  refresh: true,
  expandLabel: spec.tree ? $t('page.manage.menu.expandAll') : undefined,
  collapseLabel: spec.tree ? $t('page.manage.menu.collapseAll') : undefined
}));

const canView = can('query') || key === 'ossConfig';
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
    parentId: id(row),
    ...(key === 'menu' ? { menuType: row.menuType === 'C' ? 'F' : 'C' } : {})
  });
}
function label(field: string, fallback: string) {
  if (key === 'role') {
    if (field === 'roleKey') return $t('page.manage.role.roleCode');
    if (field === 'remark') return $t('page.manage.role.roleDesc');
    if (field === 'status') return $t('page.manage.role.roleStatus');
    if (field === 'roleName') return $t('page.manage.role.roleName');
  }
  if (key === 'menu') {
    if (field === 'path') return $t('page.manage.menu.routePath');
    if (field === 'visible') return $t('page.manage.menu.hideInMenu');
    if (field === 'status') return $t('page.manage.menu.menuStatus');
  }
  return fallback;
}
const filters = computed(() => {
  const params = listParams(key, applied.value, custom?.dateField);
  if (props.dictType) params.dictType = props.dictType;
  return params;
});

const { columns, columnChecks, resetColumns } = useProColumns<Row>(
  () => {
    const defs: ProColumn<Row>[] = spec.tree
      ? []
      : [{ field: 'index', type: 'seq', title: $t('common.index'), width: 72, align: 'center' }];
    for (const [i, f] of spec.display.entries()) {
      const col: ProColumn<Row> = {
        field: f.key,
        title: label(f.key, f.label),
        treeNode: spec.tree && i === 0,
        slots: { default: f.key }
      };
      const widths: Record<string, number> = {
        status: key === 'menu' ? 94 : 126,
        menuType: 92,
        icon: 64,
        orderNum: 70,
        visible: 94
      };
      if (widths[f.key]) {
        col.width = widths[f.key];
        col.align = 'center';
      } else
        col.minWidth =
          (spec.tree && i === 0) || f.key === 'remark'
            ? 210
            : f.key.endsWith('Time')
              ? 178
              : f.key === 'path'
                ? 164
                : 150;
      if ((key === 'role' && ['roleSort', 'createTime'].includes(f.key)) || (key === 'menu' && f.key === 'perms'))
        col.visible = false;
      defs.push(col);
    }
    defs.push({
      field: 'operate',
      title: $t('common.operate'),
      fixed: 'right',
      align: 'center',
      headerAlign: 'center',
      resizable: false,
      width: spec.tree || key === 'dict' ? 220 : 170,
      slots: { default: 'operate' }
    });
    return defs;
  },
  useColumnStorage(custom?.url ?? `system.${key}`)
);
const treeConfig = spec.tree
  ? { transform: true, rowField: spec.id, parentField: 'parentId', childrenField: 'children', reserve: true }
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
} = useProPagination<Row>(async ({ current, size }) => {
  const { data, error } = await fetchManagementList(spec.url, {
    ...filters.value,
    ...(spec.tree ? {} : { pageNum: current, pageSize: size })
  });
  if (error) return { data: null };
  const records = Array.isArray(data) ? data : data.rows;
  return { data: { records, total: Array.isArray(data) ? records.length : Number(data.total), current, size } };
});
watch(rows, () => {
  selected.value = [];
});
watch(
  () => props.dictType,
  () => getDataByPage()
);
function afterMutation() {
  if (key === 'data' || key === 'dict') dictStore.refresh(props.dictType);
  load();
}
function search() {
  applied.value = cleanFilters(query.value);
  getDataByPage();
}
function filterLabel(field: string, fallback: string) {
  if (key === 'menu' && field === 'visible') return '显示状态';
  if (key === 'notice' && field === 'createByName') return '创建人账号';
  if (key === 'oss' && field === 'fileName') return '存储文件名';
  if (key === 'oss' && field === 'originalName') return '原始文件名';
  if (key === 'logininfo' && field === 'status') return '登录结果';
  if (key === 'operlog' && field === 'status') return '操作结果';
  return label(field, fallback);
}
async function change(question: string, send: () => Promise<{ error: unknown }>) {
  if (!(await confirmAction(question))) return;
  const res = await send();
  if (!res.error) {
    message.success('操作成功');
    afterMutation();
  }
}
function batchDelete() {
  if (!selected.value.length || rows.value.some(row => locked(row) && selected.value.includes(id(row)))) return;
  const ids = [...selected.value];
  if (
    key === 'menu' &&
    rows.value.some(row => selected.value.includes(String(row.parentId)) && !selected.value.includes(id(row)))
  ) {
    message.warning('存在未选中的下级菜单或按钮，请先检查选择范围');
    return;
  }
  change('确认删除选中的 ' + ids.length + ' 条记录？', () => removeRecords(spec.url, ids, key === 'menu'));
}
function changeStatus(row: Row) {
  const status = key === 'ossConfig' ? 'Y' : row.status === '0' ? '1' : '0';
  const action = status === 'Y' ? '设为默认' : status === '1' ? '停用' : '启用';
  change('确认将 ' + row[spec.columns[0]] + ' ' + action + '？', () =>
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
        @reset="search"
      >
        <VCol v-for="f in spec.filters" :key="f.key">
          <DeptSelect
            v-if="!custom && f.key === 'deptId'"
            v-model="query.deptId"
            source="post"
            show-path
            :label="filterLabel(f.key, f.label)"
            :placeholder="'请选择' + filterLabel(f.key, f.label)"
          />
          <DictSelect
            v-else-if="f.dict"
            :model-value="query[f.key] == null ? null : String(query[f.key])"
            :type="f.dict"
            :fallback="f.choices"
            :label="filterLabel(f.key, f.label)"
            :placeholder="'请选择' + filterLabel(f.key, f.label)"
            @update:model-value="query[f.key] = $event"
          />
          <VSelect
            v-else-if="f.choices"
            v-model="query[f.key]"
            :items="Object.entries(f.choices).map(([value, title]) => ({ value, title }))"
            :label="filterLabel(f.key, f.label)"
            :placeholder="'请选择' + filterLabel(f.key, f.label)"
          />
          <VTextField
            v-else
            v-model="query[f.key]"
            :label="filterLabel(f.key, f.label)"
            :placeholder="'请输入' + filterLabel(f.key, f.label)"
          />
        </VCol>
        <VCol v-if="dateLabel" class="search-range">
          <DateRange v-model:start="query.beginTime" v-model:end="query.endTime" :label="dateLabel" />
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
      @add="editor?.open(undefined, dictType ? { dictType } : {})"
      @batch-delete="batchDelete"
      @refresh="load"
    >
      <template #toolbarActions>
        <VBtn
          v-if="exportable && can('export')"
          prepend-icon="mdi-export"
          @click="download(spec.url + '/export', spec.title + '.xlsx', filters)"
        >
          导出
        </VBtn>

        <VBtn
          v-if="['dict', 'config'].includes(key) && can('remove')"
          prepend-icon="mdi-cached"
          @click="change('确认刷新' + spec.title + '缓存？', () => refreshResourceCache(spec.url))"
        >
          刷新缓存
        </VBtn>
        <VBtn
          v-if="spec.log && can('remove')"
          prepend-icon="mdi-delete-sweep-outline"
          color="error"
          variant="outlined"
          @click="change('将永久清空全部' + spec.title + '，包括未筛选的记录。确认继续？', () => clearLogs(spec.url))"
        >
          清空日志
        </VBtn>
        <template v-if="resource === 'oss'">
          <FileUpload v-if="can('upload')" @uploaded="load" />
          <VBtn
            v-if="hasAuth('system:ossConfig:list')"
            prepend-icon="mdi-cog-outline"
            @click="push('system/oss/config')"
          >
            存储配置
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
          {{ row.visible === '1' ? '是' : '否' }}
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
            spec.tree && can('add') && row.menuType !== 'F'
              ? resource === 'menu'
                ? row.menuType === 'C'
                  ? '新增按钮'
                  : $t('page.manage.menu.addChildMenu')
                : '新增下级'
              : undefined
          "
          :on-extra="() => addChild(row)"
          :on-edit="
            editable && can('edit') && !(resource === 'role' && locked(row)) ? () => editor?.open(id(row)) : undefined
          "
          :on-delete="
            !locked(row) && can('remove')
              ? () => change('确认删除 ' + row[spec.columns[0]] + '？', () => removeRecords(spec.url, [id(row)]))
              : undefined
          "
        >
          <VBtn v-if="resource === 'dict'" size="small" variant="text" slim @click="dictionary = String(row.dictType)">
            字典数据
          </VBtn>
          <template v-if="hasActions(row)" #more>
            <VListItem v-if="canView" title="详情" @click="show(row)" />
            <template v-if="!locked(row) && can('edit')">
              <template v-if="resource === 'role'">
                <VListItem title="分配权限" @click="editor?.openScope?.(id(row))" />
                <VListItem title="分配用户" @click="push('system/role/authUser', { roleId: id(row) })" />
              </template>
              <VListItem
                v-if="['role', 'client', 'ossConfig'].includes(key)"
                :title="resource === 'ossConfig' ? '设为默认' : row.status === '0' ? '停用' : '启用'"
                @click="changeStatus(row)"
              />
            </template>
            <VListItem
              v-if="resource === 'oss' && can('download')"
              title="下载"
              @click="download(spec.url + '/download/' + id(row), String(row.originalName))"
            />
            <VListItem
              v-if="resource === 'logininfo' && can('unlock')"
              title="解锁账户"
              @click="change('确认解锁 ' + row.userName + '？', () => unlockLogin(String(row.userName)))"
            />
          </template>
        </ProTableActions>
      </template>
    </ProTable>
    <template #overlay>
      <component :is="editorComponent" v-if="editorComponent" ref="editor" @saved="afterMutation" />
      <Editor v-else-if="editable" ref="editor" :definition="spec" :resource="key" @saved="afterMutation" />
      <VDialog :model-value="!!detail" max-width="720" scrollable @update:model-value="detail = undefined">
        <VCard v-if="detail" :title="spec.title + '详情'">
          <VCardText>
            <img
              v-if="preview"
              :src="preview"
              alt="图片预览"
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
            <VBtn @click="detail = undefined">关闭</VBtn>
          </VCardActions>
        </VCard>
      </VDialog>
      <VDialog :model-value="!!dictionary" max-width="1180" @update:model-value="dictionary = undefined">
        <VCard v-if="dictionary" class="pa-3">
          <div class="text-end"><VBtn variant="text" @click="dictionary = undefined">关闭</VBtn></div>
          <Management resource="data" :dict-type="dictionary" />
        </VCard>
      </VDialog>
    </template>
  </ListPageLayout>
</template>
