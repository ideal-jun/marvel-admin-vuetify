<script setup lang="ts">
import { computed, ref, useId, useTemplateRef, watch } from 'vue';
import { $t } from '@/locales';
import { filterTree, treeOptions, type TreeNode } from './tree-options';

defineOptions({ inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    items: TreeNode[];
    showPath?: boolean;
    readonly?: boolean;
    disabled?: boolean;
    clearable?: boolean;
  }>(),
  { clearable: undefined }
);
const model = defineModel<string | null>();
const open = ref(false);
const fieldFocused = ref(false);
const search = ref<string | null>('');
const searchField = useTemplateRef('searchField');
const treeId = useId();
const tree = useTemplateRef('tree');
const locked = computed(() => props.readonly || props.disabled);
const options = computed(() => treeOptions(props.items, props.showPath));
const selected = computed(() => options.value.find(item => item.value === model.value));
const visible = computed(() => filterTree(props.items, search.value ?? ''));
const opened = ref<string[]>([]);

watch([open, options, search], () => {
  if (!open.value) search.value = '';
  else opened.value = options.value.filter(item => item.branch).map(item => item.value);
});

function onEnter() {
  searchField.value?.focus();
  tree.value?.$el.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
}

function toggle() {
  if (!locked.value) open.value = !open.value;
}

function select(ids: unknown[]) {
  const id = String(ids[0] ?? model.value ?? '');
  const option = options.value.find(item => item.value === id);
  if (locked.value || !option || option.props.disabled) return;
  if (id !== model.value) model.value = id;
  open.value = false;
}
</script>

<template>
  <VTextField
    v-bind="$attrs"
    :model-value="selected?.title ?? model"
    :title="selected?.path"
    :validation-value="model"
    :focused="fieldFocused || open"
    :disabled="disabled"
    readonly
    :clearable="locked ? false : clearable"
    :append-inner-icon="open ? 'mdi-menu-up' : 'mdi-menu-down'"
    role="combobox"
    aria-haspopup="tree"
    :aria-controls="open && visible.length ? treeId : undefined"
    :aria-expanded="open"
    @update:focused="fieldFocused = $event"
    @click:control="toggle"
    @keydown.enter.prevent="toggle"
    @keydown.space.prevent="toggle"
    @click:clear="model = null"
  >
    <VMenu
      v-model="open"
      activator="parent"
      :disabled="locked"
      :open-on-click="false"
      :close-on-content-click="false"
      :offset="4"
      max-height="400"
      @after-enter="onEnter"
    >
      <VSheet class="flex flex-col overflow-hidden">
        <VTextField
          ref="searchField"
          v-model="search"
          class="m-2 flex-none"
          :placeholder="$t('common.search')"
          :aria-label="$t('common.search')"
          prepend-inner-icon="mdi-magnify"
          clearable
          hide-details
          autocomplete="off"
          @keydown.down.prevent="tree?.$el.focus()"
          @keydown.enter.prevent
        />
        <VTreeview
          v-if="visible.length"
          :id="treeId"
          ref="tree"
          v-model:opened="opened"
          class="min-h-0 overflow-y-auto"
          :items="visible"
          item-title="label"
          :item-value="item => String(item.id)"
          :item-children="item => (item.children?.length ? item.children : undefined)"
          :item-props="item => ({ disabled: item.disabled, minHeight: 32 })"
          :activated="selected ? [selected.value] : []"
          activatable
          active-strategy="single-independent"
          indent-lines
          density="compact"
          color="primary"
          @update:activated="select"
        >
          <template v-if="$slots.title" #title="{ item }"><slot name="title" :item="item" /></template>
        </VTreeview>
        <div v-else role="status" class="p-4 text-center text-medium-emphasis">{{ $t('common.noData') }}</div>
      </VSheet>
    </VMenu>
  </VTextField>
</template>
