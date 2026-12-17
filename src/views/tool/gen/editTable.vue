<script setup lang="ts">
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
    { field: 'columnName', title: '字段名称', minWidth: 148 },
    { field: 'columnComment', title: '字段描述', minWidth: 145 },
    { field: 'columnType', title: '数据库类型', minWidth: 130 },
    { field: 'javaType', title: 'Java 类型', minWidth: 115 },
    { field: 'javaField', title: 'Java 属性', minWidth: 138 },
    ...Object.entries(flags).map(([field, title]) => ({
      field: field as keyof typeof flags,
      title,
      width: 72,
      align: 'center' as const,
      slots: { default: field }
    })),
    { field: 'queryType', title: '查询方式', width: 110 },
    { field: 'htmlType', title: '显示类型', minWidth: 122 },
    { field: 'dictType', title: '字典类型', minWidth: 140 },
    { field: 'operate', title: '操作', width: 98, align: 'center', fixed: 'right', slots: { default: 'operate' } }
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
      message.error('原有配置无法解析，未加载编辑表单');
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
      message.success('保存成功');
      back();
    }
  } catch (e) {
    tab.value = 'options';
    message.error(e instanceof Error ? e.message : '保存失败');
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
          <VTab value="basic">基本信息</VTab>
          <VTab value="fields">字段配置</VTab>
          <VTab value="options">生成配置</VTab>
        </VTabs>
        <VSpacer />
        <VBtn variant="text" :disabled="busy" @click="back">返回</VBtn>
        <VBtn v-if="editable && info" color="primary" :loading="busy" @click="save">保存</VBtn>
      </div>
    </VCard>
    <VProgressLinear v-if="loading" indeterminate />
    <VAlert v-else-if="!info" type="warning" variant="tonal">无法读取生成配置，请检查表编号和查询权限。</VAlert>
    <template v-else>
      <VCard v-show="tab !== 'fields'" class="min-h-0 overflow-y-auto">
        <VCardText>
          <VDefaultsProvider :defaults="editDefaults">
            <VForm ref="form" :readonly="!editable" @submit.prevent="save">
              <VRow v-show="tab === 'basic'">
                <VCol cols="12" md="6"><VTextField v-model="info.tableName" label="表名称" readonly /></VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.tableComment" label="表描述" :rules="[required]" />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.className" label="实体类名称" :rules="[identifier]" />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.functionAuthor" label="作者" :rules="[required]" />
                </VCol>
                <VCol cols="12"><VTextarea v-model="info.remark" label="备注" :rows="3" /></VCol>
              </VRow>
              <VRow v-show="tab === 'options'" class="mt-0">
                <VCol cols="12" md="6">
                  <VSelect
                    v-model="info.tplCategory"
                    label="生成模板"
                    :items="[
                      { title: '单表', value: 'crud' },
                      { title: '树表', value: 'tree' }
                    ]"
                  />
                </VCol>
                <VCol cols="12" md="6">
                  <VSelect v-model="info.frontendType" label="若依 ZIP 前端模板" :items="['vue', 'react']" />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.packageName" label="生成包路径" :rules="[required]" />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.moduleName" label="模块名" :rules="[identifier]" />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.businessName" label="业务名" :rules="[identifier]" />
                </VCol>
                <VCol cols="12" md="6">
                  <VTextField v-model="info.functionName" label="功能名" :rules="[required]" />
                </VCol>
                <VCol cols="12" md="6">
                  <TreeSelect
                    v-if="menus.length"
                    v-model="options.parentMenuId"
                    label="上级菜单"
                    :items="menus"
                    clearable
                    show-path
                  />
                  <VTextField v-else v-model="options.parentMenuId" label="上级菜单 ID" placeholder="留空使用默认值" />
                </VCol>
                <VCol cols="12" md="6"><VCheckbox v-model="options.enableExport" label="生成导出功能" /></VCol>
                <VCol cols="12" md="6"><VCheckbox v-model="options.enableStatus" label="生成状态切换" /></VCol>
                <VCol cols="12" md="6">
                  <VSelect
                    v-model="options.statusField"
                    label="状态字段"
                    :items="names"
                    :disabled="!options.enableStatus"
                  />
                </VCol>
                <VCol cols="12" md="6"><VCheckbox v-model="options.enableUnique" label="生成唯一性校验" /></VCol>
                <VCol cols="12" md="6">
                  <VSelect
                    v-model="options.uniqueFields"
                    label="唯一字段"
                    multiple
                    :items="names"
                    :disabled="!options.enableUnique"
                  />
                </VCol>
                <VCol cols="12" md="6"><VCheckbox v-model="options.enableSort" label="生成排序功能" /></VCol>
                <VCol cols="12" md="6">
                  <VSelect
                    v-model="options.sortField"
                    label="排序字段"
                    :items="names"
                    :disabled="!options.enableSort"
                  />
                </VCol>
                <template v-if="info.tplCategory === 'tree'">
                  <VCol cols="12" md="6"><VSelect v-model="options.treeCode" :items="names" label="树编码字段" /></VCol>
                  <VCol cols="12" md="6">
                    <VSelect v-model="options.treeParentCode" :items="names" label="父编码字段" />
                  </VCol>
                  <VCol cols="12" md="6"><VSelect v-model="options.treeName" :items="names" label="树名称字段" /></VCol>
                  <VCol cols="12" md="6">
                    <VTextField v-model="options.treeRootValue" label="根节点值" placeholder="0" />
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
          :toolbar="{ title: info.tableName + ' · 字段配置' }"
          height="100%"
          @reset-columns="resetColumns"
        >
          <template v-for="(label, key) in flags" :key="key" #[key]="{ row }">
            <VCheckboxBtn
              :aria-label="label"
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
