<script setup lang="ts" generic="T extends object">
import { searchDefaults } from '@/theme/form-defaults';
import { ref, toRaw, watch } from 'vue';
import { useDisplay } from 'vuetify';
import { jsonClone } from '@marvel/utils';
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
          <VDefaultsProvider :defaults="searchDefaults">
            <div class="search-fields"><slot /></div>
          </VDefaultsProvider>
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

<style scoped lang="scss">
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
}

/* 普通字段数量和日期能同行显示的最小容器宽度，保持各列表原来的换行位置。 */
@each $fields, $width in (2: 712px, 3: 892px, 4: 960px, 5: 1252px) {
  @container (min-width: #{$width}) {
    .search-fields:has(.search-range:nth-child(#{$fields + 1})) {
      grid-template-columns: repeat($fields, minmax(0, 1fr)) 300px;
      --range-span: 1;
    }
  }
}

/* 四个普通字段加日期共占六格，放不下一行时分成两排。 */
@container (min-width: 532px) and (width < 960px) {
  .search-fields:has(.search-range:nth-child(5)) {
    --columns: 3;
  }
}
</style>
