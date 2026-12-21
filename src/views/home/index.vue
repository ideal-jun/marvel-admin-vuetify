<script setup lang="ts">
import { computed, watch, defineAsyncComponent, useTemplateRef } from 'vue';
import ShortcutPanel from './modules/shortcut-panel.vue';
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

    <ShortcutPanel :key="'links-' + auth.userInfo.userId" class="shortcuts-panel" />
    <VCard class="shadow-sm">
      <h2 class="heading text-section-title">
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
  min-height: 180px;
  max-height: 286px;
}
@media (max-height: 760px) {
  .feed-panel {
    max-height: 230px;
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
  font-weight: 600;
}
.heading .v-icon {
  color: rgb(var(--v-theme-primary));
  font-size: 21px;
}
@media (min-width: 960px) and (max-height: 760px) {
  .dashboard {
    gap: 12px;
  }

  .heading {
    padding-top: 10px;
  }
}
@media (max-width: 959px) {
  .dashboard {
    grid-template-columns: minmax(0, 1fr);
  }
  .shortcuts-panel {
    grid-row: 2;
  }
}
</style>
