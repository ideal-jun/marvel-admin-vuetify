<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref, watch, computed } from 'vue';
import { useNavigation, usePageParams } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';
import { useProColumns } from '@/hooks/common/pro-table';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { fetchGenTable, saveGenTable, type GenTable, type GenColumn } from '@/service/api/gen';
import { fetchMenuParents } from '@/service/api/system/menu';
import { parentTree } from '@/views/system/modules/parent-tree';
import { useTabStore } from '@/store/modules/tab';
import { message } from '@/utils/ui';
import { editDefaults } from '@/theme/form-defaults';
import { buildPayload, tableOptions, flags, required, identifier, type Options } from './modules/config';
import ColumnEditor from './modules/column-editor.vue';
const params = usePageParams('tool/gen/editTable', p =>
  typeof p.tableId === 'string' && /^\d+$/.test(p.tableId) ? { tableId: p.tableId } : null
);
const { push } = useNavigation();
const tabs = useTabStore();
const { hasAuth } = useAuth();
const menus = ref<ReturnType<typeof parentTree>>([]);
if (hasAuth('system:menu:list'))
  fetchMenuParents().then(({ data, error }) => {
    if (!error) menus.value = parentTree(data, 'menu');
  });
const editable = hasAuth('tool:gen:edit');
const tab = ref('basic');
const info = ref<GenTable>();
const fields = ref<GenColumn[]>([]);
const options = ref<Options>({});
const loading = ref(false);
const busy = ref(false);
const editor = ref<InstanceType<typeof ColumnEditor>>();
const form = ref<{ validate: () => Promise<{ valid: boolean }> }>();
const names = computed(() =>
  fields.value.map(c => ({ title: c.columnName + ' · ' + c.columnComment, value: c.columnName }))
);
const { columns, columnChecks, resetColumns } = useProColumns<GenColumn, 'operate'>(
  () => [
    { field: 'columnName', title: $t('page.generator.column'), minWidth: 148 },
    { field: 'columnComment', title: $t('page.generator.columnDesc'), minWidth: 145 },
    { field: 'columnType', title: $t('page.generator.dbType'), minWidth: 130 },
    { field: 'javaType', title: $t('page.generator.javaType'), minWidth: 115 },
    { field: 'javaField', title: $t('page.generator.javaField'), minWidth: 138 },
    ...Object.entries(flags).map(([field, title]) => ({
      field: field as keyof typeof flags,
      title: $t(title),
      width: 72,
      align: 'center' as const,
      slots: { default: field }
    })),
    { field: 'queryType', title: $t('page.generator.query'), width: 110 },
    { field: 'htmlType', title: $t('page.generator.control'), minWidth: 122 },
    { field: 'dictType', title: $t('page.manage.system.dictType'), minWidth: 140 },
    {
      field: 'operate',
      title: $t('common.operate'),
      width: 98,
      align: 'center',
      fixed: 'right',
      slots: { default: 'operate' }
    }
  ],
  useColumnStorage('tool.gen.columns')
);
watch(
  params,
  async value => {
    info.value = undefined;
    if (!value || !hasAuth('tool:gen:query')) return;
    loading.value = true;
    const { data, error } = await fetchGenTable(value.tableId);
    if (params.value !== value) return;
    loading.value = false;
    if (error) return;
    try {
      options.value = tableOptions(data.info);
    } catch {
      message.error($t('page.generator.invalidConfig'));
      return;
    }
    info.value = data.info;
    fields.value = data.rows;
    tab.value = 'basic';
  },
  { immediate: true }
);
function apply(column: GenColumn) {
  fields.value = fields.value.map(c => (c.columnId === column.columnId ? column : c));
}
async function back() {
  const id = tabs.activeTabId;
  await push('tool/gen/index');
  if (tabs.activeTabId !== id) await tabs.removeTab(id);
}
async function save() {
  if (!editable || busy.value || !info.value || !form.value) return;
  if (!(await form.value.validate()).valid) {
    tab.value =
      info.value.tableComment && identifier(info.value.className) === true && info.value.functionAuthor
        ? 'options'
        : 'basic';
    return;
  }
  busy.value = true;
  try {
    const payload = buildPayload(info.value, fields.value, options.value);
    const { error } = await saveGenTable(payload);
    if (!error && params.value?.tableId === payload.tableId) {
      message.success($t('common.saved'));
      back();
    }
  } catch (e) {
    tab.value = 'options';
    message.error(e instanceof Error ? e.message : $t('page.generator.failed'));
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="flex flex-col grow min-h-0 gap-4">
    <VCard class="shrink-0">
      <div class="flex flex-wrap items-center gap-2 px-4 py-2">
        <VTabs v-model="tab" color="primary" class="min-w-0">
          <VTab value="basic">{{ $t('page.generator.basic') }}</VTab>
          <VTab value="fields">{{ $t('page.generator.fields') }}</VTab>
          <VTab value="options">{{ $t('page.generator.options') }}</VTab>
        </VTabs>
        <VSpacer />
        <VBtn variant="text" :disabled="busy" @click="back">{{ $t('common.back') }}</VBtn>
        <VBtn v-if="editable && info" color="primary" :loading="busy" @click="save">{{ $t('common.save') }}</VBtn>
      </div>
    </VCard>
    <VProgressLinear v-if="loading" indeterminate />
    <VAlert v-else-if="!info" type="warning" variant="tonal">{{ $t('page.generator.unavailable') }}</VAlert>
    <template v-else>
      <VCard v-show="tab !== 'fields'" class="min-h-0 overflow-y-auto">
        <VCardText>
          <VDefaultsProvider :defaults="editDefaults">
            <VForm ref="form" :readonly="!editable" @submit.prevent="save">
              <VRow v-show="tab === 'basic'">
                <VCol cols="12" md="6">
                  <VTextField v-model="info.tableName" :label="$t('page.generator.table')" readonly />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField
                    v-model="info.tableComment"
                    :label="$t('page.generator.description')"
                    :rules="[required]"
                  />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.className" :label="$t('page.generator.className')" :rules="[identifier]" />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.functionAuthor" :label="$t('page.generator.author')" :rules="[required]" />
                </VCol>
                <VCol cols="12"><VTextarea v-model="info.remark" :label="$t('common.remark')" :rows="3" /></VCol>
              </VRow>
              <VRow v-show="tab === 'options'" class="mt-0">
                <VCol cols="12" md="6">
                  <VSelect
                    v-model="info.tplCategory"
                    :label="$t('page.generator.template')"
                    :items="[
                      { title: $t('page.generator.single'), value: 'crud' },
                      { title: $t('page.generator.tree'), value: 'tree' }
                    ]"
                  />
                </VCol>
                <VCol cols="12" md="6">
                  <VSelect
                    v-model="info.frontendType"
                    :label="$t('page.generator.frontend')"
                    :items="['vue', 'react']"
                  />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField
                    v-model="info.packageName"
                    :label="$t('page.generator.packageName')"
                    :rules="[required]"
                  />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.moduleName" :label="$t('page.generator.module')" :rules="[identifier]" />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField
                    v-model="info.businessName"
                    :label="$t('page.generator.business')"
                    :rules="[identifier]"
                  />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.functionName" :label="$t('page.generator.feature')" :rules="[required]" />
                </VCol>
                <VCol cols="12" md="6">
                  <TreeSelect
                    v-if="menus.length"
                    v-model="options.parentMenuId"
                    :label="$t('page.generator.parent')"
                    :items="menus"
                    clearable
                    show-path
                  />
                  <VTextField
                    v-else
                    v-model="options.parentMenuId"
                    :label="$t('page.generator.parentId')"
                    :placeholder="$t('page.generator.defaultHint')"
                  />
                </VCol>
                <VCol cols="12" md="6">
                  <VCheckbox v-model="options.enableExport" :label="$t('page.generator.exportData')" />
                </VCol>
                <VCol cols="12" md="6">
                  <VCheckbox v-model="options.enableStatus" :label="$t('page.generator.status')" />
                </VCol>
                <VCol cols="12" md="6">
                  <VSelect
                    v-model="options.statusField"
                    :label="$t('page.generator.statusField')"
                    :items="names"
                    :disabled="!options.enableStatus"
                  />
                </VCol>
                <VCol cols="12" md="6">
                  <VCheckbox v-model="options.enableUnique" :label="$t('page.generator.unique')" />
                </VCol>
                <VCol cols="12" md="6">
                  <VSelect
                    v-model="options.uniqueFields"
                    :label="$t('page.generator.uniqueField')"
                    multiple
                    :items="names"
                    :disabled="!options.enableUnique"
                  />
                </VCol>
                <VCol cols="12" md="6">
                  <VCheckbox v-model="options.enableSort" :label="$t('page.generator.sort')" />
                </VCol>
                <VCol cols="12" md="6">
                  <VSelect
                    v-model="options.sortField"
                    :label="$t('page.generator.sortField')"
                    :items="names"
                    :disabled="!options.enableSort"
                  />
                </VCol>
                <template v-if="info.tplCategory === 'tree'">
                  <VCol cols="12" md="6">
                    <VSelect v-model="options.treeCode" :items="names" :label="$t('page.generator.treeCode')" />
                  </VCol>
                  <VCol cols="12" md="6">
                    <VSelect v-model="options.treeParentCode" :items="names" :label="$t('page.generator.treeParent')" />
                  </VCol>
                  <VCol cols="12" md="6">
                    <VSelect v-model="options.treeName" :items="names" :label="$t('page.generator.treeName')" />
                  </VCol>
                  <VCol cols="12" md="6">
                    <VTextField
                      v-model="options.treeRootValue"
                      :label="$t('page.generator.treeRoot')"
                      placeholder="0"
                    />
                  </VCol>
                </template>
              </VRow>
            </VForm>
          </VDefaultsProvider>
        </VCardText>
      </VCard>
      <ListPageLayout v-if="tab === 'fields'">
        <ProTable
          v-model:column-checks="columnChecks"
          :columns="columns"
          :data="fields"
          row-key="columnId"
          :toolbar="{ title: info.tableName + ' · ' + $t('page.generator.fields') }"
          height="100%"
          @reset-columns="resetColumns"
        >
          <template v-for="(label, key) in flags" :key="key" #[key]="{ row }">
            <VCheckboxBtn
              :aria-label="$t(label)"
              :model-value="row[key] === '1'"
              :disabled="!editable"
              @update:model-value="v => apply({ ...row, [key]: v ? '1' : '0' })"
            />
          </template>
          <template #operate="{ row }">
            <ProTableActions :on-edit="editable ? () => editor?.open(row) : undefined" />
          </template>
        </ProTable>
        <template #overlay><ColumnEditor ref="editor" @apply="apply" /></template>
      </ListPageLayout>
    </template>
  </div>
</template>
