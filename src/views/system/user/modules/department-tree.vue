<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useDisplay } from 'vuetify';
import { fetchUserDepartments } from '@/service/api';
import { $t } from '@/locales';

const selected = defineModel<string | null>('selected', { default: null });
const collapsed = defineModel<boolean>('collapsed', { default: false });
const { width } = useDisplay();
const keyword = ref('');
const loading = ref(false);
const departments = ref<Api.SystemManage.DepartmentNode[]>([]);
const active = computed(() => (selected.value ? [selected.value] : []));

async function load() {
  loading.value = true;
  try {
    const { data, error } = await fetchUserDepartments();
    if (!error) departments.value = data;
  } finally {
    loading.value = false;
  }
}

function select(ids: unknown[]) {
  selected.value = ids.length ? String(ids[0]) : null;
  if (width.value <= 900) collapsed.value = true;
}
function clear() {
  keyword.value = '';
}
function findName(nodes: Api.SystemManage.DepartmentNode[]): string | undefined {
  for (const node of nodes) {
    if (String(node.id) === selected.value) return node.label;
    const match = node.children && findName(node.children);
    if (match) return match;
  }
  return undefined;
}
const selectedName = computed(() => selected.value && findName(departments.value));
defineExpose({ clear, selectedName });
onMounted(load);
</script>

<template>
  <VCard class="department-panel shadow-sm" :class="{ compact: collapsed }">
    <button
      class="panel-heading"
      type="button"
      :aria-label="$t('page.manage.user.departments')"
      :aria-expanded="!collapsed"
      @click="collapsed = !collapsed"
    >
      <span>{{ $t('page.manage.user.departments') }}</span>
      <VIcon
        :icon="
          width <= 900
            ? collapsed
              ? 'mdi-chevron-down'
              : 'mdi-chevron-up'
            : collapsed
              ? 'mdi-chevron-double-right'
              : 'mdi-chevron-double-left'
        "
        size="18"
      />
    </button>
    <div v-show="width <= 900 || !collapsed" class="tree-viewport" :inert="collapsed">
      <div class="tree-body">
        <VTextField
          v-model="keyword"
          :placeholder="$t('page.manage.user.findDept')"
          :aria-label="$t('page.manage.user.findDept')"
          clearable
          hide-details
          density="compact"
          prepend-inner-icon="mdi-magnify"
        />
        <VProgressLinear v-if="loading" indeterminate />
        <VTreeview
          v-else-if="departments.length"
          :items="departments"
          :search="keyword || ''"
          item-title="label"
          item-value="id"
          :item-props="item => ({ disabled: item.disabled })"
          open-all
          activatable
          active-strategy="single-independent"
          :activated="active"
          density="compact"
          color="primary"
          :indent="16"
          @update:activated="select"
        />
        <VBtn v-else variant="text" prepend-icon="mdi-refresh" @click="load">{{ $t('common.refresh') }}</VBtn>
      </div>
    </div>
  </VCard>
</template>

<style scoped>
.department-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
.tree-viewport {
  display: flex;
  min-height: 0;
  overflow: hidden;
  flex: 1 1 auto;
}
.tree-body {
  padding: 12px;
  min-height: 0;
  overflow: auto;
  flex: 1 1 auto;
}
.tree-body :deep(.v-treeview) {
  margin-top: 6px;
  background: transparent;
}
.tree-body :deep(.v-list-item) {
  min-height: 32px;
  padding-inline-end: 6px;
  border-radius: 6px;
}
.tree-body :deep(.v-list-item-title) {
  font-size: 14px;
}
.tree-body :deep(.v-list-item__prepend .v-list-item__spacer) {
  width: 4px;
}
@media (min-width: 901px) {
  .panel-heading span {
    overflow: hidden;
  }
  .department-panel.compact button.panel-heading {
    justify-content: center;
    padding-inline: 0;
    border: 0;
  }
  .compact .panel-heading span {
    display: none;
  }
}
@media (max-width: 900px) {
  .department-panel {
    display: grid;
    grid-template-rows: auto 1fr;
  }
  .department-panel.compact {
    grid-template-rows: auto 0fr;
  }
  .tree-body {
    max-height: 285px;
  }
}
@media (max-width: 900px) and (prefers-reduced-motion: no-preference) {
  .department-panel {
    transition: grid-template-rows 220ms ease-in-out;
  }
}
</style>
