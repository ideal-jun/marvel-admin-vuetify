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
  <VCard class="welcome shadow-sm">
    <div class="relative flex flex-wrap items-center gap-5">
      <div class="flex items-center gap-4 min-w-0">
        <VAvatar
          size="60"
          rounded="circle"
          class="ring-3 ring-white/80 shadow-sm"
          :image="authStore.userInfo.profile.avatarUrl || avatar"
        />
        <div class="min-w-0">
          <h1 class="m-0 text-page-title font-semibold break-words">
            {{
              $t('page.home.greeting', { userName: authStore.userInfo.profile.nickName || authStore.userInfo.userName })
            }}
          </h1>
          <div class="mt-1 flex items-center gap-1 text-sm text-medium-emphasis">
            <VIcon icon="mdi-domain" size="16" />
            {{ authStore.userInfo.profile.deptName || authStore.userInfo.roles.join(' · ') }}
          </div>
        </div>
      </div>
      <div class="stats grid grid-cols-3">
        <div v-for="item in statisticData" :key="item.id" class="text-center">
          <div class="text-2xl font-semibold">{{ item.value }}</div>
          <div class="text-xs text-medium-emphasis">{{ item.label }}</div>
        </div>
      </div>
    </div>
  </VCard>
</template>

<style scoped>
.welcome {
  container-type: inline-size;
  padding: clamp(14px, 10vh - 58px, 30px) 24px;
  background-image: linear-gradient(100deg, transparent, rgba(var(--v-theme-primary), 0.15));
}
.welcome::before {
  content: '';
  position: absolute;
  inset: 0 0 0 60%;
  background: url('./landscape.svg') right bottom / 100% auto no-repeat;
  mask-image: linear-gradient(to right, transparent, black 38%);
}
.v-theme--dark .welcome::before {
  opacity: 0.55;
}
.stats {
  width: 32%;
  margin-left: auto;
  margin-right: 34%;
}
.stats > div + div {
  border-left: 1px solid rgba(var(--v-theme-on-surface), 0.12);
}
@container (max-width: 880px) {
  .stats {
    width: 43%;
    margin-right: 16%;
  }
}
@container (max-width: 660px) {
  .stats {
    width: 100%;
    margin: 0;
  }
}
@media (max-width: 1199px) {
  .welcome::before {
    opacity: 0.26;
  }
  .welcome {
    padding: 20px 16px;
  }
}
</style>
