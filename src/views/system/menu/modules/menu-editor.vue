<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref } from 'vue';
import { fetchMenu, saveMenu, fetchMenuParents } from '@/service/api/system/menu';
import EditorDialog from '../../modules/editor-dialog.vue';
import { useEditor, editorFields, fillForm } from '../../modules/use-editor';
import { parentTree } from '../../modules/parent-tree';
import type { MenuForm } from '@/service/api/system/menu-params';
const parents = ref<Api.SystemManage.DepartmentNode[]>([]);

defineProps<{ persistent?: boolean }>();
const emit = defineEmits<{ saved: [] }>();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
const { field, choices, options } = editorFields<MenuForm>('menu');
const form = ref<MenuForm>();
function open(id?: string, defaults: { parentId?: string; menuType?: 'C' | 'F' } = {}) {
  return prepare(async () => {
    const detail = id ? await fetchMenu(id) : null;
    if (detail?.error) return false;
    form.value = fillForm<MenuForm>(
      {
        menuId: id,
        parentId: '0',
        menuType: 'C',
        menuName: '',
        orderNum: 0,
        path: '',
        component: '',
        perms: '',
        icon: '',
        queryParam: '',
        activeMenu: '',
        isFrame: 'N',
        isCache: 'Y',
        visible: '0',
        status: '0',
        ext: '',
        remark: ''
      },
      detail?.data
    );
    const nodes = await fetchMenuParents();
    if (nodes.error) return false;
    parents.value = parentTree(nodes.data, 'menu', id);
    if (!id) {
      form.value.parentId = defaults.parentId ?? '0';
      form.value.menuType = defaults.menuType ?? 'C';
    }
    form.value.parentId = String(form.value.parentId ?? '0');

    return true;
  });
}
function save() {
  const values = form.value;
  if (values) return submit(() => saveMenu(values));
}
defineExpose({ open });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :loading="busy"
    :persistent="persistent"
    :max-width="800"
    :title="$t(form?.menuId ? 'page.manage.menu.editMenu' : 'page.manage.menu.addMenu')"
    @submit="save"
  >
    <VRow v-if="form">
      <VCol cols="12" sm="6"><TreeSelect v-model="form.parentId" v-bind="field('parentId')" :items="parents" /></VCol>
      <VCol cols="12" sm="6">
        <VAutocomplete v-model="form.menuType" v-bind="field('menuType')" :items="options('menuType')" />
      </VCol>
      <VCol cols="12" sm="6"><VTextField v-model="form.menuName" v-bind="field('menuName')" autocomplete="off" /></VCol>
      <VCol cols="12" sm="6">
        <VTextField v-model="form.orderNum" v-bind="field('orderNum')" autocomplete="off" type="number" />
      </VCol>
      <VCol v-if="form.menuType !== 'F'" cols="12" sm="6">
        <VTextField v-model="form.path" v-bind="field('path')" autocomplete="off" />
      </VCol>
      <VCol v-if="form.menuType === 'C'" cols="12" sm="6">
        <VTextField v-model="form.component" v-bind="field('component')" autocomplete="off" />
      </VCol>
      <VCol v-if="form.menuType !== 'M'" cols="12" sm="6">
        <VTextField v-model="form.perms" v-bind="field('perms')" autocomplete="off" />
      </VCol>
      <VCol v-if="form.menuType !== 'F'" cols="12" sm="6">
        <VTextField v-model="form.icon" v-bind="field('icon')" autocomplete="off" />
      </VCol>
      <VCol v-if="form.menuType === 'C'" cols="12" sm="6">
        <VTextField v-model="form.queryParam" v-bind="field('queryParam')" autocomplete="off" />
      </VCol>
      <VCol v-if="form.menuType === 'C'" cols="12" sm="6">
        <VTextField v-model="form.activeMenu" v-bind="field('activeMenu')" autocomplete="off" />
      </VCol>
      <VCol v-if="form.menuType !== 'F'" cols="12" sm="6">
        <DictSelect
          v-model="form.isFrame"
          v-bind="field('isFrame')"
          type="sys_yes_no"
          searchable
          :fallback="choices('isFrame')"
        />
      </VCol>
      <VCol v-if="form.menuType === 'C'" cols="12" sm="6">
        <DictSelect
          v-model="form.isCache"
          v-bind="field('isCache')"
          type="sys_yes_no"
          searchable
          :fallback="choices('isCache')"
        />
      </VCol>
      <VCol v-if="form.menuType !== 'F'" cols="12" sm="6">
        <DictSelect
          v-model="form.visible"
          v-bind="field('visible')"
          type="sys_show_hide"
          searchable
          :fallback="choices('visible')"
        />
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
      <VCol v-if="form.menuType !== 'F'" cols="12" sm="6">
        <VTextField v-model="form.ext" v-bind="field('ext')" autocomplete="off" />
      </VCol>
      <VCol cols="12"><VTextarea v-model="form.remark" v-bind="field('remark')" :rows="2" /></VCol>
    </VRow>
  </EditorDialog>
</template>
