<script setup lang="ts">
import RoleEditor from './modules/role-editor.vue';
import Management from '@/views/system/modules/management.vue';
</script>

<template><Management resource="role" :editor-component="RoleEditor" /></template>
