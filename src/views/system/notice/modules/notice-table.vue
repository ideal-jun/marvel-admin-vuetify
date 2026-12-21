<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Editor } from '@tiptap/core';
import { $t } from '@/locales/core';

const props = defineProps<{ editor: Editor; disabled?: boolean }>();
const open = ref(false);
const rows = ref(3);
const cols = ref(3);
const valid = computed(
  () =>
    [rows.value, cols.value].every(Number.isInteger) &&
    rows.value > 0 &&
    rows.value <= 100 &&
    cols.value > 0 &&
    cols.value <= 30
);

function choose(index: number) {
  rows.value = Math.ceil(index / 8);
  cols.value = ((index - 1) % 8) + 1;
}

function insert() {
  if (!valid.value) return;
  open.value = false;
  props.editor.chain().focus().insertTable({ rows: rows.value, cols: cols.value }).run();
}
</script>

<template>
  <VMenu v-model="open" :close-on-content-click="false" location="bottom" :offset="4">
    <template #activator="{ props: trigger }">
      <VBtn
        v-tooltip:top="$t('page.manage.system.noticeToolTable')"
        v-bind="trigger"
        :aria-label="$t('page.manage.system.noticeToolTable')"
        icon="mdi-table-plus"
        size="x-small"
        rounded="sm"
        variant="text"
        type="button"
        :disabled="disabled"
        @mousedown.prevent
      />
    </template>
    <VCard width="260" class="pa-3" @keydown.enter.prevent="insert">
      <div class="mb-2 flex justify-between">
        <strong>{{ $t('page.manage.system.noticeToolTable') }}</strong>
        <span class="text-primary">{{ rows }} × {{ cols }}</span>
      </div>
      <div class="table-grid">
        <button
          v-for="i in 48"
          :key="i"
          type="button"
          :class="{ marked: Math.ceil(i / 8) <= rows && (i - 1) % 8 < cols }"
          :aria-label="`${Math.ceil(i / 8)} × ${((i - 1) % 8) + 1}`"
          @mouseenter="choose(i)"
          @focus="choose(i)"
          @click="
            choose(i);
            insert();
          "
        />
      </div>
      <div class="flex gap-2 my-3">
        <VTextField
          v-model.number="rows"
          type="number"
          min="1"
          max="100"
          :label="$t('page.manage.system.noticeRows')"
          hide-details
        />
        <VTextField
          v-model.number="cols"
          type="number"
          min="1"
          max="30"
          :label="$t('page.manage.system.noticeColumns')"
          hide-details
        />
      </div>
      <VBtn block color="primary" type="button" :disabled="!valid" @click="insert">
        {{ $t('page.manage.system.noticeToolTable') }}
      </VBtn>
    </VCard>
  </VMenu>
</template>

<style scoped>
.table-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 3px;
}

.table-grid button {
  height: 21px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.3);
  border-radius: 3px;
  cursor: pointer;
}

.table-grid .marked {
  border-color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.18);
}
</style>
