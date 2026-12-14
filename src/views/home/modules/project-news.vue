<script setup lang="ts">
import { computed } from 'vue';
import { $t } from '@/locales';

defineOptions({
  name: 'ProjectNews'
});

interface NewsItem {
  id: number;
  content: string;
  time: string;
}

const newses = computed<NewsItem[]>(() => [
  { id: 1, content: $t('page.home.projectNews.desc1'), time: '2021-05-28 22:22:22' },
  { id: 2, content: $t('page.home.projectNews.desc2'), time: '2021-10-27 10:24:54' },
  { id: 3, content: $t('page.home.projectNews.desc3'), time: '2021-10-31 22:43:12' },
  { id: 4, content: $t('page.home.projectNews.desc4'), time: '2021-11-03 20:33:31' },
  { id: 5, content: $t('page.home.projectNews.desc5'), time: '2021-11-07 22:45:32' }
]);
</script>

<template>
  <VCard class="h-full shadow-sm">
    <VCardItem>
      <VCardTitle>{{ $t('page.home.projectNews.title') }}</VCardTitle>
      <template #append>
        <a class="text-primary text-sm" href="javascript:;">
          {{ $t('page.home.projectNews.moreNews') }}
        </a>
      </template>
    </VCardItem>

    <VCardText>
      <VList class="py-0">
        <VListItem v-for="item in newses" :key="item.id" class="px-0" :title="item.content" :subtitle="item.time">
          <template #prepend>
            <SoybeanAvatar class="size-48px! mr-2" />
          </template>
        </VListItem>
      </VList>
    </VCardText>
  </VCard>
</template>

<style scoped></style>
