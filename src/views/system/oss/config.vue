<script setup lang="ts">
import OssConfigEditor from './modules/oss-config-editor.vue';
import Management from '@/views/system/modules/management.vue';
</script>

<template><Management resource="ossConfig" :editor-component="OssConfigEditor" /></template>
