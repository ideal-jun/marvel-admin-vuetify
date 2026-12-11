<script setup lang="ts">
import { computed } from 'vue';
import { useAuthStore } from '@/store/modules/auth';
import { $t } from '@/locales';

defineOptions({
  name: 'HeaderBanner'
});

const authStore = useAuthStore();

interface StatisticData {
  id: number;
  label: string;
  value: string;
}

const statisticData = computed<StatisticData[]>(() => [
  { id: 0, label: $t('page.home.projectCount'), value: '25' },
  { id: 1, label: $t('page.home.todo'), value: '4/16' },
  { id: 2, label: $t('page.home.message'), value: '12' }
]);
</script>

<template>
  <VCard flat class="card-wrapper">
    <VCardText>
      <div class="flex flex-wrap items-center gap-4">
        <div class="flex-y-center flex-1">
          <div class="size-72px shrink-0 overflow-hidden rd-1/2">
            <img src="@/assets/imgs/soybean.jpg" class="size-full" />
          </div>
          <div class="pl-12px">
            <h3 class="text-18px font-semibold">
              {{ $t('page.home.greeting', { userName: authStore.userInfo.userName }) }}
            </h3>
            <p class="text-#999 leading-30px">{{ $t('page.home.weatherDesc') }}</p>
          </div>
        </div>

        <div class="flex justify-end gap-8">
          <div v-for="item in statisticData" :key="item.id" class="text-right whitespace-nowrap">
            <div class="text-body-medium text-medium-emphasis">{{ item.label }}</div>
            <div class="text-4xl font-medium">{{ item.value }}</div>
          </div>
        </div>
      </div>
    </VCardText>
  </VCard>
</template>

<style scoped></style>
