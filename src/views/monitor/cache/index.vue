<script setup lang="ts">
import { $t } from '@/locales/core';
import { computed, onMounted, ref } from 'vue';
import dayjs from 'dayjs';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns } from '@/hooks/common/pro-table';
import { fetchCache, type CacheSnapshot } from '@/service/api/monitor/cache';
import { commandRows, hitRate } from './stats';

const snapshot = ref<CacheSnapshot>();
const loading = ref(false);
const updated = ref('');
const rows = computed(() => commandRows(snapshot.value?.commandStats ?? []));
const info = computed(() => snapshot.value?.info ?? {});
const metrics = computed(() => [
  {
    label: $t('page.monitor.keys'),
    value: snapshot.value?.dbSize == null ? '—' : Number(snapshot.value.dbSize).toLocaleString(),
    icon: 'mdi-key-outline'
  },
  { label: $t('page.monitor.memory'), value: info.value.used_memory_human, icon: 'mdi-memory' },
  { label: $t('page.monitor.connections'), value: info.value.connected_clients, icon: 'mdi-lan-connect' },
  { label: $t('page.monitor.ops'), value: info.value.instantaneous_ops_per_sec, icon: 'mdi-pulse' },
  { label: $t('page.monitor.hitRate'), value: hitRate(info.value), icon: 'mdi-target' }
]);
const { columns, columnChecks, resetColumns } = useProColumns<ReturnType<typeof commandRows>[number]>(
  () => [
    { field: 'name', title: $t('page.monitor.command'), minWidth: 90, slots: { default: 'name' } },
    { field: 'calls', title: $t('page.monitor.calls'), minWidth: 108, align: 'right', slots: { default: 'calls' } },
    { field: 'percent', title: $t('page.monitor.share'), minWidth: 110, slots: { default: 'percent' } }
  ],
  useColumnStorage('monitor.cache')
);
async function load() {
  if (loading.value) return;
  loading.value = true;
  try {
    const { data, error } = await fetchCache();
    if (error) return;
    snapshot.value = data;
    updated.value = dayjs().format('HH:mm:ss');
  } finally {
    loading.value = false;
  }
}
onMounted(load);
</script>

<template>
  <ListPageLayout>
    <template #search>
      <VCard class="shadow-sm pa-4 shrink-0">
        <div class="flex flex-wrap items-center gap-2 mb-4">
          <VIcon icon="mdi-database-outline" color="primary" />
          <span class="text-section-title font-semibold">Redis {{ info.redis_version }}</span>
          <span class="text-body-small text-medium-emphasis">{{ info.redis_mode }}</span>
          <VSpacer />
          <span v-if="updated" class="text-body-small text-medium-emphasis">
            {{ $t('page.monitor.updated', { time: updated }) }}
          </span>
        </div>
        <div class="metrics">
          <div v-for="item in metrics" :key="item.label">
            <div class="flex items-center gap-1 text-body-medium text-medium-emphasis">
              <VIcon :icon="item.icon" size="16" />
              {{ item.label }}
            </div>
            <div class="text-headline-small mt-1">{{ item.value ?? '—' }}</div>
          </div>
        </div>
      </VCard>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      :columns="columns"
      :data="rows"
      :loading="loading"
      height="100%"
      row-key="name"
      :toolbar="{ title: $t('page.monitor.stats'), refresh: true }"
      @reset-columns="resetColumns"
      @refresh="load"
    >
      <template #name="{ row }">
        <ProTableCell tone="strong">{{ row.name.toUpperCase() }}</ProTableCell>
      </template>
      <template #calls="{ row }">{{ row.calls.toLocaleString() }}</template>
      <template #percent="{ row }">
        <div class="usage flex items-center gap-2">
          <VProgressLinear class="min-w-0 flex-1" :model-value="row.percent" color="primary" rounded height="6" />
          <span class="share">{{ row.percent.toFixed(2) }}%</span>
        </div>
      </template>
    </ProTable>
  </ListPageLayout>
</template>

<style scoped>
.metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(125px, 1fr));
  gap: 16px;
}
.usage {
  container-type: inline-size;
}
@container (width < 130px) {
  .usage .share {
    min-width: auto;
    font-size: 12px;
  }
}
.share {
  min-width: 68px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
