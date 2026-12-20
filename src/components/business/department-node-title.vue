<script setup lang="ts">
import { $t } from '@/locales';

defineProps<{ label: string; category?: string | null }>();
</script>

<template>
  <span class="flex items-center gap-1.5" :title="label">
    <VIcon
      v-if="category === 'company'"
      icon="mdi-office-building-outline"
      size="18"
      color="primary"
      :aria-label="$t('page.manage.system.company')"
    />
    <VIcon
      v-else-if="category === 'dept'"
      icon="mdi-account-group-outline"
      size="18"
      class="text-medium-emphasis"
      :aria-label="$t('page.manage.system.dept')"
    />
    <span class="truncate">{{ label }}</span>
  </span>
</template>
