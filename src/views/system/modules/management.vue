<script setup lang="ts">
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { menuIcon } from '@/router/utils/icon';
import type { ProColumn } from '@/hooks/common/pro-table';
import { $t } from '@/locales';
import { request } from '@/service/request';
import { useAuth } from '@/hooks/business/auth';
import { useNavigation } from '@/hooks/common/navigation';
import { confirmAction, download, upload } from './actions';
import { useDefinition } from './dictionaries';
import { formatCell, type Resource, type Row } from './resources';
import { cleanFilters, filterLayout, listParams, type SearchValues } from './filters';
import DateRange from './date-range.vue';
import Editor from './editor.vue';

const props = defineProps<{ resource: Resource; dictType?: string }>();
const key = props.resource;
const spec = useDefinition(key);
const { hasAuth } = useAuth();
const { push } = useNavigation();
const can = (op: string) => hasAuth(spec.permission + op);
const editor = ref<InstanceType<typeof Editor>>();
const query = ref<SearchValues>({});
const applied = ref<SearchValues>({});
const layout = filterLayout(key);
const activeCount = computed(() => Object.keys(applied.value).filter(name => name !== 'endTime').length);
const extraCount = computed(() => layout.moreKeys.filter(name => applied.value[name] != null).length);
const selected = ref<(string | number)[]>([]);

const detail = ref<Row>(),
  dictionary = ref<string>();
const uploader = ref<HTMLInputElement>();
const departments = ref<Row[]>([]);
const id = (row: Row) => String(row[spec.id]);
const locked = (row: Row) =>
  (key === 'role' && (row.roleKey === 'superadmin' || id(row) === '1761300000000000001')) ||
  (key === 'ossConfig' && row.status === 'Y');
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

const canView = can('query') || key === 'oss' || key === 'ossConfig';
function hasActions(row: Row) {
  return (
    canView ||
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
  const params = listParams(key, applied.value);
  if (props.dictType) params.dictType = props.dictType;
  return params;
});

const { columns, columnChecks } = useProColumns<Row>(() => {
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
});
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
  const { data, error } = await request<Row[] | { rows: Row[]; total: number }>({
    url: spec.url + '/list',
    params: { ...filters.value, ...(spec.tree ? {} : { pageNum: current, pageSize: size }) }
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
if (key === 'post')
  request<Row[]>({ url: '/system/dept/list' }).then(r => {
    if (!r.error) departments.value = r.data;
  });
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
async function change(path: string, question: string, method = 'delete', data?: Row) {
  if (!(await confirmAction(question))) return;
  const res = await request({ url: spec.url + '/' + path, method, data });
  if (!res.error) {
    window.$message?.success('操作成功');
    load();
  }
}
function batchDelete() {
  if (!selected.value.length) return;
  const prefix = key === 'menu' ? 'cascade/' : '';
  change(prefix + selected.value.join(','), '确认删除选中的 ' + selected.value.length + ' 条记录？');
}
function changeStatus(row: Row) {
  const status = key === 'ossConfig' ? 'Y' : row.status === '0' ? '1' : '0';
  const action = status === 'Y' ? '设为默认' : status === '1' ? '停用' : '启用';
  change('changeStatus', '确认将 ' + row[spec.columns[0]] + ' ' + action + '？', 'put', {
    [spec.id]: id(row),
    status,
    clientId: row.clientId,
    configKey: row.configKey
  });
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
    const r = await request<Blob, 'blob'>({ url: spec.url + '/download/' + id(row), responseType: 'blob' });
    if (!r.error && detail.value === row) preview.value = URL.createObjectURL(r.data);
    return;
  }
  if (spec.log || key === 'oss') {
    detail.value = row;
    return;
  }
  const r = await request<Row>({ url: spec.url + '/' + id(row) });
  if (!r.error) detail.value = r.data;
}
async function sendFile() {
  const input = uploader.value;
  if (!input?.files?.length) return;
  const file = input.files[0];
  input.value = '';
  if (await upload(file)) load();
}
</script>

<template>
  <ListPageLayout>
    <template #search>
      <ProSearchPanel
        v-model:model="query"
        :active-count="activeCount"
        :extra-count="extraCount"
        :more="layout.moreKeys.length > 0"
        :collapsed="key === 'menu'"
        @search="search"
        @reset="search"
      >
        <template #default="{ expanded }">
          <template v-for="f in spec.filters" :key="f.key">
            <VCol
              v-if="expanded || !layout.extra.includes(f.key)"
              cols="12"
              sm="6"
              :md="spec.log && f.key === 'status' ? 2 : 3"
              :class="{ 'order-last': layout.extra.includes(f.key) }"
            >
              <VAutocomplete
                v-if="f.key === 'deptId'"
                v-model="query[f.key]"
                :items="departments"
                item-title="deptName"
                item-value="deptId"
                :label="filterLabel(f.key, f.label)"
                :placeholder="'请选择' + filterLabel(f.key, f.label)"
                clearable
              />
              <VSelect
                v-else-if="f.choices"
                v-model="query[f.key]"
                :items="Object.entries(f.choices).map(([value, title]) => ({ value, title }))"
                :label="filterLabel(f.key, f.label)"
                :placeholder="'请选择' + filterLabel(f.key, f.label)"
                clearable
              />
              <VTextField
                v-else
                v-model="query[f.key]"
                :label="filterLabel(f.key, f.label)"
                :placeholder="'请输入' + filterLabel(f.key, f.label)"
                clearable
              />
            </VCol>
          </template>
          <VCol v-if="layout.dateLabel && (!layout.dateInMore || expanded)" cols="12" :sm="spec.log ? 6 : 12" md="4">
            <DateRange v-model:start="query.beginTime" v-model:end="query.endTime" :label="layout.dateLabel" />
          </VCol>
        </template>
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
          v-if="['dict', 'config'].includes(resource) && can('remove')"
          prepend-icon="mdi-cached"
          @click="change('refreshCache', '确认刷新' + spec.title + '缓存？')"
        >
          刷新缓存
        </VBtn>
        <VBtn
          v-if="spec.log && can('remove')"
          prepend-icon="mdi-delete-sweep-outline"
          color="error"
          variant="outlined"
          @click="change('clean', '将永久清空全部' + spec.title + '，包括未筛选的记录。确认继续？')"
        >
          清空日志
        </VBtn>
        <template v-if="resource === 'oss'">
          <input ref="uploader" type="file" hidden @change="sendFile" />
          <VBtn v-if="can('upload')" prepend-icon="mdi-upload" color="primary" @click="uploader?.click()">
            上传文件
          </VBtn>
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
            ['role', 'menu'].includes(resource)
              ? $t(row.status === '0' ? 'page.manage.common.status.enable' : 'page.manage.common.status.disable')
              : formatCell(f, row)
          }}
        </ProTableStatus>
        <ProTableCell
          v-else-if="f.key === 'menuType'"
          chip
          :tone="row.menuType === 'C' ? 'accent' : row.menuType === 'F' ? 'muted' : undefined"
        >
          {{ formatCell(f, row) }}
        </ProTableCell>
        <ProTableCell v-else-if="f.key === 'menuName'" :tone="row.menuType === 'M' ? 'strong' : undefined">
          {{ row.menuName }}
        </ProTableCell>
        <template v-else-if="f.key === 'icon'">
          <VIcon v-if="row.icon && row.icon !== '#'" :icon="menuIcon(String(row.icon))" size="18" />
        </template>
        <ProTableCell
          v-else-if="f.key === 'visible'"
          tone="muted"
          :icon="row.visible === '1' ? 'mdi-eye-off-outline' : undefined"
        >
          {{ row.visible === '1' ? '是' : '否' }}
        </ProTableCell>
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
            !locked(row) && can('remove') ? () => change(id(row), '确认删除 ' + row[spec.columns[0]] + '？') : undefined
          "
        >
          <VBtn v-if="resource === 'dict'" size="small" variant="text" slim @click="dictionary = String(row.dictType)">
            字典数据
          </VBtn>
          <template #more>
            <VMenu v-if="hasActions(row)">
              <template #activator="{ props: trigger }">
                <VBtn v-bind="trigger" variant="text" size="small" icon="mdi-dots-horizontal" aria-label="更多操作" />
              </template>
              <VList density="compact">
                <VListItem v-if="canView" title="详情" @click="show(row)" />
                <template v-if="!locked(row) && can('edit')">
                  <template v-if="resource === 'role'">
                    <VListItem title="分配权限" @click="editor?.open(id(row), {}, 'scope')" />
                    <VListItem title="分配用户" @click="push('system/role/authUser', { roleId: id(row) })" />
                  </template>
                  <VListItem
                    v-if="['role', 'client', 'ossConfig'].includes(resource)"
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
                  @click="
                    change(
                      'unlock/' + encodeURIComponent(String(row.userName)),
                      '确认解锁 ' + row.userName + '？',
                      'get'
                    )
                  "
                />
              </VList>
            </VMenu>
          </template>
        </ProTableActions>
      </template>
    </ProTable>
    <template #overlay>
      <Editor ref="editor" :definition="spec" :resource="resource" @saved="load" />
      <VDialog :model-value="!!detail" max-width="720" scrollable @update:model-value="detail = undefined">
        <VCard v-if="detail" :title="spec.title + '详情'">
          <VCardText>
            <img
              v-if="preview"
              :src="preview"
              alt="图片预览"
              style="max-width: 100%; max-height: 320px; object-fit: contain"
            />
            <div
              v-for="f in [...spec.fields, ...spec.display.filter(d => !spec.fields.some(x => x.key === d.key))]"
              :key="f.key"
              class="detail"
            >
              <strong>{{ f.label }}</strong>
              <span>{{ f.kind === 'secret' ? '••••••' : formatCell(f, detail) }}</span>
            </div>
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

<style scoped>
.detail {
  display: grid;
  grid-template-columns: 118px 1fr;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  padding: 9px 0;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.12);
}
</style>
