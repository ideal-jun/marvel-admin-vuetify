<script setup lang="ts" generic="T extends object">
import { searchDefaults } from '@/theme/form-defaults';
import { useMediaQuery } from '@vueuse/core';
import { computed, ref, toRaw, watch } from 'vue';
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
const shortScreen = useMediaQuery('(max-height: 620px)');
const compact = computed(() => !mdAndUp.value || shortScreen.value);
const opened = ref<string[]>([]);

watch(
  compact,
  collapsed => {
    opened.value = !collapsed && !props.collapsed ? ['search'] : [];
  },
  { immediate: true }
);

function submit() {
  if (props.disabled) return;
  emit('search');
  if (compact.value) opened.value = [];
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
        <span class="text-section-title font-semibold">
          {{ $t('common.search') }}
        </span>
        <VChip v-if="activeCount" class="ms-2" color="primary" size="x-small">
          {{ $t('common.activeFilters', { count: activeCount }) }}
        </VChip>
      </VExpansionPanelTitle>
      <VExpansionPanelText>
        <VForm class="search-form" @submit.prevent="submit">
          <VDefaultsProvider :defaults="searchDefaults">
            <div class="search-fields">
              <slot />
              <div class="search-tail">
                <slot name="range" />
                <div class="search-actions flex flex-wrap items-center justify-end gap-2">
                  <VBtn type="button" variant="tonal" prepend-icon="mdi-refresh" @click="reset">
                    {{ $t('common.reset') }}
                  </VBtn>
                  <VBtn :disabled="disabled" type="submit" color="primary" variant="flat" prepend-icon="mdi-magnify">
                    {{ $t('common.search') }}
                  </VBtn>
                </div>
              </div>
            </div>
            <slot name="feedback" />
          </VDefaultsProvider>
        </VForm>
      </VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
</template>

<style scoped lang="scss">
.search-form {
  container-type: inline-size;
}
.search-fields,
.search-tail {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 16px;
}
.search-fields :slotted(.v-col) {
  flex: 0 1 var(--field-width, 184px);
  min-width: 0;
  padding: 0;
}
.search-fields :slotted(.search-range) {
  flex-basis: auto;
  width: 280px;
}
.search-tail {
  flex: 0 0 max-content;
  max-width: 100%;
}
.search-actions {
  align-self: center;
}

@container (800px <= width < 1000px) {
  .search-fields {
    --field-width: 172px;
  }
}
@container (600px <= width < 800px) {
  .search-fields {
    --field-width: 156px;
  }
}
/* 窄面板按可用空间排两列或单列，日期范围单独留足宽度。 */
@container (width < 600px) {
  .search-fields {
    gap: 12px;
  }
  .search-tail {
    display: contents;
  }
  .search-fields :slotted(.v-col) {
    flex-basis: calc(50% - 6px);
  }
}
@container (width < 540px) {
  .search-fields :slotted(.search-range) {
    flex-basis: 100%;
  }
}
@container (width < 380px) {
  .search-fields :slotted(.v-col) {
    flex-basis: 100%;
  }
}
</style>
