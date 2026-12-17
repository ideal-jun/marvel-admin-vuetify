<script setup lang="ts">
import NoticeEditor from './modules/notice-editor.vue';
import Management from '@/views/system/modules/management.vue';
</script>

<template><Management resource="notice" :editor-component="NoticeEditor" /></template>
