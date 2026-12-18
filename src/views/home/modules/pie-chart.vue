<script setup lang="ts">
import { watch } from 'vue';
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

const { domRef, updateOptions } = useEcharts(() => ({
  tooltip: {
    trigger: 'item'
  },
  legend: {
    bottom: '1%',
    left: 'center',
    itemStyle: {
      borderWidth: 0
    }
  },
  series: [
    {
      name: $t('page.home.distribution'),
      type: 'pie',
      radius: ['45%', '75%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 10,
        borderColor: 'transparent',
        borderWidth: 1
      },
      label: {
        show: false,
        position: 'center'
      },
      emphasis: {
        label: {
          show: true,
          fontSize: '12'
        }
      },
      labelLine: {
        show: false
      },
      data: routeStore.menus.map(menu => ({ name: menu.label, value: countPages(menu) }))
    }
  ]
}));

watch(
  () => routeStore.menus,
  () => updateOptions((_, factory) => factory())
);
</script>

<template>
  <div ref="domRef" class="h-full overflow-hidden"></div>
</template>
