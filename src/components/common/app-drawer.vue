<script setup lang="ts">
import { useId } from 'vue';
import { $t } from '@/locales';

const props = withDefaults(
  defineProps<{
    title: string;
    width?: number | string;
    persistent?: boolean;
    loading?: boolean;
    confirmDisabled?: boolean;
    showFooter?: boolean;
  }>(),
  { width: 520, showFooter: true }
);
const visible = defineModel<boolean>({ default: false });
const emit = defineEmits<{ cancel: []; confirm: [] }>();
const titleId = useId();
function cancel() {
  if (props.loading) return;
  visible.value = false;
  emit('cancel');
}
</script>

<template>
  <VDialog
    v-model="visible"
    scrollable
    :persistent="persistent || loading"
    :max-width="width"
    :content-props="{
      'aria-labelledby': titleId,
      style: { margin: 0, insetInlineEnd: 0, height: '100%', maxHeight: '100%', width: '100%' }
    }"
    transition="slide-x-reverse-transition"
    @update:model-value="
      open => {
        if (!open) emit('cancel');
      }
    "
  >
    <VCard :rounded="0" :aria-busy="loading">
      <VCardItem>
        <VCardTitle :id="titleId">{{ title }}</VCardTitle>
        <template #append>
          <slot name="headerActions" />
          <VBtn
            :disabled="loading"
            variant="text"
            size="small"
            icon="mdi-close"
            :aria-label="$t('common.close')"
            @click="cancel"
          />
        </template>
      </VCardItem>
      <VDivider />
      <VCardText class="overflow-y-auto min-h-0"><slot /></VCardText>
      <template v-if="showFooter">
        <VDivider />
        <VCardActions>
          <slot name="footer" :cancel="cancel">
            <VBtn :disabled="loading" @click="cancel">{{ $t('common.cancel') }}</VBtn>
            <VBtn
              color="primary"
              variant="flat"
              :disabled="confirmDisabled"
              :loading="loading"
              @click="emit('confirm')"
            >
              {{ $t('common.confirm') }}
            </VBtn>
          </slot>
        </VCardActions>
      </template>
    </VCard>
  </VDialog>
</template>
