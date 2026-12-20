<script setup lang="ts">
import { $t } from '@/locales';

defineProps<{ count: number }>();
</script>

<template>
  <span v-if="count > 0" class="unread-badge bg-error">
    <span aria-hidden="true">{{ count > 99 ? '99+' : count }}</span>
    <span class="sr-only">{{ $t('page.inbox.unread') }} {{ count }}</span>
  </span>
</template>

<style scoped>
.unread-badge {
  display: inline-flex;
  justify-content: center;
  min-width: 16px;
  margin-inline-start: 5px;
  padding-inline: 4px;
  border-radius: 9px;
  font-size: var(--app-font-size-badge);
  font-weight: 600;
  line-height: 16px;
  letter-spacing: normal;
}
</style>
