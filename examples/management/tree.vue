<script setup lang="ts">
import Management from '@/views/system/modules/management.vue';
import { defineListPage } from '@/views/system/modules/list-page';

const page = defineListPage({
  title: '分类',
  url: '/catalog/category',
  permission: 'catalog:category',
  id: 'categoryId',
  hierarchy: { parent: 'parentId', label: 'categoryName', root: '0' },
  batchDelete: false,
  fields: {
    parentId: { label: '上级分类', required: true, initial: '0' },
    categoryName: { label: '分类名称', required: true },
    orderNum: { label: '显示顺序', kind: 'number', initial: 0, required: true },
    createTime: { label: '创建时间', readonly: true }
  },
  search: ['categoryName'],
  columns: ['categoryName', 'orderNum', 'createTime']
});
</script>

<template><Management :resource="page" /></template>
