<script setup lang="ts">
import { parentTree } from './parent-tree';
import { fetchDepartments } from '@/service/api';
import { message } from '@/utils/ui';
import { editDefaults } from '@/theme/form-defaults';
import { computed, ref } from 'vue';
import { request } from '@/service/request';
import { encodePayload } from '@/service/encryption';
import { validateField } from './validation';
import { permissionIds } from './permissions';
import { useDefinition } from './dictionaries';
import { type Resource, type Row, type Choices } from './resources';
type RoleOption = { roleId: string; roleName: string };
type UserOption = { userId: string; nickName: string; userName?: string };
type Node = Api.SystemManage.DepartmentNode;
const props = defineProps<{
  resource: Resource;
  persistent?: boolean;
  definition?: ReturnType<typeof useDefinition>;
}>();
const emit = defineEmits<{ saved: [] }>();
const spec = props.definition ?? useDefinition(props.resource);
const visible = ref(false),
  busy = ref(false);
const form = ref<Row & { parentId?: string; deptId?: string; roleIds?: string[]; leader?: string | null }>({});
const roles = ref<RoleOption[]>([]);
const users = ref<UserOption[]>([]);
const parents = ref<Node[]>([]);
const departmentNodes = ref<Node[]>([]);
const editing = ref(false);
const mode = ref<'edit' | 'scope' | 'password'>('edit');
const choices = ref<Record<string, Choices>>({});
const departments = ref<Node[]>([]),
  deptIds = ref<string[]>([]);
const tree = ref<Node[]>([]),
  checked = ref<string[]>([]);
const fields = computed(() =>
  spec.fields.filter(f => {
    if (f.key === 'password') return !editing.value;
    if (props.resource !== 'menu') return true;
    if (form.value.menuType === 'F')
      return ['parentId', 'menuType', 'menuName', 'orderNum', 'perms', 'status', 'remark'].includes(f.key);
    if (form.value.menuType === 'M')
      return !['component', 'perms', 'queryParam', 'activeMenu', 'isCache'].includes(f.key);
    return true;
  })
);
function options(items: Choices = {}) {
  return Object.entries(items).map(([value, title]) => ({ value, title }));
}
function pairs(rows: Row[], id: string, label: string) {
  return Object.fromEntries(rows.map(r => [String(r[id]), String(r[label])]));
}
let postVersion = 0;
async function changeDept(value: unknown) {
  if (props.resource !== 'user') return;
  const version = ++postVersion;
  form.value.postIds = [];
  choices.value.postIds = {};
  if (!value) return;
  const { data, error } = await request<Row[]>({ url: '/system/post/optionselect', params: { deptId: value } });
  if (!error && version === postVersion) choices.value.postIds = pairs(data, 'postId', 'postName');
}
async function open(id?: string, defaults: Row = {}, action: typeof mode.value = 'edit') {
  if (busy.value) return;
  busy.value = true;
  try {
    const { url, fields: all, id: key } = spec;
    mode.value = action;
    editing.value = Boolean(id);
    postVersion++;
    choices.value = {};
    tree.value = [];
    checked.value = [];
    const values: Row = {
      ...Object.fromEntries(all.map(f => [f.key, f.initial ?? (['multi', 'tags'].includes(f.kind || '') ? [] : '')])),
      ...defaults
    };
    if (id) values[key] = id;
    if (action === 'password') {
      form.value = { userId: id, password: '' };
      visible.value = true;
      return;
    }
    if (props.resource === 'user') {
      const { data, error } = await request<{
        user?: Row;
        roles: RoleOption[];
        posts?: Row[];
        roleIds?: string[];
        postIds?: string[];
      }>({ url: url + '/' + (id || '') });
      if (error) return;
      Object.assign(values, data.user, { roleIds: data.roleIds ?? [], postIds: data.postIds ?? [] });
      roles.value = data.roles;
      choices.value.postIds = pairs(data.posts ?? [], 'postId', 'postName');
    } else if (id) {
      const { data, error } = await request<Row>({ url: url + '/' + id });
      if (error) return;
      Object.assign(values, data);
    }
    if (props.resource === 'role' && (!id || action === 'scope')) {
      if (action === 'scope') {
        const dept = await request<{ checkedKeys: string[]; depts: Node[] }>({ url: url + '/deptTree/' + id });
        if (dept.error) return;
        departments.value = dept.data.depts;
        deptIds.value = dept.data.checkedKeys.map(String);
      }
      const { data, error } = await request<{ checkedKeys: string[]; menus: Node[] } | Node[]>({
        url: id ? '/system/menu/roleMenuTreeselect/' + id : '/system/menu/treeselect'
      });
      if (error) return;
      tree.value = Array.isArray(data) ? data : data.menus;
      checked.value = Array.isArray(data) ? [] : data.checkedKeys.map(String);
      values.dataScope ??= '1';
      values.menuCheckStrictly ??= true;
      values.deptCheckStrictly ??= true;
    }
    if (spec.tree) {
      const { data, error } = await request<Row[]>({
        url: props.resource === 'dept' && id ? url + '/list/exclude/' + id : url + '/list'
      });
      if (error) return;
      parents.value = parentTree(data, props.resource === 'dept' ? 'dept' : 'menu', id);
      values.parentId = String(values.parentId ?? 0);
      if (props.resource === 'dept') {
        const leaders = await request<UserOption[]>({ url: '/system/user/optionselect', params: { deptId: id } });
        users.value = leaders.error ? [] : leaders.data;
      }
    }
    if (props.resource === 'user' || props.resource === 'post') {
      const { data, error } = await fetchDepartments(props.resource);
      if (error) return;
      departmentNodes.value = data;
    }
    form.value = values;
    visible.value = true;
  } finally {
    busy.value = false;
  }
}
function dictValue(value: Row[string]) {
  return Array.isArray(value) || value == null ? value : String(value);
}
function selectProps(field: (typeof spec.fields)[number]) {
  return {
    label: field.label,
    clearable: !field.required,
    rules: [(value: unknown) => validateField(props.resource, field, value)]
  };
}
const formRef = ref<{ validate: () => Promise<{ valid: boolean }> }>();
async function confirmForm() {
  if ((await formRef.value?.validate())?.valid) await save();
}
async function save() {
  if (busy.value) return;
  busy.value = true;
  try {
    const { url, id } = spec;
    const v = form.value;
    const payload: Row = Object.fromEntries(fields.value.map(f => [f.key, v[f.key]]));
    if (props.resource === 'user' && !payload.phoneNumber) payload.phoneNumber = null;
    if (props.resource === 'menu' && !payload.perms) payload.perms = null;
    if (editing.value) payload[id] = v[id];
    if (props.resource === 'role' && (!editing.value || mode.value === 'scope'))
      Object.assign(payload, {
        menuIds: permissionIds(tree.value, checked.value, Boolean(v.menuCheckStrictly)),
        menuCheckStrictly: v.menuCheckStrictly,
        deptCheckStrictly: v.deptCheckStrictly,
        dataScope: v.dataScope
      });
    if (props.resource === 'ossConfig') payload.status = v.status ?? 'N';
    if (props.resource === 'client' && editing.value) payload.clientId = v.clientId;
    if (props.resource === 'menu' && v.menuType === 'F')
      Object.assign(payload, { path: '', visible: '0', isFrame: 'N', isCache: 'N' });
    const response =
      mode.value === 'password'
        ? await request({ url: url + '/resetPwd', method: 'put', ...(await encodePayload(v)) })
        : mode.value === 'scope'
          ? await request({
              url: url + '/permission',
              method: 'put',
              data: {
                roleId: v.roleId,
                menuIds: payload.menuIds,
                menuCheckStrictly: v.menuCheckStrictly,
                deptCheckStrictly: v.deptCheckStrictly,
                dataScope: v.dataScope,
                deptIds:
                  v.dataScope === '2'
                    ? permissionIds(departments.value, deptIds.value, Boolean(v.deptCheckStrictly))
                    : []
              }
            })
          : await request({ url, method: editing.value ? 'put' : 'post', data: payload });
    if (!response.error) {
      visible.value = false;
      message.success('保存成功');
      emit('saved');
    }
  } finally {
    busy.value = false;
  }
}
function isReadonly(key: string) {
  return (
    (props.resource === 'data' && key === 'dictType') || (editing.value && ['userName', 'clientKey'].includes(key))
  );
}
function required(v: unknown) {
  return (Array.isArray(v) ? v.length > 0 : Boolean(String(v ?? '').trim())) || '此项必填';
}
defineExpose({ open });
</script>

<template>
  <AppDialog
    v-model="visible"
    :max-width="resource === 'menu' ? 800 : mode === 'password' ? 520 : 740"
    :loading="busy"
    :persistent="props.persistent"
    :title="
      mode === 'password'
        ? '重置密码'
        : mode === 'scope'
          ? '分配权限 · ' + form.roleName
          : (editing ? '编辑' : '新增') + spec.title
    "
    @confirm="confirmForm"
  >
    <VDefaultsProvider :defaults="editDefaults">
      <VForm
        ref="formRef"
        @submit.prevent="
          async e => {
            if ((await e).valid) await save();
          }
        "
      >
        <VTextField
          v-if="mode === 'password'"
          v-model="form.password"
          type="password"
          label="新密码"
          autocomplete="new-password"
          :rules="[required]"
        />
        <VSelect
          v-else-if="mode === 'scope'"
          v-model="form.dataScope"
          label="数据范围"
          :items="
            options({
              '1': '全部数据',
              '2': '自定义部门',
              '3': '本部门',
              '4': '本部门及以下',
              '5': '仅本人',
              '6': '本部门及以下或本人'
            })
          "
        />
        <VRow v-else>
          <VCol v-for="f in fields" :key="f.key" cols="12" :sm="f.kind === 'area' ? 12 : 6">
            <VCombobox v-if="f.kind === 'tags'" v-model="form[f.key]" :label="f.label" multiple chips closable-chips />
            <TreeSelect
              v-else-if="f.key === 'parentId'"
              v-model="form.parentId"
              :items="parents"
              v-bind="selectProps(f)"
            />
            <DeptSelect
              v-else-if="f.key === 'deptId'"
              v-model="form.deptId"
              :source="resource === 'post' ? 'post' : 'user'"
              :items="departmentNodes"
              v-bind="selectProps(f)"
              @update:model-value="changeDept"
            />
            <RoleSelect v-else-if="f.key === 'roleIds'" v-model="form.roleIds" :items="roles" v-bind="selectProps(f)" />
            <UserSelect v-else-if="f.key === 'leader'" v-model="form.leader" :items="users" v-bind="selectProps(f)" />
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
              :items="options(choices[f.key] ?? f.choices)"
            />
            <VTextarea
              v-else-if="f.kind === 'area'"
              v-model="form[f.key]"
              :label="f.label"
              :rows="f.key === 'noticeContent' ? 8 : 2"
              :rules="[value => validateField(resource, f, value)]"
            />
            <VTextField
              v-else
              v-model="form[f.key]"
              :type="f.kind === 'number' ? 'number' : f.kind === 'secret' ? 'password' : 'text'"
              :label="f.label"
              :autocomplete="f.kind === 'secret' ? 'new-password' : 'off'"
              :readonly="isReadonly(f.key)"
              :rules="[value => validateField(resource, f, value)]"
            />
          </VCol>
        </VRow>
        <div v-if="resource === 'role' && (!editing || mode === 'scope')">
          <template v-if="mode === 'scope' && form.dataScope === '2'">
            <VCheckbox v-model="form.deptCheckStrictly" label="部门权限 · 父子联动" />
            <VTreeview
              :key="'dept' + form.deptCheckStrictly"
              v-model:selected="deptIds"
              :items="departments"
              item-title="label"
              item-value="id"
              selectable
              :select-strategy="form.deptCheckStrictly ? 'classic' : 'independent'"
              density="compact"
            />
          </template>
          <VCheckbox v-model="form.menuCheckStrictly" label="菜单和按钮权限 · 父子联动" />
          <VTreeview
            :key="String(form.menuCheckStrictly)"
            v-model:selected="checked"
            :items="tree"
            item-title="label"
            item-value="id"
            selectable
            :select-strategy="form.menuCheckStrictly ? 'classic' : 'independent'"
            density="compact"
          />
        </div>
      </VForm>
    </VDefaultsProvider>
  </AppDialog>
</template>
