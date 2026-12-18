<script setup lang="ts">
import { $t } from '@/locales';
import { computed, ref, watch } from 'vue';
import { treeOptions, type TreeNode } from './tree-options';

const props = defineProps<{ items: TreeNode[]; showPath?: boolean; indent?: boolean }>();
const model = defineModel<string | null>();
const collapsed = ref(new Set<string>());
const search = ref('');
const all = computed(() => treeOptions(props.items, props.showPath, props.indent));
const selected = computed(() => all.value.find(item => item.value === model.value));
const filtering = computed(() => Boolean(search.value && search.value !== selected.value?.title));
const visible = computed(() =>
  filtering.value ? all.value : all.value.filter(item => !item.ancestors.some(id => collapsed.value.has(id)))
);
watch(
  () => props.items,
  () => collapsed.value.clear()
);
function toggle(id: string) {
  if (!collapsed.value.delete(id)) collapsed.value.add(id);
}
</script>

<template>
  <VAutocomplete
    v-model="model"
    v-model:search="search"
    :items="visible"
    :item-title="item => (typeof item === 'string' ? (selected?.title ?? item) : item.title)"
    :filter-keys="['raw.path']"
    @update:menu="
      open => {
        if (!open) collapsed.clear();
      }
    "
  >
    <template #item="{ item, props: option }">
      <VListItem v-bind="option" role="option" :title="showPath ? item.path : item.label">
        <template #prepend>
          <div
            class="flex items-center"
            :style="{ paddingInlineStart: (showPath ? 0 : item.ancestors.length * 16) + 'px' }"
          >
            <VBtn
              v-if="item.branch && !filtering"
              :icon="collapsed.has(item.value) ? 'mdi-chevron-right' : 'mdi-chevron-down'"
              :aria-label="
                $t(collapsed.has(item.value) ? 'common.expandNode' : 'common.collapseNode', { label: item.label })
              "
              :aria-expanded="!collapsed.has(item.value)"
              size="x-small"
              variant="text"
              @mousedown.prevent
              @click.stop="toggle(item.value)"
            />
            <span v-else class="w-8" />
          </div>
        </template>
      </VListItem>
    </template>
  </VAutocomplete>
</template>
