<script setup lang="ts">
import { computed, onMounted, ref, useId, useTemplateRef, watch } from 'vue';
import { treeOptions, treeFilterLabel, type TreeNode } from '@/components/advanced/tree-options';
import { $t } from '@/locales';
import { fetchNoticeDepartments } from '@/service/api/system/notice';
import { parentTree } from '../../modules/parent-tree';

const ids = defineModel<string[]>({ required: true });
const nodes = ref<TreeNode[]>([]);
const search = ref('');
const open = ref(false);
const treeId = useId();
const searchField = useTemplateRef('searchField');
const tree = useTemplateRef('tree');
const loading = ref(true);
const opened = ref<string[]>([]);
const options = computed(() => treeOptions(nodes.value));
const summary = computed(() => ids.value.map(id => treeFilterLabel(options.value, id)?.text ?? id).join('、'));
watch(open, active => {
  if (!active) search.value = '';
  else expand();
});

function expand() {
  opened.value = options.value.filter(item => item.branch).map(item => item.value);
}
onMounted(async () => {
  try {
    const { data, error } = await fetchNoticeDepartments();
    if (!error) nodes.value = parentTree(data, 'dept');
    expand();
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <VTextField
    class="mt-3"
    :model-value="summary"
    :title="summary"
    required
    :label="$t('page.manage.system.noticeDept')"
    :validation-value="ids"
    :rules="[() => ids.length > 0 || $t('page.manage.system.noticeRequired')]"
    :loading="loading"
    :focused="open || undefined"
    :append-inner-icon="open ? 'mdi-menu-up' : 'mdi-menu-down'"
    readonly
    clearable
    hide-details="auto"
    role="combobox"
    aria-haspopup="tree"
    :aria-controls="open && nodes.length ? treeId : undefined"
    :aria-expanded="open"
    @click:control="open = !open"
    @keydown.enter.prevent="open = !open"
    @keydown.space.prevent="open = !open"
    @click:clear="ids = []"
  >
    <VMenu
      v-model="open"
      activator="parent"
      :open-on-click="false"
      :close-on-content-click="false"
      :offset="4"
      max-height="380"
      @after-enter="searchField?.focus()"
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
          autocomplete="off"
          hide-details
          @update:model-value="expand"
          @keydown.down.prevent="tree?.$el.focus()"
          @keydown.enter.prevent
        />
        <div class="px-3 pb-2 text-caption text-medium-emphasis">
          {{ $t('page.manage.system.noticeDeptHint') }}
        </div>
        <VDivider />
        <VTreeview
          v-if="nodes.length"
          :id="treeId"
          ref="tree"
          v-model:opened="opened"
          v-model:selected="ids"
          class="min-h-0 overflow-y-auto"
          :items="nodes"
          :search="search?.trim()"
          :no-data-text="$t('common.noData')"
          item-title="label"
          item-value="id"
          :item-children="item => (item.children?.length ? item.children : undefined)"
          selectable
          select-strategy="trunk"
          :open-on-click="false"
          indent-lines
          density="compact"
          color="primary"
          selected-color="primary"
        >
          <template #title="{ item }">
            <DepartmentNodeTitle :label="item.label" :category="item.deptCategory" />
          </template>
        </VTreeview>
        <div v-else-if="!loading" role="status" class="p-3 text-center text-medium-emphasis">
          {{ $t('common.noData') }}
        </div>
      </VSheet>
    </VMenu>
  </VTextField>
</template>
