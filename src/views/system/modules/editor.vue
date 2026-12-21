<script setup lang="ts">
import { $t } from '@/locales/core';
import { useAuth } from '@/hooks/business/auth';
import { computed, ref } from 'vue';
import { fetchDepartments, fetchLeaderOptions, type UserOption } from '@/service/api/system/department';
import { fetchManagementDetail, fetchParentOptions, saveManagementRecord } from '@/service/api/system/management';
import type { ListPage } from './list-page';
import { parentOptions, parentTree } from './parent-tree';
import { validateField } from './validation';
import type { useDefinition } from './dictionaries';
import { departmentCategory, type ManagementKey, type Row, type Choices, type Field } from './resources';
import EditorDialog from './editor-dialog.vue';
import { useEditor } from './use-editor';

const props = defineProps<{
  resource: ManagementKey;
  hierarchy?: ListPage['hierarchy'];
  persistent?: boolean;
  definition: ReturnType<typeof useDefinition>;
}>();
const spec = props.definition;
const { hasAuth } = useAuth();
const canQueryLeaders = hasAuth('system:user:query');
const emit = defineEmits<{ saved: [] }>();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
type Node = Api.SystemManage.DepartmentNode;
const form = ref<Row & { parentId?: string; deptId?: string; leader?: string | null }>({});
const users = ref<UserOption[]>([]);
const parents = ref<Node[]>([]);
const departmentNodes = ref<Node[]>([]);
const editing = ref(false);
const fields = computed(() => {
  const mode = editing.value ? 'edit' : 'create';
  return spec.fields
    .filter(f => !f.writeOn || f.writeOn === mode)
    .map(f => (editing.value && isCredential(f.key) ? { ...f, required: false } : f));
});

// 已有根部门没有上级，编辑时保留原 parentId，不渲染上级选择器。
const visibleFields = computed(() =>
  props.resource === 'dept' && editing.value && form.value.parentId === '0'
    ? fields.value.filter(field => field.key !== 'parentId')
    : fields.value
);

function isCredential(key: string) {
  return props.resource === 'ossConfig' && ['accessKey', 'secretKey'].includes(key);
}
function options(items: Choices = {}) {
  return Object.entries(items).map(([value, title]) => ({ value, title }));
}
function tagValues(value: Row[string]): string[] {
  return Array.isArray(value) ? value : [];
}
function dictValue(value: Row[string]) {
  return Array.isArray(value) || value == null ? value : String(value);
}
function selectProps(field: Field) {
  return {
    label: field.label,
    required: field.required,
    clearable: !field.required,
    rules: [(value: unknown) => validateField(props.resource, field, value)]
  };
}
function open(id?: string, defaults: Row = {}) {
  return prepare(async () => {
    editing.value = Boolean(id);
    const values: Row = {
      ...Object.fromEntries(
        fields.value.map(f => [f.key, f.initial ?? (['multi', 'tags'].includes(f.kind ?? '') ? [] : '')])
      ),
      ...defaults
    };
    if (id) {
      const { data, error } = await fetchManagementDetail(spec.url, id);
      if (error) return false;
      Object.assign(values, data, { [spec.id]: id });
    }
    if (props.hierarchy) {
      const { parent, root, requireParent } = props.hierarchy;
      const result = await fetchParentOptions(spec.url);
      if (result.error) return false;
      parents.value = parentOptions(result.data, spec.id, props.hierarchy, id);
      if (requireParent && !id && String(values[parent] ?? root) === root) {
        values[parent] = parents.value.length === 1 ? parents.value[0].id : '';
      }
      values[parent] = String(values[parent] ?? root);
    }
    if (props.resource === 'dept') {
      const [nodes, leaders] = await Promise.all([
        fetchParentOptions(spec.url, id),
        canQueryLeaders ? fetchLeaderOptions(id) : null
      ]);
      if (nodes.error) return false;
      parents.value = parentTree(nodes.data, 'dept', id);
      values.parentId = String(values.parentId ?? '');
      values.deptCategory = departmentCategory(values, !id);
      users.value = !leaders || leaders.error ? [] : leaders.data;
    }
    if (props.resource === 'post') {
      const { data, error } = await fetchDepartments('post');
      if (error) return false;
      departmentNodes.value = data;
    }
    form.value = values;
    return true;
  });
}
function save() {
  const values = form.value;
  const payload: Row = Object.fromEntries(
    fields.value
      .filter(f => !editing.value || !isCredential(f.key) || String(values[f.key] ?? '').trim())
      .map(f => [f.key, values[f.key]])
  );
  if (editing.value) {
    payload[spec.id] = values[spec.id];
  }
  return submit(() => saveManagementRecord(spec.url, payload, editing.value));
}
defineExpose({ open });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :title="$t(editing ? 'page.manage.system.edit' : 'page.manage.system.add', { name: spec.title })"
    :loading="busy"
    :persistent="persistent"
    @submit="save"
  >
    <VRow>
      <VCol v-for="f in visibleFields" :key="f.key" cols="12" :sm="f.kind === 'area' ? 12 : 6">
        <VCombobox
          v-if="f.kind === 'tags'"
          :model-value="tagValues(form[f.key])"
          :label="f.label"
          :required="f.required"
          multiple
          chips
          closable-chips
          @update:model-value="form[f.key] = $event.map(String)"
        />
        <TreeSelect
          v-else-if="hierarchy?.parent === f.key"
          :model-value="String(form[f.key] ?? hierarchy.root)"
          :items="parents"
          v-bind="selectProps(f)"
          @update:model-value="form[f.key] = $event"
        />
        <DeptSelect
          v-else-if="resource === 'dept' && f.key === 'parentId'"
          v-model="form.parentId"
          source="user"
          :items="parents"
          v-bind="selectProps(f)"
        />
        <DeptSelect
          v-else-if="f.kind === 'department'"
          :model-value="form[f.key] == null ? null : String(form[f.key])"
          source="user"
          v-bind="selectProps(f)"
          @update:model-value="form[f.key] = $event"
        />
        <DeptSelect
          v-else-if="resource !== 'custom' && f.key === 'deptId'"
          v-model="form.deptId"
          source="post"
          :items="departmentNodes"
          v-bind="selectProps(f)"
        />
        <UserSelect
          v-else-if="resource !== 'custom' && f.key === 'leader'"
          v-model="form.leader"
          :items="users"
          :readonly="!canQueryLeaders"
          v-bind="selectProps(f)"
        />
        <DictSelect
          v-else-if="f.dict"
          :model-value="dictValue(form[f.key])"
          :type="f.dict"
          :multiple="f.kind === 'multi'"
          :fallback="f.choices"
          searchable
          v-bind="selectProps(f)"
          @update:model-value="form[f.key] = $event"
        />
        <VAutocomplete
          v-else-if="f.kind === 'select' || f.kind === 'multi'"
          v-model="form[f.key]"
          v-bind="selectProps(f)"
          :multiple="f.kind === 'multi'"
          :items="options(f.choices)"
        />
        <VTextarea
          v-else-if="f.kind === 'area'"
          v-model="form[f.key]"
          :label="f.label"
          :required="f.required"
          :rows="2"
          :rules="[value => validateField(resource, f, value)]"
        />
        <VPasswordInput
          v-else-if="f.kind === 'secret'"
          v-model="form[f.key]"
          :label="f.label"
          :required="f.required"
          :placeholder="editing && isCredential(f.key) ? $t('page.manage.system.keepCredential') : undefined"
          autocomplete="new-password"
          hide-toggle
          :rules="[value => validateField(resource, f, value)]"
        />
        <VTextField
          v-else
          v-model="form[f.key]"
          :type="f.kind === 'number' ? 'number' : 'text'"
          :label="f.label"
          :required="f.required"
          autocomplete="off"
          :readonly="resource === 'data' && f.key === 'dictType'"
          :rules="[value => validateField(resource, f, value)]"
        />
      </VCol>
    </VRow>
  </EditorDialog>
</template>
