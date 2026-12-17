<script setup lang="ts">
import { computed } from 'vue';
import { useRouteStore } from '@/store/modules/route';
import { $t } from '@/locales';
import HeaderBanner from './modules/header-banner.vue';
import PieChart from './modules/pie-chart.vue';

const routeStore = useRouteStore();
const links = computed(() => routeStore.searchMenus.filter(menu => menu.routeKey !== 'home').slice(0, 8));
</script>

<template>
  <div class="flex-col shrink-0 gap-4">
    <HeaderBanner />
    <VRow>
      <VCol cols="12" md="7">
        <VCard class="h-full shadow-sm" :title="$t('page.home.links')">
          <VList>
            <VListItem
              v-for="item in links"
              :key="item.key"
              :title="item.label"
              :prepend-icon="item.icon"
              :to="{ name: item.routeKey }"
              append-icon="mdi-chevron-right"
            />
            <VListItem
              :title="$t('common.userCenter')"
              prepend-icon="mdi-account-circle-outline"
              :to="{ name: 'user-center' }"
              append-icon="mdi-chevron-right"
            />
          </VList>
        </VCard>
      </VCol>
      <VCol cols="12" md="5">
        <PieChart />
      </VCol>
    </VRow>
  </div>
</template>
