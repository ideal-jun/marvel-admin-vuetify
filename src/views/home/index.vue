<script setup lang="ts">
import HeaderBanner from './modules/header-banner.vue';
import CardData from './modules/card-data.vue';
import LineChart from './modules/line-chart.vue';
import PieChart from './modules/pie-chart.vue';
import ProjectNews from './modules/project-news.vue';
import CreativityBanner from './modules/creativity-banner.vue';
</script>

<template>
  <div class="flex-col flex-shrink-0 gap-4">
    <div>
      <VAlert type="warning" variant="tonal" :title="$t('common.tip')">
        {{ $t('page.home.branchDesc') }}
      </VAlert>
    </div>

    <HeaderBanner />
    <CardData />

    <VRow>
      <VCol cols="12" md="7">
        <VCard flat class="card-wrapper h-full">
          <LineChart />
        </VCard>
      </VCol>
      <VCol cols="12" md="5">
        <VCard flat class="card-wrapper h-full">
          <PieChart />
        </VCard>
      </VCol>
    </VRow>

    <VRow>
      <VCol cols="12" md="7">
        <ProjectNews />
      </VCol>
      <VCol cols="12" md="5">
        <CreativityBanner />
      </VCol>
    </VRow>
  </div>
</template>

<style scoped></style>
