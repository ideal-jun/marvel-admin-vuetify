<script setup lang="ts">
import { computed } from 'vue';
import type { TreeNode } from '@/components/advanced/tree-options';
import { useDialogContent } from '@/hooks/common/dialog-content';
import { $t } from '@/locales';
import { noticeScopeTree } from './notice-scope-tree';

const props = defineProps<{ departments: TreeNode[] }>();
const selection = defineModel<{ title: string; label: string; departmentIds?: string[]; names: string[] }>();
const { content, afterLeave } = useDialogContent(selection);
const tree = computed(
  () => content.value?.departmentIds && noticeScopeTree(props.departments, content.value.departmentIds)
);
</script>

<template>
  <AppDialog
    :model-value="!!selection"
    :title="$t('page.manage.system.noticeScope')"
    :max-width="560"
    @update:model-value="selection = undefined"
    @after-leave="afterLeave"
  >
    <template v-if="content">
      <div class="text-subtitle-1 font-weight-medium break-words">{{ content.title }}</div>
      <div class="mt-3 mb-2 text-body-2 text-medium-emphasis">{{ content.label }} · {{ content.names.length }}</div>
      <template v-if="tree">
        <VTreeview
          v-if="tree.items.length"
          :items="tree.items"
          item-title="label"
          item-value="id"
          :item-children="item => (item.children.length ? item.children : undefined)"
          open-all
          indent-lines
          density="compact"
        >
          <template #title="{ item }">
            <span
              :class="item.included ? 'text-primary' : 'text-medium-emphasis'"
              class="whitespace-normal break-words"
            >
              <VIcon v-if="item.included" icon="mdi-check-circle-outline" size="16" class="me-1" />
              {{ item.label }}
            </span>
          </template>
        </VTreeview>
        <div v-if="tree.missing" class="text-warning">
          {{ $t('page.manage.system.noticeTargetUnavailable') }} × {{ tree.missing }}
        </div>
      </template>
      <div v-else class="flex flex-wrap gap-2">
        <VChip v-for="(name, i) in content.names" :key="i" color="primary" variant="tonal">{{ name }}</VChip>
      </div>
    </template>
    <template #footer="{ cancel }">
      <VBtn color="primary" variant="flat" @click="cancel">{{ $t('common.close') }}</VBtn>
    </template>
  </AppDialog>
</template>
