<script setup lang="ts">
import { ref } from 'vue';
import { $t } from '@/locales/core';
import NoticeRichText from './notice-rich-text.vue';

defineProps<{ required?: boolean; label: string; rules: ((value: unknown) => boolean | string)[] }>();
const content = defineModel<string>({ required: true });
const uploading = defineModel<boolean>('uploading');
const count = ref(0);
</script>

<template>
  <VInput :model-value="content" :rules="rules" :label="label">
    <template #default="{ isValid }">
      <section class="composer" :class="{ invalid: isValid.value === false }" :aria-label="label">
        <header class="flex items-center justify-between px-3 py-2">
          <strong class="text-body-2 font-weight-medium">
            {{ label }}
            <span v-if="required" class="text-error" aria-hidden="true">*</span>
          </strong>
          <span class="text-caption text-medium-emphasis">{{ $t('page.manage.system.noticeCount', { count }) }}</span>
        </header>
        <NoticeRichText v-model="content" v-model:uploading="uploading" :label="label" @count="count = $event" />
      </section>
    </template>
  </VInput>
</template>

<style scoped>
.composer {
  width: 100%;
  min-width: 0;
  overflow: hidden;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.35);
  border-radius: 6px;
  --line: 1px solid rgba(var(--v-theme-on-surface), 0.12);
}

.composer:focus-within {
  border-color: rgb(var(--v-theme-primary));
}

.composer.invalid {
  border-color: rgb(var(--v-theme-error));
}

header {
  background: rgba(var(--v-theme-on-surface), 0.035);
  border-bottom: var(--line);
}
</style>
