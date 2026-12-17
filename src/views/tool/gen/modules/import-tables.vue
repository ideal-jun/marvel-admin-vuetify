<script setup lang="ts">
import { ref, watch } from 'vue';
import { fetchDbTables, importTables, type DbTable } from '@/service/api/gen';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { cleanFilters } from '@/views/system/modules/filters';
import { message } from '@/utils/ui';
const props = defineProps<{ sources: string[] }>();
const visible = defineModel<boolean>({ required: true });
const emit = defineEmits<{ saved: [] }>();
const query = ref({ dataName: props.sources[0] || 'master', tableName: '', tableComment: '' });
const applied = ref({ ...query.value });
const selected = ref<(string | number)[]>([]);
const busy = ref(false);
const { columns, columnChecks, resetColumns } = useProColumns<DbTable>(
  () => [
    { field: 'tableName', title: '表名称', minWidth: 200 },
    { field: 'tableComment', title: '表描述', minWidth: 180 },
    { field: 'createTime', title: '创建时间', minWidth: 178 }
  ],
  useColumnStorage('tool.gen.import')
);
const {
  data: rows,
  loading,
  page,
  pageSize,
  total,
  getData,
  getDataByPage
} = useProPagination<DbTable>(async ({ current, size }) => {
  const { data, error } = await fetchDbTables({ ...cleanFilters(applied.value), pageNum: current, pageSize: size });
  return { data: error ? null : { records: data.rows, total: Number(data.total), current, size } };
});
watch(rows, () => {
  selected.value = [];
});
function search() {
  applied.value = { ...query.value };
  getDataByPage();
}
async function submit() {
  if (busy.value || loading.value || !selected.value.length || query.value.dataName !== applied.value.dataName) return;
  busy.value = true;
  try {
    const { error } = await importTables(applied.value.dataName, selected.value.map(String));
    if (!error) {
      message.success('导入成功');
      visible.value = false;
      emit('saved');
    }
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AppDialog
    v-model="visible"
    title="导入数据库表"
    :max-width="1024"
    confirm-text="导入"
    :loading="busy"
    :confirm-disabled="loading || !selected.length || query.dataName !== applied.dataName"
    @confirm="submit"
  >
    <div class="flex flex-col h-65vh">
      <ListPageLayout>
        <template #search>
          <ProSearchPanel v-model:model="query" @search="search" @reset="search">
            <VCol>
              <VSelect
                v-model="query.dataName"
                :clearable="false"
                label="数据源"
                :items="sources"
                @update:model-value="search"
              />
            </VCol>
            <VCol><VTextField v-model="query.tableName" label="表名称" placeholder="请输入表名称" /></VCol>
            <VCol><VTextField v-model="query.tableComment" label="表描述" placeholder="请输入表描述" /></VCol>
          </ProSearchPanel>
        </template>
        <ProTable
          v-model="selected"
          v-model:column-checks="columnChecks"
          v-model:page="page"
          v-model:page-size="pageSize"
          :toolbar="{ title: '可导入表', refresh: true }"
          :data="rows"
          :columns="columns"
          :loading="loading"
          :total="total"
          row-key="tableName"
          show-select
          height="100%"
          @refresh="getData"
          @reset-columns="resetColumns"
        />
      </ListPageLayout>
    </div>
  </AppDialog>
</template>
