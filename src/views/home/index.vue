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
const links = computed(() => routeStore.searchMenus.filter(menu => menu.routeKey !== 'home').slice(0, 8));
</script>

<template>
  <div class="flex-col shrink-0 gap-4">
    <HeaderBanner />
    <VRow :key="auth.userInfo.userId">
      <VCol v-if="queues.length" cols="12" md="7">
        <TaskPanel ref="tasks" :queues="queues" />
      </VCol>
      <VCol cols="12" :md="queues.length ? 5 : 12">
        <MessagePanel ref="inbox" />
      </VCol>
    </VRow>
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
        <VCard class="h-full shadow-sm" :title="$t('page.home.distribution')">
          <VCardText>
            <VLazy height="360" :transition="false" :options="{ rootMargin: '160px' }">
              <PieChart />
            </VLazy>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>
  </div>
</template>
