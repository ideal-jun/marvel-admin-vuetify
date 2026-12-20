<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouteStore } from '@/store/modules/route';
import { useEcharts } from '@/hooks/common/echarts';
import { $t } from '@/locales';

defineOptions({
  name: 'PieChart'
});

const routeStore = useRouteStore();
function countPages(menu: App.Global.Menu): number {
  return menu.children?.reduce((total, item) => total + countPages(item), 0) ?? 1;
}

const palette = ['#a38aec', '#656cef', '#46b3ed', '#3ac3ac', '#ffb860'];
const groups = computed(() =>
  routeStore.menus.map((menu, index) => ({
    name: menu.label,
    value: countPages(menu),
    itemStyle: { color: palette[index % palette.length] }
  }))
);
const total = computed(() => groups.value.reduce((sum, group) => sum + group.value, 0));
const { domRef, updateOptions } = useEcharts(() => ({
  tooltip: { trigger: 'item' },
  series: [
    {
      name: $t('page.home.distribution'),
      type: 'pie',
      radius: ['66%', '91%'],
      padAngle: 2,
      itemStyle: { borderRadius: 4 },
      label: { show: false },
      data: groups.value
    }
  ]
}));
watch(groups, () => updateOptions((_, factory) => factory()));
</script>

<template>
  <div class="distribution">
    <div class="relative min-w-0">
      <div ref="domRef" class="h-180px"></div>
      <div class="absolute inset-0 flex-center flex-col pointer-events-none">
        <strong class="text-2xl">{{ total }}</strong>
        <span class="text-xs text-medium-emphasis">{{ $t('page.home.pages') }}</span>
      </div>
    </div>
    <div class="flex flex-col gap-3">
      <div v-for="item in groups" :key="item.name" class="flex items-center gap-2 text-sm">
        <span class="size-2.5 shrink-0 rounded-full" :style="{ background: item.itemStyle.color }"></span>
        <span class="truncate">{{ item.name }}</span>
        <strong class="ml-auto">{{ item.value }}</strong>
      </div>
    </div>
  </div>
</template>

<style scoped>
.distribution {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: 6%;
  padding: 0 6% 16px 3%;
}
</style>
