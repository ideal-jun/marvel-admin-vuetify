<script setup lang="ts">
import { $t } from '@/locales';

defineOptions({
  name: 'CreativityBanner'
});
</script>

<template>
  <VCard flat class="card-wrapper h-full">
    <VCardItem>
      <VCardTitle>{{ $t('page.home.creativity') }}</VCardTitle>
    </VCardItem>
    <VCardText class="h-full flex-center">
      <SvgIcon local-icon="banner" class="text-400px text-primary sm:text-320px" />
    </VCardText>
  </VCard>
</template>

<style scoped></style>
