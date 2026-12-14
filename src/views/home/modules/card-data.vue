<script setup lang="ts">
import { computed } from 'vue';
import { $t } from '@/locales';

defineOptions({
  name: 'CardData'
});

interface CardData {
  key: string;
  title: string;
  value: number;
  unit: string;
  color: App.Theme.ThemeColorKey;
  icon: string;
}

const cardData = computed<CardData[]>(() => [
  {
    key: 'visitCount',
    title: $t('page.home.visitCount'),
    value: 9725,
    unit: '',
    color: 'error',
    icon: 'mdi-chart-bar'
  },
  {
    key: 'turnover',
    title: $t('page.home.turnover'),
    value: 1026,
    unit: '$',
    color: 'primary',
    icon: 'mdi-cash-multiple'
  },
  {
    key: 'downloadCount',
    title: $t('page.home.downloadCount'),
    value: 970925,
    unit: '',
    color: 'success',
    icon: 'mdi-download'
  },
  {
    key: 'dealCount',
    title: $t('page.home.dealCount'),
    value: 9527,
    unit: '',
    color: 'warning',
    icon: 'mdi-swap-horizontal'
  }
]);
</script>

<template>
  <VCard flat class="card-wrapper">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <VSheet v-for="item in cardData" :key="item.key" :color="item.color" class="stat-card px-4 pb-1 pt-2">
        <h3 class="text-16px">{{ item.title }}</h3>
        <div class="flex justify-between pt-3">
          <SvgIcon :icon="item.icon" class="text-32px" />
          <CountTo :prefix="item.unit" :start-value="1" :end-value="item.value" class="text-30px" />
        </div>
      </VSheet>
    </div>
  </VCard>
</template>

<style scoped>
.stat-card {
  background-image: linear-gradient(135deg, rgb(255 255 255 / 12%), rgb(0 0 0 / 8%));
}
</style>
