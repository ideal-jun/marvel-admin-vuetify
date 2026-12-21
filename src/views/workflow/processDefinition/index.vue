<script setup lang="ts">
import { $t } from '@/locales/core';
import { computed, ref } from 'vue';
import { onReactivated } from '@/hooks/common/on-reactivated';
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
    { field: 'index', type: 'seq', title: $t('common.index'), width: 56, align: 'center' },
    { field: 'flowName', title: $t('page.flowDefinition.name'), minWidth: 175, slots: { default: 'flowName' } },
    { field: 'flowCode', title: $t('page.flowDefinition.code'), minWidth: 155, visible: false },
    { field: 'categoryName', title: $t('page.flowDefinition.category'), minWidth: 130 },
    { field: 'version', title: $t('page.flowDefinition.version'), width: 66, align: 'center' },
    {
      field: 'isPublish',
      title: $t('page.flowDefinition.release'),
      width: 90,
      align: 'center',
      slots: { default: 'isPublish' }
    },
    {
      field: 'activityStatus',
      title: $t('page.flowDefinition.activity'),
      width: 90,
      align: 'center',
      slots: { default: 'activityStatus' }
    },
    { field: 'createTime', title: $t('page.manage.system.created'), minWidth: 178 },
    {
      field: 'operate',
      title: $t('common.operate'),
      width: 158,
      align: 'center',
      fixed: 'right',
      slots: { default: 'operate' }
    }
  ],
  useColumnStorage('workflow.definition')
);
const { data, loading, page, pageSize, total, getData, getDataByPage } = useProPagination<Definition>(
  ({ current, size }) => fetchDefinitions(published.value, { ...applied.value, pageNum: current, pageSize: size })
);
onReactivated(() => {
  loadCategories();
  return getData();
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
const labels = computed(() => ({
  publish: $t('page.flowDefinition.publish'),
  unPublish: $t('page.flowDefinition.unpublish'),
  active: $t('page.flowDefinition.activate'),
  suspend: $t('page.flowDefinition.suspend'),
  remove: $t('common.delete'),
  copy: $t('page.flowDefinition.copy')
}));
const sending = ref(false);
async function change(row: Definition, action: DefinitionAction) {
  if (
    sending.value ||
    !(await confirmAction(
      $t('page.flowDefinition.confirm', { action: labels.value[action], name: row.flowName, version: row.version })
    ))
  )
    return;
  sending.value = true;
  try {
    const result = await changeDefinition(action, row.id);
    if (result.error) return;
    if (result.data === false) {
      message.error($t('page.flowDefinition.failed', { action: labels.value[action] }));
      return;
    }
    message.success($t('page.flowDefinition.success', { action: labels.value[action] }));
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
        <VCol>
          <VTextField
            v-model="query.flowName"
            :label="$t('page.flowDefinition.name')"
            :placeholder="$t('page.flowDefinition.nameHint')"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model="query.flowCode"
            :label="$t('page.flowDefinition.code')"
            :placeholder="$t('page.flowDefinition.codeHint')"
          />
        </VCol>
        <VCol>
          <TreeSelect
            v-model="query.category"
            :items="categories"
            :label="$t('page.flowDefinition.category')"
            :placeholder="$t('page.flowDefinition.categoryHint')"
          />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :filtered="Object.keys(applied).length > 0"
      :toolbar="{
        title: $t('page.flowDefinition.title'),
        addLabel: !published && can('add') ? $t('page.flowDefinition.add') : undefined,
        refresh: true
      }"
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
          <VBtn :value="false">{{ $t('page.flowDefinition.unpublished') }}</VBtn>
          <VBtn :value="true">{{ $t('page.flowDefinition.published') }}</VBtn>
        </VBtnToggle>
      </template>
      <template #toolbarActions>
        <VBtn
          v-if="!published && can('import')"
          prepend-icon="mdi-import"
          @click="editor?.open(undefined, applied.category, true)"
        >
          {{ $t('page.manage.system.importData') }}
        </VBtn>
      </template>
      <template #flowName="{ row }">
        <ProTableCell tone="strong">{{ row.flowName }}</ProTableCell>
      </template>
      <template #isPublish="{ row }">
        <ProTableStatus :active="row.isPublish === 1">
          {{
            row.isPublish === 1
              ? $t('page.flowDefinition.published')
              : row.isPublish === 9
                ? $t('page.flowDefinition.expired')
                : $t('page.flowDefinition.draft')
          }}
        </ProTableStatus>
      </template>
      <template #activityStatus="{ row }">
        <ProTableStatus :active="row.activityStatus === 1">
          {{ row.activityStatus === 1 ? $t('page.flowDefinition.active') : $t('page.flowDefinition.suspended') }}
        </ProTableStatus>
      </template>
      <template #operate="{ row }">
        <ProTableActions
          delete-in-menu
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
            {{ row.actions.edit ? $t('page.flowDefinition.design') : $t('page.flowDefinition.view') }}
          </VBtn>
          <template v-if="hasMore(row.actions)" #more>
            <VListItem
              v-if="row.actions.publish"
              :title="$t('page.flowDefinition.publish')"
              @click="change(row, 'publish')"
            />
            <VListItem
              v-if="row.actions.unPublish"
              :title="$t('page.flowDefinition.unpublish')"
              @click="change(row, 'unPublish')"
            />
            <VListItem
              v-if="row.actions.active"
              :title="row.activityStatus === 1 ? $t('page.flowDefinition.suspend') : $t('page.flowDefinition.activate')"
              @click="change(row, row.activityStatus === 1 ? 'suspend' : 'active')"
            />
            <VListItem v-if="row.actions.copy" :title="$t('page.flowDefinition.copy')" @click="change(row, 'copy')" />
            <VListItem
              v-if="row.actions.export"
              :title="$t('page.manage.system.exportData')"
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
