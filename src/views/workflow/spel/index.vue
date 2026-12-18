<script setup lang="ts">
import { $t } from '@/locales/core';
import { defineListPage } from '@/views/system/modules/list-page';
import Management from '@/views/system/modules/management.vue';

const page = defineListPage({
  get title() {
    return $t('page.flowDefinition.spel');
  },
  url: '/workflow/spel',
  permission: 'workflow:spel',
  id: 'id',
  fields: {
    componentName: {
      get label() {
        return $t('page.flowDefinition.component');
      }
    },
    methodName: {
      get label() {
        return $t('page.flowDefinition.method');
      }
    },
    methodParams: {
      get label() {
        return $t('page.flowDefinition.params');
      }
    },
    status: {
      get label() {
        return $t('page.manage.system.status');
      },
      kind: 'select',
      get choices() {
        return { '0': $t('page.manage.system.normal'), '1': $t('page.manage.system.disabled') };
      },
      initial: '0',
      required: true
    },
    viewSpel: {
      get label() {
        return $t('page.flowDefinition.expression');
      },
      kind: 'area',
      required: true
    },
    remark: {
      get label() {
        return $t('common.remark');
      },
      kind: 'area'
    },
    createTime: {
      get label() {
        return $t('page.manage.system.created');
      },
      readonly: true
    }
  },
  search: ['componentName', 'methodName', 'status', 'remark'],
  columns: ['viewSpel', 'remark', 'componentName', 'methodName', 'methodParams', 'status', 'createTime']
});
</script>

<template>
  <Management :resource="page" />
</template>
