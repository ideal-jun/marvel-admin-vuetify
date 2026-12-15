<script setup lang="ts" generic="T extends object">
import { ref, toRaw, watch } from 'vue';
import { useDisplay } from 'vuetify';
import { jsonClone } from '@sa/utils';
import { $t } from '@/locales';

const model = defineModel<T>('model', { required: true });
const emit = defineEmits<{ search: [] }>();
const initial = jsonClone(toRaw(model.value));
const { mdAndUp } = useDisplay();
const opened = ref<string[]>([]);

watch(
  mdAndUp,
  desktop => {
    opened.value = desktop ? ['search'] : [];
  },
  { immediate: true }
);

function reset() {
  model.value = jsonClone(initial);
}
</script>

<template>
  <VExpansionPanels v-model="opened" multiple static :hover="false" flat>
    <VExpansionPanel value="search" :title="$t('common.search')" class="shadow-sm">
      <VExpansionPanelText>
        <VForm class="flex flex-col gap-4" @submit.prevent="emit('search')">
          <VRow density="compact">
            <slot />
          </VRow>
          <div class="flex justify-end gap-2">
            <VBtn
              type="button"
              variant="outlined"
              color="warning"
              class="opacity-80"
              prepend-icon="mdi-refresh"
              @click="reset"
            >
              {{ $t('common.reset') }}
            </VBtn>
            <VBtn type="submit" color="primary" variant="flat" prepend-icon="mdi-magnify">
              {{ $t('common.search') }}
            </VBtn>
          </div>
        </VForm>
      </VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
</template>
