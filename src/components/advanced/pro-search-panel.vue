<script setup lang="ts" generic="T extends object">
import { ref, toRaw, watch } from 'vue';
import { useDisplay } from 'vuetify';
import { jsonClone } from '@sa/utils';
import { $t } from '@/locales';

const props = defineProps<{
  collapsed?: boolean;
  disabled?: boolean;
  activeCount?: number;
}>();
const model = defineModel<T>('model', { required: true });
const emit = defineEmits<{ search: []; reset: [] }>();
const initial = jsonClone(toRaw(model.value));
const { mdAndUp } = useDisplay();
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
        <VForm class="search-form flex flex-col gap-4" @submit.prevent="submit">
          <div class="search-fields"><slot /></div>
          <div class="flex flex-wrap items-center justify-end gap-2">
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

<style scoped>
.search-form {
  container-type: inline-size;
}
.search-fields {
  display: grid;
  grid-template-columns: repeat(var(--columns, 1), minmax(0, 1fr));
  gap: 8px;
}
.search-fields :slotted(.v-col) {
  min-width: 0;
  padding: 0;
}
.search-fields :slotted(.search-full) {
  grid-column: 1 / -1;
}
@container (min-width: 352px) {
  .search-fields {
    --columns: 2;
  }
  .search-fields :slotted(.search-range) {
    grid-column: span var(--range-span, 2);
    max-width: 300px;
  }
}
@container (min-width: 532px) {
  .search-fields {
    --columns: 3;
  }
}
@container (min-width: 712px) {
  .search-fields {
    --columns: 4;
  }
  .search-fields:has(.search-range:nth-child(3)) {
    grid-template-columns: repeat(2, minmax(0, 1fr)) 300px;
    --range-span: 1;
  }
}
@container (min-width: 892px) {
  .search-fields:has(.search-range:nth-child(4)) {
    grid-template-columns: repeat(3, minmax(0, 1fr)) 300px;
    --range-span: 1;
  }
}
/* 四个普通字段加日期共占六格，放不下一行时分成两排。 */
@container (min-width: 532px) and (width < 960px) {
  .search-fields:has(.search-range:nth-child(5)) {
    --columns: 3;
  }
}
@container (min-width: 960px) {
  .search-fields:has(.search-range:nth-child(5)) {
    grid-template-columns: repeat(4, minmax(0, 1fr)) 300px;
    --range-span: 1;
  }
}
@container (min-width: 1252px) {
  .search-fields:has(.search-range:nth-child(6)) {
    grid-template-columns: repeat(5, minmax(0, 1fr)) 300px;
    --range-span: 1;
  }
}
</style>
