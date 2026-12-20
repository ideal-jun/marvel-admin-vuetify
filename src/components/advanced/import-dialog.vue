<script setup lang="ts">
import { $t } from '@/locales';
import { ref, watch } from 'vue';
import { message } from '@/utils/ui';

const props = defineProps<{
  title: string;
  hint?: string;
  submit: (file: File, updateSupport: boolean) => Promise<{ error: unknown }>;
  updateLabel?: string;
}>();
const emit = defineEmits<{ imported: []; template: [] }>();
const visible = defineModel<boolean>({ default: false });
const file = ref<File>();
const sending = ref(false);
const updating = ref(false);
watch(visible, open => {
  if (open) {
    file.value = undefined;
    updating.value = false;
  }
});
async function submitFile() {
  if (!file.value || sending.value) return;
  sending.value = true;
  try {
    const { error } = await props.submit(file.value, updating.value);
    if (error) return;
    message.success($t('common.imported'));
    visible.value = false;
    emit('imported');
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <VDialog v-model="visible" max-width="480" :persistent="sending">
    <VCard :title="title">
      <VCardText>
        <p v-if="hint" class="mb-4 text-body-medium text-medium-emphasis">{{ hint }}</p>
        <VFileInput v-model="file" :disabled="sending" accept=".xls,.xlsx" :label="$t('common.chooseExcel')" />
        <VCheckbox v-if="updateLabel" v-model="updating" :disabled="sending" :label="updateLabel" hide-details />
        <VBtn variant="text" color="primary" @click="emit('template')">{{ $t('common.templateDownload') }}</VBtn>
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn :disabled="sending" @click="visible = false">{{ $t('common.cancel') }}</VBtn>
        <VBtn color="primary" :disabled="!file" :loading="sending" @click="submitFile">
          {{ $t('common.confirmImport') }}
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>
