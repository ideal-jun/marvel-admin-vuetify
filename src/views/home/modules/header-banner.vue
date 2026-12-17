<script setup lang="ts">
import { useTabStore } from '@/store/modules/tab';
import { useRouteStore } from '@/store/modules/route';
import { computed } from 'vue';
import { useAuthStore } from '@/store/modules/auth';
import avatar from '@/assets/imgs/marvel.jpg';
import { $t } from '@/locales';

defineOptions({
  name: 'HeaderBanner'
});

const authStore = useAuthStore();

const routeStore = useRouteStore();
const tabs = useTabStore();
const statisticData = computed(() => [
  { id: 0, label: $t('page.home.pages'), value: routeStore.searchMenus.length },
  { id: 1, label: $t('page.home.roles'), value: authStore.userInfo.roles.length },
  { id: 2, label: $t('page.home.tabs'), value: tabs.tabs.length }
]);
</script>

<template>
  <VCard class="shadow-sm">
    <VCardText>
      <div class="flex flex-wrap items-center gap-4">
        <div class="flex-y-center flex-1 gap-2">
          <div class="size-72px shrink-0 overflow-hidden rd-1/2">
            <img :src="authStore.userInfo.profile.avatarUrl || avatar" class="size-full object-cover" alt="" />
          </div>
          <div>
            <h3 class="text-18px font-semibold">
              {{
                $t('page.home.greeting', {
                  userName: authStore.userInfo.profile.nickName || authStore.userInfo.userName
                })
              }}
            </h3>
            <p class="text-medium-emphasis leading-30px">
              {{ authStore.userInfo.profile.deptName || authStore.userInfo.roles.join(' · ') }}
            </p>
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
