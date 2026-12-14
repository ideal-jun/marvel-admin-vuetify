<script setup lang="ts">
import { watch } from 'vue';
import { useAppStore } from '@/store/modules/app';
import { useEcharts } from '@/hooks/common/echarts';
import { $t } from '@/locales';

defineOptions({
  name: 'PieChart'
});

const appStore = useAppStore();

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
      name: $t('page.home.schedule'),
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
      data: [
        { name: $t('page.home.study'), value: 20 },
        { name: $t('page.home.entertainment'), value: 10 },
        { name: $t('page.home.work'), value: 40 },
        { name: $t('page.home.rest'), value: 30 }
      ]
    }
  ]
}));

watch(
  () => appStore.locale,
  () => updateOptions((_, factory) => factory())
);
</script>

<template>
  <VCard class="h-full shadow-sm">
    <VCardText>
      <div ref="domRef" class="h-360px overflow-hidden"></div>
    </VCardText>
  </VCard>
</template>
