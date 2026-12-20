<script setup lang="ts">
import { ref, computed } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import { $t } from '@/locales';
import { shortcutLimit } from './use-shortcuts';

const props = defineProps<{
  tree: App.Global.Menu[];
  pages: Map<string, App.Global.Menu>;
  defaults: string[];
  links: App.Global.Menu[];
  saving: boolean;
}>();
const emit = defineEmits<{ save: [keys: string[] | null] }>();
const visible = defineModel<boolean>({ required: true });
const keyword = ref('');
const draft = ref<string[] | null>(props.links.map(item => item.routeKey));
const selected = computed({
  get: () => draft.value ?? props.defaults,
  set: (keys: string[]) => {
    if (keys.length <= shortcutLimit) draft.value = keys;
  }
});
function itemProps(item: Record<string, unknown>) {
  return {
    disabled:
      !item.children && selected.value.length >= shortcutLimit && !selected.value.includes(String(item.routeKey))
  };
}
function move(index: number, offset: number) {
  const keys = [...selected.value];
  keys.splice(index + offset, 0, ...keys.splice(index, 1));
  selected.value = keys;
}
</script>

<template>
  <AppDialog v-model="visible" :title="$t('page.home.configure')" :max-width="760" :loading="saving" mobile-fullscreen>
    <div class="picker" :class="{ 'pointer-events-none': saving }">
      <section class="flex flex-col min-h-0 min-w-0 gap-2">
        <strong>{{ $t('page.home.available') }}</strong>
        <VTextField
          v-model="keyword"
          class="shrink-0 grow-0"
          :placeholder="$t('page.home.findMenu')"
          prepend-inner-icon="mdi-magnify"
          clearable
          hide-details
        />
        <VTreeview
          v-model:selected="selected"
          :items="tree"
          :search="keyword || ''"
          :item-props="itemProps"
          item-title="label"
          item-value="routeKey"
          selectable
          select-strategy="leaf"
          open-all
          density="compact"
          color="primary"
          :indent="16"
          class="min-h-0 overflow-y-auto"
        />
      </section>
      <section class="flex flex-col min-h-0 min-w-0 gap-2">
        <div class="flex justify-between items-center">
          <strong>{{ $t('page.home.selected') }}</strong>
          <span class="text-sm text-primary">{{ selected.length }} / {{ shortcutLimit }}</span>
        </div>
        <div class="text-sm text-medium-emphasis">{{ $t('page.home.dragHint') }}</div>
        <VueDraggable v-model="selected" handle=".handle" :animation="150" class="min-h-0 overflow-y-auto">
          <div v-for="(key, index) in selected" :key="key" class="flex items-center gap-2 py-1">
            <VIcon class="handle cursor-grab text-medium-emphasis" icon="mdi-drag-vertical" size="20" />
            <VIcon :icon="pages.get(key)?.icon || 'mdi-application-outline'" color="primary" size="19" />
            <span class="truncate grow text-sm">{{ pages.get(key)?.label }}</span>
            <VBtn
              variant="text"
              size="x-small"
              icon="mdi-arrow-up"
              :disabled="index === 0"
              :aria-label="$t('page.home.moveUp')"
              @click="move(index, -1)"
            />
            <VBtn
              variant="text"
              size="x-small"
              icon="mdi-arrow-down"
              :disabled="index === selected.length - 1"
              :aria-label="$t('page.home.moveDown')"
              @click="move(index, 1)"
            />
            <VBtn
              variant="text"
              size="x-small"
              icon="mdi-close"
              :aria-label="$t('common.remove') + ' ' + pages.get(key)?.label"
              @click="selected = selected.filter(k => k !== key)"
            />
          </div>
        </VueDraggable>
        <span v-if="!selected.length" class="text-medium-emphasis text-center py-4 text-sm">
          {{ $t('page.home.emptyLinks') }}
        </span>
      </section>
    </div>
    <template #footer="{ cancel }">
      <VBtn variant="text" prepend-icon="mdi-restore" :disabled="saving" @click="draft = null">
        {{ $t('page.home.restore') }}
      </VBtn>
      <VSpacer />
      <VBtn variant="text" :disabled="saving" @click="cancel">{{ $t('common.cancel') }}</VBtn>
      <VBtn variant="flat" color="primary" :loading="saving" @click="emit('save', draft === null ? null : [...draft])">
        {{ $t('common.save') }}
      </VBtn>
    </template>
  </AppDialog>
</template>

<style scoped>
.picker {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  height: min(470px, 62dvh);
  gap: 20px;
}
.picker section + section {
  border-inline-start: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  padding-inline-start: 20px;
}
@media (max-width: 680px) {
  .picker {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: repeat(2, minmax(0, 1fr));
    height: max(500px, 76dvh);
    gap: 12px;
  }
  .picker section + section {
    border-inline-start: 0;
    padding-inline-start: 0;
    border-top: 1px solid rgba(var(--v-theme-on-surface), 0.12);
    padding-top: 12px;
  }
}
</style>
