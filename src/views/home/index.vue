<script setup lang="ts">
import { computed, watch, defineAsyncComponent, useTemplateRef } from 'vue';
import { useRouteStore } from '@/store/modules/route';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useInboxStore } from '@/store/modules/inbox';
import HeaderBanner from './modules/header-banner.vue';
import { useAuth } from '@/hooks/business/auth';
import { useNavigation } from '@/hooks/common/navigation';
import { visibleQueues } from '@/hooks/business/message';
import TaskPanel from './modules/task-panel.vue';
import MessagePanel from './modules/message-panel.vue';

const PieChart = defineAsyncComponent(() => import('./modules/pie-chart.vue'));

const auth = useAuthStore();
const inboxStore = useInboxStore();
const tasks = useTemplateRef('tasks');
const inbox = useTemplateRef('inbox');
watch(
  () => inboxStore.revision,
  () => inbox.value?.refresh()
);
watch(
  () => inboxStore.workflowRevision,
  () => tasks.value?.refresh()
);
const { hasAuth } = useAuth();
const { hasPage } = useNavigation();
const queues = computed(() => visibleQueues(hasPage, hasAuth('workflow:instance:currentList')));
const routeStore = useRouteStore();
const links = computed(() => [
  ...routeStore.searchMenus.filter(menu => !['home', 'user-center'].includes(menu.routeKey)).slice(0, 8),
  { routeKey: 'user-center', label: $t('common.userCenter'), icon: 'mdi-account-circle-outline' }
]);
const accents = ['primary', 'teal', 'blue', 'amber', 'purple', 'teal', 'blue', 'amber', 'primary'];
</script>

<template>
  <div class="dashboard shrink-0">
    <HeaderBanner class="col-span-full" />
    <TaskPanel v-if="queues.length" :key="auth.userInfo.userId" ref="tasks" class="feed-panel" :queues="queues" />
    <MessagePanel
      :key="'messages-' + auth.userInfo.userId"
      ref="inbox"
      class="feed-panel"
      :class="{ 'col-span-full': !queues.length }"
    />
    <VCard class="shadow-sm">
      <h2 class="heading">
        <VIcon icon="mdi-view-grid-outline" />
        {{ $t('page.home.links') }}
      </h2>
      <div class="shortcuts">
        <VBtn
          v-for="(item, i) in links"
          :key="item.routeKey"
          :stacked="$vuetify.display.xs"
          variant="text"
          class="shortcut"
          :to="{ name: item.routeKey }"
        >
          <template #prepend>
            <span class="tile" :class="accents[i]">
              <VIcon :icon="item.icon || 'mdi-application-outline'" size="21" />
            </span>
          </template>
          <span class="truncate">{{ item.label }}</span>
        </VBtn>
      </div>
    </VCard>
    <VCard class="shadow-sm">
      <h2 class="heading">
        <VIcon icon="mdi-chart-donut" />
        {{ $t('page.home.distribution') }}
      </h2>
      <VLazy min-height="192" :transition="false" :options="{ rootMargin: '160px' }">
        <PieChart />
      </VLazy>
    </VCard>
  </div>
</template>

<style scoped>
.feed-panel {
  height: 286px;
}
@media (max-height: 760px) {
  .feed-panel {
    height: 230px;
  }
}
.dashboard {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 16px;
}
.heading {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 16px 20px 8px;
  font-size: 17px;
  font-weight: 600;
}
.heading .v-icon {
  color: rgb(var(--v-theme-primary));
  font-size: 21px;
}
.shortcuts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  padding: 6px 16px 16px;
}
.shortcut {
  height: 56px;
  justify-content: flex-start;
  letter-spacing: 0;
  padding-inline: 8px;
  text-transform: none;
}
.shortcut :deep(.v-btn__content) {
  min-width: 0;
}
.tile {
  color: rgb(var(--v-theme-primary));
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: color-mix(in srgb, currentColor 11%, transparent);
}
.teal {
  color: #12ae97;
}
.blue {
  color: #398ae7;
}
.amber {
  color: #ed9826;
}
.purple {
  color: #9965e8;
}
@media (min-width: 960px) and (max-height: 760px) {
  .dashboard {
    gap: 12px;
  }
  .shortcut {
    height: 44px;
  }
  .heading {
    padding-top: 10px;
  }
}
@media (max-width: 959px) {
  .dashboard {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 600px) {
  .shortcuts {
    padding-inline: 8px;
  }
  .shortcut {
    justify-content: center;
    font-size: 12px;
    height: 76px;
  }
  .shortcut :deep(.v-btn__prepend) {
    margin: 0 0 5px;
  }
}
</style>
