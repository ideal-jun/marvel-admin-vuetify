<script setup lang="ts">
import { $t } from '@/locales/core';
import { computed, ref } from 'vue';
import { useDepartmentCategories } from '@/hooks/business/department-tree';
import {
  fetchRole,
  fetchRoleMenus,
  fetchRoleDepartments,
  saveRole,
  saveRolePermissions,
  type RoleForm
} from '@/service/api/system/role';
import { permissionIds } from '../../modules/permissions';
import EditorDialog from '../../modules/editor-dialog.vue';
import { useEditor, editorFields } from '../../modules/use-editor';

type Node = Api.SystemManage.DepartmentNode;
defineProps<{ persistent?: boolean }>();
const emit = defineEmits<{ saved: [] }>();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
const { field, choices } = editorFields<RoleForm>('role');
const form = ref<RoleForm>();
const scope = ref(false);
const dataScope = ref('1');
const menuLinked = ref(true),
  deptLinked = ref(true);
const tree = ref<Node[]>([]),
  departments = ref<Node[]>([]);
const departmentCategory = useDepartmentCategories(() => departments.value);
const checked = ref<string[]>([]),
  deptIds = ref<string[]>([]);
const scopes = computed(() =>
  [
    $t('page.manage.system.all'),
    $t('page.manage.system.selectedDepts'),
    $t('page.manage.system.ownDept'),
    $t('page.manage.system.subDepts'),
    $t('page.manage.system.self'),
    $t('page.manage.system.subDeptsSelf')
  ].map((title, i) => ({
    title,
    value: String(i + 1)
  }))
);
function open(id?: string, permissions = false) {
  return prepare(async () => {
    scope.value = permissions;
    const detail = id ? await fetchRole(id) : null;
    if (detail?.error) return false;
    const role = detail?.data;
    form.value = {
      roleId: id,
      roleName: role?.roleName ?? '',
      roleKey: role?.roleKey ?? '',
      roleSort: role?.roleSort ?? 0,
      status: role?.status ?? '0',
      remark: role?.remark ?? ''
    };
    if (id && !permissions) return true;
    menuLinked.value = role?.menuCheckStrictly ?? true;
    deptLinked.value = role?.deptCheckStrictly ?? true;
    dataScope.value = role?.dataScope ?? '1';
    if (id) {
      const dept = await fetchRoleDepartments(id);
      if (dept.error) return false;
      departments.value = dept.data.depts;
      deptIds.value = dept.data.checkedKeys.map(String);
    }
    const { data, error } = await fetchRoleMenus(id);
    if (error) return false;
    tree.value = Array.isArray(data) ? data : data.menus;
    checked.value = Array.isArray(data) ? [] : data.checkedKeys.map(String);
    return true;
  });
}
function save() {
  const role = form.value;
  if (!role) return;
  return submit(() => {
    if (role.roleId && !scope.value) return saveRole(role);
    const permissions = {
      dataScope: dataScope.value,
      menuCheckStrictly: menuLinked.value,
      deptCheckStrictly: deptLinked.value,
      menuIds: permissionIds(tree.value, checked.value, menuLinked.value)
    };
    if (!role.roleId) return saveRole({ ...role, ...permissions });
    return saveRolePermissions({
      ...permissions,
      roleId: role.roleId,
      deptIds: dataScope.value === '2' ? permissionIds(departments.value, deptIds.value, deptLinked.value) : []
    });
  });
}
defineExpose({ open: (id?: string) => open(id), openScope: (id: string) => open(id, true) });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :loading="busy"
    :persistent="persistent"
    :title="
      scope
        ? $t('page.manage.system.assignScope') + ' · ' + form?.roleName
        : $t(form?.roleId ? 'page.manage.role.editRole' : 'page.manage.role.addRole')
    "
    @submit="save"
  >
    <VSelect v-if="scope" v-model="dataScope" :label="$t('page.manage.system.scope')" :items="scopes" />
    <VRow v-else-if="form">
      <VCol cols="12" sm="6"><VTextField v-model="form.roleName" v-bind="field('roleName')" autocomplete="off" /></VCol>
      <VCol cols="12" sm="6"><VTextField v-model="form.roleKey" v-bind="field('roleKey')" autocomplete="off" /></VCol>
      <VCol cols="12" sm="6">
        <VTextField v-model="form.roleSort" v-bind="field('roleSort')" type="number" autocomplete="off" />
      </VCol>
      <VCol cols="12" sm="6">
        <DictSelect
          v-model="form.status"
          v-bind="field('status')"
          type="sys_normal_disable"
          searchable
          :fallback="choices('status')"
        />
      </VCol>
      <VCol cols="12"><VTextarea v-model="form.remark" v-bind="field('remark')" :rows="2" /></VCol>
    </VRow>
    <div v-if="!form?.roleId || scope">
      <template v-if="scope && dataScope === '2'">
        <div class="mt-4 flex flex-wrap items-center justify-between gap-x-4 border-t pt-2">
          <span class="text-body-medium font-medium">{{ $t('page.manage.system.linkDept') }}</span>
          <VCheckbox
            v-model="deptLinked"
            class="grow-0"
            density="compact"
            :label="$t('page.manage.system.linkPermissions')"
          />
        </div>
        <VTreeview
          :key="'dept' + deptLinked"
          v-model:selected="deptIds"
          :items="departments"
          item-title="label"
          item-value="id"
          selectable
          :select-strategy="deptLinked ? 'classic' : 'independent'"
          density="compact"
        >
          <template #title="{ item }">
            <DepartmentNodeTitle :label="item.label" :category="departmentCategory(item)" />
          </template>
        </VTreeview>
      </template>
      <div class="mt-4 flex flex-wrap items-center justify-between gap-x-4 border-t pt-2">
        <span class="text-body-medium font-medium">{{ $t('page.manage.system.linkMenu') }}</span>
        <VCheckbox
          v-model="menuLinked"
          class="grow-0"
          density="compact"
          :label="$t('page.manage.system.linkPermissions')"
        />
      </div>
      <VTreeview
        :key="String(menuLinked)"
        v-model:selected="checked"
        :items="tree"
        item-title="label"
        item-value="id"
        selectable
        :select-strategy="menuLinked ? 'classic' : 'independent'"
        density="compact"
      />
    </div>
  </EditorDialog>
</template>
