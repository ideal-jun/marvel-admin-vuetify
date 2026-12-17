<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import dayjs from 'dayjs';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns } from '@/hooks/common/pro-table';
import { request } from '@/service/request';
import { commandRows, hitRate, type CacheSnapshot } from './stats';

const snapshot = ref<CacheSnapshot>();
const loading = ref(false);
const updated = ref('');
const rows = computed(() => commandRows(snapshot.value?.commandStats ?? []));
const info = computed(() => snapshot.value?.info ?? {});
const metrics = computed(() => [
  {
    label: '数据库键数',
    value: snapshot.value?.dbSize == null ? '—' : Number(snapshot.value.dbSize).toLocaleString(),
    icon: 'mdi-key-outline'
  },
  { label: '已用内存', value: info.value.used_memory_human, icon: 'mdi-memory' },
  { label: '连接数', value: info.value.connected_clients, icon: 'mdi-lan-connect' },
  { label: '每秒操作数', value: info.value.instantaneous_ops_per_sec, icon: 'mdi-pulse' },
  { label: '缓存命中率', value: hitRate(info.value), icon: 'mdi-target' }
]);
const { columns, columnChecks, resetColumns } = useProColumns<ReturnType<typeof commandRows>[number]>(
  () => [
    { field: 'name', title: '命令', minWidth: 150, slots: { default: 'name' } },
    { field: 'calls', title: '累计调用次数', minWidth: 138, align: 'right', slots: { default: 'calls' } },
    { field: 'percent', title: '调用占比', minWidth: 190, slots: { default: 'percent' } }
  ],
  useColumnStorage('monitor.cache')
);
async function load() {
  if (loading.value) return;
  loading.value = true;
  try {
    const { data, error } = await request<CacheSnapshot>({ url: '/monitor/cache' });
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
          <span class="text-h6">Redis {{ info.redis_version }}</span>
          <span class="text-caption text-medium-emphasis">{{ info.redis_mode }}</span>
          <VSpacer />
          <span v-if="updated" class="text-caption text-medium-emphasis">上次更新 {{ updated }}</span>
        </div>
        <div class="metrics">
          <div v-for="item in metrics" :key="item.label">
            <div class="flex items-center gap-1 text-body-2 text-medium-emphasis">
              <VIcon :icon="item.icon" size="16" />
              {{ item.label }}
            </div>
            <div class="text-h5 mt-1">{{ item.value ?? '—' }}</div>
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
      :toolbar="{ title: '命令统计', refresh: true }"
      @reset-columns="resetColumns"
      @refresh="load"
    >
      <template #name="{ row }">
        <ProTableCell tone="strong">{{ row.name.toUpperCase() }}</ProTableCell>
      </template>
      <template #calls="{ row }">{{ row.calls.toLocaleString() }}</template>
      <template #percent="{ row }">
        <div class="flex items-center gap-3">
          <VProgressLinear :model-value="row.percent" color="primary" rounded height="6" />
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
.share {
  min-width: 68px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
