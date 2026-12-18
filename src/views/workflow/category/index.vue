<script setup lang="ts">
import { $t } from '@/locales/core';
import { defineListPage } from '@/views/system/modules/list-page';
import Management from '@/views/system/modules/management.vue';

const page = defineListPage({
  get title() {
    return $t('page.flowDefinition.category');
  },
  url: '/workflow/category',
  permission: 'workflow:category',
  id: 'categoryId',
  hierarchy: { parent: 'parentId', label: 'categoryName', root: '0', requireParent: true },
  batchDelete: false,
  exportable: true,
  protectedRow: row => String(row.parentId) === '0' || String(row.categoryId) === '100',
  fields: {
    parentId: {
      get label() {
        return $t('page.flowDefinition.parent');
      },
      initial: '0',
      required: true
    },
    categoryName: {
      get label() {
        return $t('page.flowDefinition.categoryName');
      },
      required: true
    },
    orderNum: {
      get label() {
        return $t('page.manage.system.order');
      },
      kind: 'number',
      initial: 0,
      required: true
    },
    createTime: {
      get label() {
        return $t('page.manage.system.created');
      },
      readonly: true
    }
  },
  search: ['categoryName'],
  columns: ['categoryName', 'orderNum', 'createTime']
});
</script>

<template>
  <Management :resource="page" />
</template>
