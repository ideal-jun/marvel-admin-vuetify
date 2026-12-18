<script setup lang="ts">
import { computed, onActivated, ref } from 'vue';
import { useAuth } from '@/hooks/business/auth';
import { useNavigation } from '@/hooks/common/navigation';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import {
  fetchDefinitions,
  fetchCategories,
  changeDefinition,
  type Definition,
  type Category,
  type DefinitionAction
} from '@/service/api/workflow';
import { confirmAction, download } from '@/views/system/modules/actions';
import { cleanFilters } from '@/views/system/modules/filters';
import { message } from '@/utils/ui';
import { definitionActions } from './modules/options';
import Editor from './modules/editor.vue';

const { hasAuth } = useAuth();
const { push, hasPage } = useNavigation();
const can = (action: string) => hasAuth('workflow:definition:' + action);
const design = 'workflow/processDefinition/design';
const editor = ref<InstanceType<typeof Editor>>();
const categories = ref<Category[]>([]);
function loadCategories() {
  fetchCategories().then(({ data, error }) => {
    if (!error) categories.value = data ?? [];
  });
}
loadCategories();
type Filters = Partial<Pick<Definition, 'flowName' | 'flowCode' | 'category'>>;
const query = ref<Filters>({});
const applied = ref<Filters>({});
const published = ref(false);
const { columns, columnChecks, resetColumns } = useProColumns<
  Definition & { actions: ReturnType<typeof definitionActions> },
  'index' | 'operate'
>(
  () => [
    { field: 'index', type: 'seq', title: '序号', width: 72, align: 'center' },
    { field: 'flowName', title: '流程名称', minWidth: 175, slots: { default: 'flowName' } },
    { field: 'flowCode', title: '流程编码', minWidth: 155 },
    { field: 'categoryName', title: '流程分类', minWidth: 130 },
    { field: 'version', title: '版本', width: 82, align: 'center' },
    { field: 'isPublish', title: '发布状态', width: 110, slots: { default: 'isPublish' } },
    { field: 'activityStatus', title: '激活状态', width: 110, slots: { default: 'activityStatus' } },
    { field: 'createTime', title: '创建时间', minWidth: 178 },
    { field: 'operate', title: '操作', width: 215, align: 'center', fixed: 'right', slots: { default: 'operate' } }
  ],
  useColumnStorage('workflow.definition')
);
const { data, loading, page, pageSize, total, getData, getDataByPage } = useProPagination<Definition>(
  async ({ current, size }) => {
    const result = await fetchDefinitions(published.value, { ...applied.value, pageNum: current, pageSize: size });
    return {
      data: result.error ? null : { records: result.data.rows, total: Number(result.data.total), current, size }
    };
  }
);
let activated = false;
onActivated(() => {
  if (activated) {
    loadCategories();
    getData();
  }
  activated = true;
});
function search() {
  applied.value = cleanFilters(query.value);
  getDataByPage();
}
function switchList(value: boolean) {
  published.value = value;
  getDataByPage();
}
function hasMore(actions: ReturnType<typeof definitionActions>) {
  return actions.publish || actions.unPublish || actions.active || actions.copy || actions.export;
}
const rows = computed(() => data.value.map(row => ({ ...row, actions: definitionActions(row, can) })));
const labels = {
  publish: '发布',
  unPublish: '取消发布',
  active: '激活',
  suspend: '挂起',
  remove: '删除',
  copy: '复制'
};
const sending = ref(false);
async function change(row: Definition, action: DefinitionAction) {
  if (
    sending.value ||
    !(await confirmAction('确认' + labels[action] + '《' + row.flowName + '》版本 ' + row.version + '？'))
  )
    return;
  sending.value = true;
  try {
    const result = await changeDefinition(action, row.id);
    if (result.error) return;
    if (result.data === false) {
      message.error(labels[action] + '失败');
      return;
    }
    message.success(labels[action] + '成功');
    if (action === 'copy') switchList(false);
    else getData();
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <ListPageLayout>
    <template #search>
      <ProSearchPanel
        v-model:model="query"
        :active-count="Object.keys(applied).length"
        @search="search"
        @reset="search"
      >
        <VCol><VTextField v-model="query.flowName" label="流程名称" placeholder="请输入流程名称" /></VCol>
        <VCol><VTextField v-model="query.flowCode" label="流程编码" placeholder="请输入流程编码" /></VCol>
        <VCol>
          <TreeSelect v-model="query.category" :items="categories" label="流程分类" placeholder="请选择流程分类" />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :toolbar="{ title: '流程定义', addLabel: !published && can('add') ? '新增流程定义' : undefined, refresh: true }"
      :columns="columns"
      :data="rows"
      :loading="loading || sending"
      :total="total"
      height="100%"
      row-key="id"
      @refresh="getData"
      @reset-columns="resetColumns"
      @add="editor?.open(undefined, applied.category)"
    >
      <template #toolbarInfo>
        <VBtnToggle
          :model-value="published"
          mandatory
          divided
          variant="outlined"
          density="compact"
          color="primary"
          @update:model-value="switchList"
        >
          <VBtn :value="false">未发布及失效</VBtn>
          <VBtn :value="true">已发布</VBtn>
        </VBtnToggle>
      </template>
      <template #toolbarActions>
        <VBtn
          v-if="!published && can('import')"
          prepend-icon="mdi-import"
          @click="editor?.open(undefined, applied.category, true)"
        >
          导入
        </VBtn>
      </template>
      <template #flowName="{ row }">
        <ProTableCell tone="strong">{{ row.flowName }}</ProTableCell>
      </template>
      <template #isPublish="{ row }">
        <ProTableStatus :active="row.isPublish === 1">
          {{ row.isPublish === 1 ? '已发布' : row.isPublish === 9 ? '已失效' : '未发布' }}
        </ProTableStatus>
      </template>
      <template #activityStatus="{ row }">
        <ProTableStatus :active="row.activityStatus === 1">
          {{ row.activityStatus === 1 ? '激活' : '挂起' }}
        </ProTableStatus>
      </template>
      <template #operate="{ row }">
        <ProTableActions
          :on-edit="row.actions.edit ? () => editor?.open(row.id) : undefined"
          :on-delete="row.actions.remove ? () => change(row, 'remove') : undefined"
        >
          <VBtn
            v-if="can('query') && hasPage(design)"
            variant="text"
            size="small"
            slim
            @click="push(design, { id: row.id })"
          >
            {{ row.actions.edit ? '设计' : '查看' }}
          </VBtn>
          <template v-if="hasMore(row.actions)" #more>
            <VListItem v-if="row.actions.publish" title="发布" @click="change(row, 'publish')" />
            <VListItem v-if="row.actions.unPublish" title="取消发布" @click="change(row, 'unPublish')" />
            <VListItem
              v-if="row.actions.active"
              :title="row.activityStatus === 1 ? '挂起' : '激活'"
              @click="change(row, row.activityStatus === 1 ? 'suspend' : 'active')"
            />
            <VListItem v-if="row.actions.copy" title="复制" @click="change(row, 'copy')" />
            <VListItem
              v-if="row.actions.export"
              title="导出"
              @click="
                download('/workflow/definition/exportDef/' + row.id, row.flowCode + '-v' + row.version + '.json', {})
              "
            />
          </template>
        </ProTableActions>
      </template>
    </ProTable>
    <template #overlay><Editor ref="editor" :categories="categories" @saved="getData" /></template>
  </ListPageLayout>
</template>
