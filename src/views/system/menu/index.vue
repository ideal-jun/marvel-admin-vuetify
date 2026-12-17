<script setup lang="ts">
import MenuEditor from './modules/menu-editor.vue';
import Management from '@/views/system/modules/management.vue';
</script>

<template><Management resource="menu" :editor-component="MenuEditor" /></template>
