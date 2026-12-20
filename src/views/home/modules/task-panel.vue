<script setup lang="ts">
import { computed, nextTick, onDeactivated, ref, shallowRef } from 'vue';
import { fetchWorkItems, type WorkItem } from '@/service/api/workflow-runtime';
import { useNavigation } from '@/hooks/common/navigation';
import { $t } from '@/locales';
import { message } from '@/utils/ui';
import type WorkDialog from '@/views/workflow/modules/work-dialog.vue';
import { statusLabel } from '@/views/workflow/modules/runtime';
import type { visibleQueues, PersonalQueue } from '@/hooks/business/message';
import { useDashboard } from './use-dashboard';

const props = defineProps<{ queues: ReturnType<typeof visibleQueues> }>();
const { push } = useNavigation();
const dialogComponent = shallowRef<typeof WorkDialog>();
const dialog = shallowRef<InstanceType<typeof WorkDialog>>();
const active = ref<PersonalQueue>(props.queues[0].key);
const current = computed(() => props.queues.find(q => q.key === active.value));
const { data, loading, failed, refresh } = useDashboard(async () => {
  const entries = await Promise.all(
    props.queues.map(async item => {
      const result = await fetchWorkItems(item.key, { pageNum: 1, pageSize: 3 });
      return [item.key, result.error ? null : result.data] as const;
    })
  );
  return Object.fromEntries(entries);
});
const list = computed(() => data.value?.[active.value]);

// 首次点击才加载审批表单。离开首页或切换任务标签后忽略尚未完成的打开请求。
let pending: WorkItem | undefined;
onDeactivated(() => {
  pending = undefined;
});

async function openTask(item: WorkItem) {
  const queue = active.value;
  if (!dialogComponent.value) {
    pending = item;
    try {
      const module = await import('@/views/workflow/modules/work-dialog.vue');
      if (pending !== item || active.value !== queue) return;
      dialogComponent.value = module.default;
      await nextTick();
    } catch {
      if (pending === item) message.error($t('page.home.retry'));
      return;
    } finally {
      if (pending === item) pending = undefined;
    }
  }
  await dialog.value?.open(item, queue);
}

defineExpose({ refresh });
</script>

<template>
  <VCard class="shadow-sm flex flex-col" :loading="loading">
    <VCardItem class="shrink-0 pl-4 pr-2 pt-2 pb-0">
      <div class="flex items-center gap-2 text-section-title font-semibold">
        <VIcon color="primary" icon="mdi-checkbox-marked-circle-outline" size="20" />
        {{ $t('page.home.tasks') }}
      </div>
      <template #append>
        <VBtn
          variant="text"
          size="small"
          density="comfortable"
          icon="mdi-refresh"
          :aria-label="$t('common.refresh')"
          :disabled="loading"
          @click="refresh"
        />
        <VBtn v-if="current" variant="text" size="small" append-icon="mdi-chevron-right" @click="push(current.page)">
          {{ $t('page.home.viewAll') }}
        </VBtn>
      </template>
    </VCardItem>
    <VTabs v-model="active" class="shrink-0 px-1" color="primary" density="compact">
      <VTab v-for="item in queues" :key="item.key" min-width="0" class="px-3" :value="item.key">
        {{ $t(`page.home.${item.key}`) }} {{ data?.[item.key]?.total ?? '—' }}
      </VTab>
    </VTabs>
    <VDivider />
    <VCardText v-if="failed || list === null" class="text-center">
      <VBtn variant="text" @click="refresh">{{ $t('page.home.retry') }}</VBtn>
    </VCardText>
    <VList v-else-if="list?.rows.length" class="min-h-0 flex-1 overflow-y-auto" lines="two" density="compact">
      <VListItem
        v-for="item in list.rows"
        :key="item.id"
        :title="item.flowName"
        :subtitle="
          [item.nodeName, item.createByName, item.flowStatusName || statusLabel(item.flowStatus)]
            .filter(Boolean)
            .join(' · ')
        "
        @click="openTask(item)"
      >
        <template #append>
          <span class="text-body-medium text-medium-emphasis">
            {{ (active === 'done' ? item.updateTime || item.createTime : item.createTime)?.slice(5, 16) }}
          </span>
          <VIcon icon="mdi-chevron-right" size="small" />
        </template>
      </VListItem>
    </VList>
    <VCardText
      v-else-if="!loading"
      class="flex flex-col items-center justify-center gap-2 text-sm text-medium-emphasis"
    >
      <VAvatar color="primary" variant="tonal" size="52" icon="mdi-clipboard-check-outline" />
      {{ $t('page.home.noTasks') }}
    </VCardText>
    <component :is="dialogComponent" v-if="dialogComponent" ref="dialog" @saved="refresh" />
  </VCard>
</template>
