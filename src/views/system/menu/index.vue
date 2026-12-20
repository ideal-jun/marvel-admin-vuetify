<script setup lang="ts">
import MenuEditor from './modules/menu-editor.vue';
import Management from '@/views/system/modules/management.vue';
import { $t } from '@/locales';
import type { Row } from '../modules/resources';

function childAction(row: Row) {
  if (row.menuType === 'F') return undefined;
  const button = row.menuType === 'C';
  return {
    label: $t(button ? 'page.manage.system.addButton' : 'page.manage.menu.addChildMenu'),
    defaults: { menuType: button ? 'F' : 'C' }
  };
}
</script>

<template><Management resource="menu" :child-action="childAction" :editor-component="MenuEditor" /></template>
