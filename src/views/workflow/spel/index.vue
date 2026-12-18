<script setup lang="ts">
import { defineListPage } from '@/views/system/modules/list-page';
import Management from '@/views/system/modules/management.vue';

const page = defineListPage({
  title: '流程表达式',
  url: '/workflow/spel',
  permission: 'workflow:spel',
  id: 'id',
  fields: {
    componentName: { label: '组件名称' },
    methodName: { label: '方法名称' },
    methodParams: { label: '方法参数' },
    status: { label: '状态', kind: 'select', choices: { '0': '正常', '1': '停用' }, initial: '0', required: true },
    viewSpel: { label: '表达式', kind: 'area', required: true },
    remark: { label: '备注', kind: 'area' },
    createTime: { label: '创建时间', readonly: true }
  },
  search: ['componentName', 'methodName', 'status', 'remark'],
  columns: ['viewSpel', 'remark', 'componentName', 'methodName', 'methodParams', 'status', 'createTime']
});
</script>

<template>
  <Management :resource="page" />
</template>
