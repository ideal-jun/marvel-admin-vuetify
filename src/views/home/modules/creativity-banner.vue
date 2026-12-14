<script setup lang="ts">
import { $t } from '@/locales';

defineOptions({
  name: 'CreativityBanner'
});
</script>

<template>
  <VCard class="h-full flex flex-col shadow-sm">
    <VCardItem>
      <VCardTitle>{{ $t('page.home.creativity') }}</VCardTitle>
    </VCardItem>
    <VCardText class="flex-center">
      <SvgIcon local-icon="banner" class="w-full max-w-320px h-auto aspect-square text-primary" />
    </VCardText>
  </VCard>
</template>

<style scoped></style>
