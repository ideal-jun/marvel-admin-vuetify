<script setup lang="ts">
import { ref } from 'vue';
import { editDefaults } from '@/theme/form-defaults';

withDefaults(
  defineProps<{ title: string; loading: boolean; persistent?: boolean; confirmText?: string; maxWidth?: number }>(),
  {
    maxWidth: 740,
    confirmText: undefined
  }
);
const visible = defineModel<boolean>({ required: true });
const emit = defineEmits<{ submit: [] }>();
const form = ref<{ validate: () => Promise<{ valid: boolean }> }>();
async function confirm() {
  if ((await form.value?.validate())?.valid) emit('submit');
}
</script>

<template>
  <AppDialog
    v-model="visible"
    :max-width="maxWidth"
    :loading="loading"
    :persistent="persistent"
    :title="title"
    :confirm-text="confirmText"
    @confirm="confirm"
  >
    <VDefaultsProvider :defaults="editDefaults">
      <VForm
        ref="form"
        @submit.prevent="
          async event => {
            if ((await event).valid) emit('submit');
          }
        "
      >
        <slot />
      </VForm>
    </VDefaultsProvider>
  </AppDialog>
</template>

<style scoped>
:deep(.v-input:has(input[required], textarea[required]) .v-field-label::after),
:deep(.v-input[required] .v-field-label::after) {
  content: ' *';
  color: rgb(var(--v-theme-error));
}
</style>
