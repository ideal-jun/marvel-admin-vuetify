<script setup lang="ts">
import { ref, watch, onActivated } from 'vue';
import { useAuth } from '@/hooks/business/auth';
import { useNavigation } from '@/hooks/common/navigation';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import {
  fetchDataNames,
  fetchGenTables,
  genDownloadUrl,
  removeGenTables,
  syncGenTable,
  type GenTable
} from '@/service/api/gen';
import { confirmAction, download } from '@/views/system/modules/actions';
import { cleanFilters, listParams, type SearchValues } from '@/views/system/modules/filters';
import { message } from '@/utils/ui';
import ImportTables from './modules/import-tables.vue';
import CodePreview from './modules/code-preview.vue';

const { hasAuth } = useAuth();
const { push, hasPage } = useNavigation();
const can = (action: string) => hasAuth('tool:gen:' + action);
const canEdit = can('edit') && can('query') && hasPage('tool/gen/editTable');
const sources = ref<string[]>([]);
fetchDataNames().then(({ data, error }) => {
  if (!error) sources.value = data;
});
const importing = ref(false);
const preview = ref<InstanceType<typeof CodePreview>>();
const query = ref<SearchValues & { dataName?: string | null }>({});
const applied = ref<SearchValues>({});
const selected = ref<(string | number)[]>([]);
const { columns, columnChecks, resetColumns } = useProColumns<GenTable, 'index' | 'operate'>(
  () => [
    { field: 'index', type: 'seq', title: '序号', width: 72, align: 'center' },
    { field: 'tableName', title: '表名称', minWidth: 168, slots: { default: 'tableName' } },
    { field: 'tableComment', title: '表描述', minWidth: 158 },
    { field: 'className', title: '实体类', minWidth: 145 },
    { field: 'dataName', title: '数据源', minWidth: 116 },
    { field: 'createTime', title: '创建时间', minWidth: 178 },
    { field: 'updateTime', title: '更新时间', minWidth: 178 },
    {
      field: 'operate',
      title: '操作',
      width: 210,
      fixed: 'right',
      align: 'center',
      resizable: false,
      slots: { default: 'operate' }
    }
  ],
  useColumnStorage('tool.gen')
);
const {
  data: rows,
  loading,
  page,
  pageSize,
  total,
  getData,
  getDataByPage
} = useProPagination<GenTable>(async ({ current, size }) => {
  const { data, error } = await fetchGenTables({
    ...listParams('custom', applied.value),
    pageNum: current,
    pageSize: size
  });
  return { data: error ? null : { records: data.rows, total: Number(data.total), current, size } };
});
watch(rows, () => {
  selected.value = [];
});
let activated = false;
onActivated(() => {
  if (activated) getData();
  activated = true;
});
function search() {
  applied.value = cleanFilters(query.value);
  getDataByPage();
}
async function remove(ids: string[]) {
  if (!ids.length || !(await confirmAction('确认删除选中的 ' + ids.length + ' 条生成配置？数据库表将保留。'))) return;
  const { error } = await removeGenTables(ids);
  if (!error) {
    message.success('生成配置已删除');
    getData();
  }
}
async function sync(row: GenTable) {
  if (!(await confirmAction('确认同步 ' + row.tableName + ' 的数据库结构？已移除的字段配置也会被删除。'))) return;
  const { error } = await syncGenTable(row.tableId);
  if (!error) {
    message.success('同步成功');
    getData();
  }
}
function generate(ids: string[]) {
  if (ids.length) download(genDownloadUrl(ids), 'ruoyi.zip');
}
</script>

<template>
  <ListPageLayout>
    <template #search>
      <ProSearchPanel
        v-model:model="query"
        :active-count="Object.keys(applied).filter(k => k !== 'endTime').length"
        @search="search"
        @reset="search"
      >
        <VCol><VSelect v-model="query.dataName" label="数据源" placeholder="请选择数据源" :items="sources" /></VCol>
        <VCol><VTextField v-model="query.tableName" label="表名称" placeholder="请输入表名称" /></VCol>
        <VCol><VTextField v-model="query.tableComment" label="表描述" placeholder="请输入表描述" /></VCol>
        <VCol class="search-range">
          <DateRange v-model:start="query.beginTime" v-model:end="query.endTime" label="创建时间" />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model="selected"
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :toolbar="{
        title: '代码生成',
        addLabel: can('import') ? '导入表' : undefined,
        batchDelete: can('remove'),
        refresh: true
      }"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      row-key="tableId"
      :show-select="can('remove') || can('code')"
      height="100%"
      @add="importing = true"
      @batch-delete="remove(selected.map(String))"
      @refresh="getData"
      @reset-columns="resetColumns"
    >
      <template #toolbarActions>
        <VBtn
          v-if="can('code')"
          prepend-icon="mdi-download"
          :disabled="!selected.length"
          @click="generate(selected.map(String))"
        >
          下载若依 ZIP
        </VBtn>
      </template>
      <template #tableName="{ row }">
        <ProTableCell tone="strong">{{ row.tableName }}</ProTableCell>
      </template>
      <template #operate="{ row }">
        <ProTableActions
          :on-edit="canEdit ? () => push('tool/gen/editTable', { tableId: row.tableId }) : undefined"
          :on-delete="can('remove') ? () => remove([row.tableId]) : undefined"
        >
          <VBtn v-if="can('preview')" variant="text" slim size="small" @click="preview?.open(row)">预览</VBtn>
          <template v-if="can('code') || can('edit')" #more>
            <VListItem v-if="can('code')" title="下载若依 ZIP" @click="generate([row.tableId])" />
            <VListItem v-if="can('edit')" title="同步数据库" @click="sync(row)" />
          </template>
        </ProTableActions>
      </template>
    </ProTable>
    <template #overlay>
      <ImportTables v-if="importing" v-model="importing" :sources="sources" @saved="getDataByPage" />
      <CodePreview ref="preview" />
    </template>
  </ListPageLayout>
</template>
