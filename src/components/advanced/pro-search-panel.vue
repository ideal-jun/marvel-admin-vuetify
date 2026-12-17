<script setup lang="ts" generic="T extends object">
import { ref, toRaw, watch } from 'vue';
import { useDisplay } from 'vuetify';
import { jsonClone } from '@sa/utils';
import { $t } from '@/locales';

const props = defineProps<{
  collapsed?: boolean;
  disabled?: boolean;
  activeCount?: number;
  extraCount?: number;
  more?: boolean;
}>();
const model = defineModel<T>('model', { required: true });
const emit = defineEmits<{ search: []; reset: [] }>();
const initial = jsonClone(toRaw(model.value));
const { mdAndUp } = useDisplay();
const expanded = ref(false);
const opened = ref<string[]>([]);

watch(
  mdAndUp,
  desktop => {
    opened.value = desktop && !props.collapsed ? ['search'] : [];
  },
  { immediate: true }
);

function submit() {
  if (props.disabled) return;
  emit('search');
  if (!mdAndUp.value) opened.value = [];
}
function reset() {
  model.value = jsonClone(initial);
  emit('reset');
}
</script>

<template>
  <VExpansionPanels v-model="opened" multiple static :hover="false" flat>
    <VExpansionPanel value="search" class="shadow-sm">
      <VExpansionPanelTitle>
        {{ $t('common.search') }}
        <VChip v-if="activeCount" class="ms-2" color="primary" size="x-small">
          {{ $t('common.activeFilters', { count: activeCount }) }}
        </VChip>
      </VExpansionPanelTitle>
      <VExpansionPanelText>
        <VForm class="flex flex-col gap-4" @submit.prevent="submit">
          <VRow density="compact">
            <slot :expanded="expanded" />
          </VRow>
          <div class="flex flex-wrap items-center justify-end gap-2">
            <VBtn
              v-if="more"
              type="button"
              class="me-auto"
              color="primary"
              variant="text"
              slim
              :aria-expanded="expanded"
              :append-icon="expanded ? 'mdi-chevron-up' : 'mdi-chevron-down'"
              @click="expanded = !expanded"
            >
              {{ $t(expanded ? 'common.fewerFilters' : 'common.moreFilters') }}
              <span v-if="!expanded && extraCount">（{{ extraCount }}）</span>
            </VBtn>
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
            <VBtn :disabled="disabled" type="submit" color="primary" variant="flat" prepend-icon="mdi-magnify">
              {{ $t('common.search') }}
            </VBtn>
          </div>
        </VForm>
      </VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
</template>
