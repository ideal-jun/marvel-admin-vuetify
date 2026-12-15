<script setup lang="ts">
import { useThemeStore } from '@/store/modules/theme';

const themeStore = useThemeStore();
</script>

<template>
  <img class="app-logo" :src="themeStore.logoUrl" alt="" />
</template>
