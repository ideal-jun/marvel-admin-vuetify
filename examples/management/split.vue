<script setup lang="ts">
import { ref, watch } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import Management from '@/views/system/modules/management.vue';
import { defineListPage } from '@/views/system/modules/list-page';
import DepartmentTree from '@/views/system/user/modules/department-tree.vue';

const narrow = useMediaQuery('(max-width: 900px)');
const collapsed = ref(narrow.value);
watch(narrow, value => {
  collapsed.value = value;
});
const tree = ref<InstanceType<typeof DepartmentTree>>();
const departmentId = ref<string | null>(null);

const page = defineListPage({
  title: '资产',
  url: '/catalog/asset',
  permission: 'catalog:asset',
  id: 'assetId',
  fields: {
    deptId: { label: '所属部门', kind: 'department', required: true },
    deptName: { label: '部门名称', readonly: true },
    assetName: { label: '资产名称', required: true },
    status: { label: '状态', dict: 'sys_normal_disable', initial: '0', required: true },
    createTime: { label: '创建时间', readonly: true }
  },
  search: ['assetName', 'status'],
  columns: ['assetName', 'deptName', 'status', 'createTime']
});
</script>

<template>
  <div class="department-list" :class="{ collapsed }">
    <DepartmentTree ref="tree" v-model:collapsed="collapsed" v-model:selected="departmentId" />
    <Management v-model:department-id="departmentId" :resource="page" @reset="tree?.clear()" />
  </div>
</template>

<style scoped>
.department-list {
  display: grid;
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  grid-template-columns: minmax(0, 240px) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 20px;
}
.department-list :deep(.panel-heading) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 12px 16px;
  font-weight: 600;
  white-space: nowrap;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
@media (min-width: 901px) {
  .department-list.collapsed {
    grid-template-columns: 52px minmax(0, 1fr);
  }
}
@media (min-width: 901px) and (prefers-reduced-motion: no-preference) {
  .department-list {
    transition: grid-template-columns 220ms ease-in-out;
  }
}
@media (max-width: 900px) {
  .department-list {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    gap: 12px;
  }
}
</style>
