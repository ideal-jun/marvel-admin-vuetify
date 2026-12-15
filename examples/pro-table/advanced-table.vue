<script setup lang="ts">
import { ref, computed } from 'vue';
import type { VxeTablePropTypes } from 'vxe-table';
import ProTable from '@/components/advanced/pro-table.vue';
import { useProColumns, type ProColumn } from '@/hooks/common/pro-table';

const modes = ['分组表头', '静态合并', '动态合并', '相同值合并', '双向虚拟滚动'];
const mode = ref(0);
const dark = ref(false);
const descriptions = [
  '在列设置中查看各组，拖动同级列调整顺序，或点击图钉固定整组。',
  '按行列坐标合并前两行的区域和门店，以及第一行的两项销售额。',
  '使用回调合并同一门店连续两个月的门店名称。',
  '自动合并相邻且值相同的区域和门店。点击表头排序，观察合并范围变化。',
  '5,000 家门店 × 32 列。向右或向下滚动，查看按需渲染的数据。'
];
const rows = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  region: ['华东', '华南', '西南'][Math.floor(i / 4)]!,
  shop: ['杭州', '宁波', '深圳', '广州', '成都', '重庆'][Math.floor(i / 2)]!,
  month: i % 2 ? '二月' : '一月',
  online: 18200 + i * 532,
  offline: 21300 + i * 371
}));
type Row = (typeof rows)[number];
const fields: ProColumn<Row>[] = [
  { field: 'region', title: '区域', minWidth: 110 },
  { field: 'shop', title: '门店', minWidth: 120 },
  { field: 'month', title: '月份', minWidth: 100 },
  { field: 'online', title: '线上（元）', minWidth: 125, align: 'right' },
  { field: 'offline', title: '线下（元）', minWidth: 125, align: 'right' }
];
const { columns, columnChecks } = useProColumns<Row>(() => [
  { field: 'location', title: '门店信息', children: fields.slice(0, 2) },
  fields[2]!,
  { field: 'sales', title: '销售额', children: fields.slice(3) }
]);
const flat = computed(() => fields.map(col => ({ ...col, sortable: mode.value === 3 })));
const merges = [
  { row: 0, col: 0, rowspan: 2, colspan: 1 },
  { row: 0, col: 1, rowspan: 2, colspan: 1 },
  { row: 0, col: 3, rowspan: 1, colspan: 2 }
];
const span: VxeTablePropTypes.SpanMethod<Row> = ({ column, _rowIndex }) => {
  if (column.field === 'shop') return _rowIndex % 2 ? { rowspan: 0, colspan: 0 } : { rowspan: 2, colspan: 1 };
};
const metrics = Array.from({ length: 31 }, (_, i) => ({
  field: 'day' + i,
  title: i + 1 + ' 日',
  width: 108,
  align: 'right' as const
}));
const wide = [{ field: 'shop', title: '门店', width: 148, fixed: 'left' as const }, ...metrics];
const stores = computed(() =>
  Array.from({ length: 5000 }, (_, i) => ({
    id: i + 1,
    shop: '门店 ' + (i + 1),
    ...Object.fromEntries(metrics.map((col, j) => [col.field, 1000 + ((i * 131 + j * 71) % 9000)]))
  }))
);
</script>

<template>
  <VApp :theme="dark ? 'dark' : 'light'" style="--theme-radius: 12px">
    <main class="mx-auto w-full max-w-1200px p-4 sm:p-8">
      <div class="flex items-center justify-between mb-5">
        <h1 class="text-h5">ProTable 高级示例</h1>
        <VBtn
          variant="text"
          :icon="dark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          aria-label="切换主题"
          @click="dark = !dark"
        />
      </div>
      <VCard class="pa-4" rounded="lg">
        <VTabs v-model="mode" color="primary" show-arrows>
          <VTab v-for="(label, i) in modes" :key="label" :value="i">{{ label }}</VTab>
        </VTabs>
        <p class="text-body-2 text-medium-emphasis mt-4 mb-3">{{ descriptions[mode] }}</p>
        <ProTable
          v-if="mode === 0"
          v-model:column-checks="columnChecks"
          :columns="columns"
          :data="rows"
          :toolbar="{ title: '门店月报' }"
          :height="460"
          show-select
        />
        <ProTable v-else-if="mode === 4" :columns="wide" :data="stores" :height="460" />
        <ProTable
          v-else
          :key="mode"
          :columns="flat"
          :data="rows"
          :height="460"
          :merge-cells="mode === 1 ? merges : undefined"
          :span-method="mode === 2 ? span : undefined"
          :merge-fields="mode === 3 ? ['region', 'shop'] : undefined"
        />
      </VCard>
    </main>
  </VApp>
</template>
