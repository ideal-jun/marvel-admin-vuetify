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
  <VCard class="shadow-sm">
    <VCardText>
      <div class="flex flex-wrap items-center gap-4">
        <div class="flex-y-center flex-1 gap-2">
          <div class="size-72px shrink-0 overflow-hidden rd-1/2">
            <img src="@/assets/imgs/marvel.jpg" class="size-full" alt="marvel" />
          </div>
          <div>
            <h3 class="text-18px font-semibold">
              {{ $t('page.home.greeting', { userName: authStore.userInfo.userName }) }}
            </h3>
            <p class="text-medium-emphasis leading-30px">{{ $t('page.home.weatherDesc') }}</p>
          </div>
        </div>

        <div class="flex flex-wrap justify-end gap-4">
          <div
            v-for="item in statisticData"
            :key="item.id"
            class="flex flex-col gap-2 items-center text-right whitespace-nowrap"
          >
            <div class="text-sm opacity-60">{{ item.label }}</div>
            <div class="text-2xl font-semibold">{{ item.value }}</div>
          </div>
        </div>
      </div>
    </VCardText>
  </VCard>
</template>

<style scoped></style>
