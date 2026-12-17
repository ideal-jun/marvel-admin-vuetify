<script setup lang="ts">
import Management from '@/views/system/modules/management.vue';
import { defineListPage } from '@/views/system/modules/list-page';

const page = defineListPage({
  title: '商品',
  url: '/catalog/product',
  permission: 'catalog:product',
  id: 'productId',
  fields: {
    productName: { label: '商品名称', required: true },
    status: {
      label: '状态',
      dict: 'sys_normal_disable',
      choices: { '0': '正常', '1': '停用' },
      initial: '0',
      required: true
    },
    remark: { label: '备注', kind: 'area' },
    createTime: { label: '创建时间', readonly: true }
  },
  search: ['productName', 'status'],
  dateLabel: '创建时间',
  columns: ['productName', 'status', 'remark', 'createTime']
});
</script>

<template><Management :resource="page" /></template>
