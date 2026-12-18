<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref, watch } from 'vue';
import { onReactivated } from '@/hooks/common/on-reactivated';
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
    { field: 'index', type: 'seq', title: $t('common.index'), width: 72, align: 'center' },
    { field: 'tableName', title: $t('page.generator.table'), minWidth: 168, slots: { default: 'tableName' } },
    { field: 'tableComment', title: $t('page.generator.description'), minWidth: 158 },
    { field: 'className', title: $t('page.generator.entity'), minWidth: 145 },
    { field: 'dataName', title: $t('page.generator.source'), minWidth: 116 },
    { field: 'createTime', title: $t('page.manage.system.created'), minWidth: 178 },
    { field: 'updateTime', title: $t('page.generator.updated'), minWidth: 178 },
    {
      field: 'operate',
      title: $t('common.operate'),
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
} = useProPagination<GenTable>(({ current, size }) => {
  return fetchGenTables({
    ...listParams('custom', applied.value),
    pageNum: current,
    pageSize: size
  });
});
watch(rows, () => {
  selected.value = [];
});
onReactivated(getData);
function search() {
  applied.value = cleanFilters(query.value);
  getDataByPage();
}
async function remove(ids: string[]) {
  if (!ids.length || !(await confirmAction($t('page.generator.remove', { count: ids.length })))) return;
  const { error } = await removeGenTables(ids);
  if (!error) {
    message.success($t('page.generator.removed'));
    getData();
  }
}
async function sync(row: GenTable) {
  if (!(await confirmAction($t('page.generator.syncConfirm', { name: row.tableName })))) return;
  const { error } = await syncGenTable(row.tableId);
  if (!error) {
    message.success($t('page.generator.synced'));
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
        <VCol>
          <VSelect
            v-model="query.dataName"
            :label="$t('page.generator.source')"
            :placeholder="$t('page.generator.sourceHint')"
            :items="sources"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model="query.tableName"
            :label="$t('page.generator.table')"
            :placeholder="$t('page.generator.tableHint')"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model="query.tableComment"
            :label="$t('page.generator.description')"
            :placeholder="$t('page.generator.descriptionHint')"
          />
        </VCol>
        <VCol class="search-range">
          <DateRange
            v-model:start="query.beginTime"
            v-model:end="query.endTime"
            :label="$t('page.manage.system.created')"
          />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model="selected"
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :toolbar="{
        title: $t('page.generator.title'),
        addLabel: can('import') ? $t('page.generator.importTables') : undefined,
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
          {{ $t('page.generator.zip') }}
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
          <VBtn v-if="can('preview')" variant="text" slim size="small" @click="preview?.open(row)">
            {{ $t('page.generator.preview') }}
          </VBtn>
          <template v-if="can('code') || can('edit')" #more>
            <VListItem v-if="can('code')" :title="$t('page.generator.zip')" @click="generate([row.tableId])" />
            <VListItem v-if="can('edit')" :title="$t('page.generator.sync')" @click="sync(row)" />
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
