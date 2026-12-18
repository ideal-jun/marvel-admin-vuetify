<script setup lang="ts">
import { defineListPage } from '@/views/system/modules/list-page';
import Management from '@/views/system/modules/management.vue';

const page = defineListPage({
  title: '流程分类',
  url: '/workflow/category',
  permission: 'workflow:category',
  id: 'categoryId',
  hierarchy: { parent: 'parentId', label: 'categoryName', root: '0', requireParent: true },
  batchDelete: false,
  exportable: true,
  protectedRow: row => String(row.parentId) === '0' || String(row.categoryId) === '100',
  fields: {
    parentId: { label: '上级分类', initial: '0', required: true },
    categoryName: { label: '分类名称', required: true },
    orderNum: { label: '排序', kind: 'number', initial: 0, required: true },
    createTime: { label: '创建时间', readonly: true }
  },
  search: ['categoryName'],
  columns: ['categoryName', 'orderNum', 'createTime']
});
</script>

<template>
  <Management :resource="page" />
</template>
