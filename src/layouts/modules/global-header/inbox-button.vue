<script setup lang="ts">
import UnreadBadge from '@/components/business/unread-badge.vue';
import MessageDetailDialog from '@/components/business/message-detail-dialog.vue';
import { defaultMessageCategory, messageTitle } from '@/hooks/business/message';
import { useMessageStream } from '@/hooks/business/use-message-stream';
import { $t } from '@/locales';
import { computed, ref, watch, useTemplateRef } from 'vue';
import dayjs from 'dayjs';
import { useThemeStore } from '@/store/modules/theme';
import { useAuthStore } from '@/store/modules/auth';
import { useInboxStore } from '@/store/modules/inbox';
import { fetchInbox, type InboxMessage, type MessageCategory, type MessageScope } from '@/service/api/message-box';

import InboxClear from './inbox-clear.vue';

const auth = useAuthStore();
const theme = useThemeStore();
const store = useInboxStore();
const open = ref(false);
const selected = ref<InboxMessage>();
const rows = ref<InboxMessage[]>([]);
const total = ref(0);
const category = ref<MessageCategory | 'all'>('system');
const scope = ref<MessageScope>('all');
const currentCategory = computed(() => (category.value === 'all' ? undefined : category.value));
let manual = false;
const scopeOpen = ref(false);
const markOpen = ref(false);
const scopes = ['all', 'unread', 'read'] as const;
const list = useTemplateRef('list');
const categories = {
  system: { icon: 'mdi-bell-outline', color: 'primary' },
  notice: { icon: 'mdi-bullhorn-outline', color: 'warning' },
  workflow: { icon: 'mdi-clipboard-check-outline', color: 'success' }
};

function formatTime(value: string) {
  const date = dayjs(value);
  if (!date.isValid()) return value;
  if (date.isSame(dayjs(), 'day')) return date.format('HH:mm');
  return date.format(date.isSame(dayjs(), 'year') ? 'MM-DD HH:mm' : 'YYYY-MM-DD');
}

const page = ref(1);
const failed = ref(false);
const reload = ref(0);
const loading = ref(false);
const choices = computed(() => ({
  all: $t('page.inbox.all'),
  unread: $t('page.inbox.unread'),
  read: $t('page.inbox.read'),
  notice: $t('page.inbox.notice'),
  system: $t('page.inbox.system'),
  workflow: $t('page.inbox.workflow')
}));

useMessageStream(() => auth.token, store.notify);
watch(
  () => auth.token,
  () => {
    rows.value = [];
    total.value = 0;
    category.value = 'system';
    scope.value = 'all';
    page.value = 1;
    selected.value = undefined;
    open.value = false;
    store.refresh();
  },
  { immediate: true }
);
watch(open, async (visible, _, cleanup) => {
  scopeOpen.value = false;
  markOpen.value = false;
  if (!visible) return;
  let current = true;
  cleanup(() => {
    current = false;
  });
  manual = false;
  page.value = 1;
  scope.value = 'all';
  category.value = defaultMessageCategory(store.unreadByCategory);
  if ((await store.refreshCounts()) && current && !manual) {
    category.value = defaultMessageCategory(store.unreadByCategory);
  }
});
function markRead(target: MessageCategory | 'all') {
  markOpen.value = false;
  store.markAll(target === 'all' ? undefined : target);
}
function selectCategory(key: MessageCategory | 'all') {
  manual = true;
  category.value = key;
}
watch([category, scope], () => {
  page.value = 1;
  total.value = 0;
});
watch([category, scope, page], () => {
  rows.value = [];
  list.value?.scrollTo(0, 0);
});
watch([open, category, scope, page, reload, () => store.revision], async (_, __, cleanup) => {
  if (!open.value) return;
  let current = true;
  cleanup(() => {
    current = false;
  });
  failed.value = false;
  loading.value = true;
  const { data, error } = await fetchInbox(category.value, scope.value, page.value);
  if (!current) return;
  loading.value = false;
  if (error) {
    failed.value = true;
    return;
  }
  rows.value = data.rows;
  total.value = Number(data.total);
  page.value = Math.min(page.value, Math.max(1, Math.ceil(total.value / 10)));
});
function selectScope(key: (typeof scopes)[number]) {
  manual = true;
  scope.value = key;
  scopeOpen.value = false;
}

function show(item: InboxMessage) {
  selected.value = item;
  if (!item.viewed) store.mark(item.messageId);
}
</script>

<template>
  <VMenu v-model="open" location="bottom end" :offset="10" :close-on-content-click="false" :min-width="0">
    <template #activator="{ props }">
      <VBadge
        :model-value="store.unread > 0"
        :content="store.unread"
        :max="99"
        color="error"
        floating
        :offset-x="10"
        :offset-y="9"
        class="inbox-bell"
      >
        <ButtonIcon
          v-bind="props"
          :aria-label="$t('page.inbox.title')"
          :tooltip-content="open ? '' : $t('page.inbox.title')"
          :icon="open ? 'mdi-bell' : 'mdi-bell-outline'"
          :color="open ? 'primary' : undefined"
        />
      </VBadge>
    </template>
    <VCard class="inbox-panel" :rounded="theme.themeRadius" :elevation="6">
      <div class="flex-y-center pl-5 pr-3 pt-3 pb-1">
        <h2 class="m-0 text-section-title font-semibold">{{ $t('page.inbox.title') }}</h2>
        <VSpacer />
        <VMenu v-model="markOpen" location="bottom end" :offset="4" :close-on-content-click="false">
          <template #activator="{ props }">
            <VBtn
              v-bind="props"
              variant="text"
              color="primary"
              size="small"
              prepend-icon="mdi-check-all"
              append-icon="mdi-chevron-down"
              :disabled="!store.unread || store.bulkPending"
            >
              {{ $t('page.inbox.markRead') }}
            </VBtn>
          </template>
          <VList density="compact" :rounded="theme.themeRadius">
            <VListItem
              v-if="currentCategory"
              :title="
                $t('page.inbox.readCategory', {
                  name: choices[currentCategory],
                  count: store.unreadByCategory[currentCategory]
                })
              "
              :disabled="!store.unreadByCategory[currentCategory] || store.bulkPending"
              @click="markRead(currentCategory)"
            />
            <VListItem
              :title="$t('page.inbox.readAll', { count: store.unread })"
              :disabled="!store.unread || store.bulkPending"
              @click="markRead('all')"
            />
          </VList>
        </VMenu>
        <InboxClear :category="category" />
      </div>
      <div class="inbox-filters">
        <VBtn variant="text" :aria-pressed="category === 'all'" @click="selectCategory('all')">{{ choices.all }}</VBtn>
        <VBtn
          v-for="(_, key) in categories"
          :key="key"
          variant="text"
          :aria-pressed="key === category"
          @click="selectCategory(key)"
        >
          {{ choices[key] }}
          <UnreadBadge :count="store.unreadByCategory[key]" />
        </VBtn>
        <VMenu v-model="scopeOpen" location="bottom end" :offset="6" :close-on-content-click="false">
          <template #activator="{ props }">
            <VBtn v-bind="props" variant="text" append-icon="mdi-chevron-down" :aria-pressed="scope !== 'all'">
              {{ scope === 'all' ? $t('page.inbox.status') : choices[scope] }}
            </VBtn>
          </template>
          <VList density="compact" min-width="124" :rounded="theme.themeRadius">
            <VListItem
              v-for="key in scopes"
              :key="key"
              :title="choices[key]"
              color="primary"
              :active="scope === key"
              @click="selectScope(key)"
            />
          </VList>
        </VMenu>
      </div>
      <div class="relative">
        <VDivider />
        <VProgressLinear v-if="loading" absolute color="primary" height="2" indeterminate />
      </div>
      <div ref="list" class="inbox-list" :aria-busy="loading">
        <div v-if="failed" class="inbox-empty">
          <VIcon icon="mdi-cloud-alert-outline" size="32" />
          <VBtn variant="text" color="primary" @click="reload++">{{ $t('page.home.retry') }}</VBtn>
        </div>
        <template v-else-if="rows.length">
          <div v-for="item in rows" :key="item.messageId" class="inbox-row">
            <button class="inbox-item" type="button" @click="show(item)">
              <VAvatar
                v-bind="categories[item.category ?? 'system']"
                :class="{ 'opacity-60': item.viewed }"
                size="34"
                variant="tonal"
              />
              <span class="min-w-0 flex-1">
                <span
                  class="block truncate text-body-medium leading-normal"
                  :title="messageTitle(item)"
                  :class="item.viewed ? 'text-medium-emphasis' : 'font-medium'"
                >
                  {{ messageTitle(item) }}
                </span>
                <span class="mt-1 flex-y-center gap-1.5 text-body-small text-medium-emphasis">
                  <span v-if="!item.viewed" class="h-6px w-6px rounded-full bg-primary"></span>
                  {{ item.viewed ? choices.read : choices.unread }}
                  <span aria-hidden="true">·</span>
                  <time :title="item.createTime">{{ formatTime(item.createTime) }}</time>
                </span>
              </span>
            </button>
            <VBtn
              class="inbox-hide"
              icon="mdi-eye-off-outline"
              variant="text"
              density="comfortable"
              size="small"
              :title="$t('page.inbox.hide')"
              :aria-label="$t('page.inbox.hide')"
              @click="store.mark(item.messageId, true)"
            />
          </div>
        </template>
        <div v-else-if="!loading" class="inbox-empty">
          <VAvatar size="56" color="primary" variant="tonal" icon="mdi-email-check-outline" />
          {{ scope === 'all' ? $t('page.inbox.empty') : $t('page.inbox.noMatch', { status: choices[scope] }) }}
        </div>
      </div>
      <footer v-if="!failed && total > 10" class="py-2">
        <VPagination
          v-model="page"
          :length="Math.ceil(total / 10)"
          :total-visible="4"
          density="compact"
          :rounded="theme.themeRadius"
          active-color="primary"
        />
      </footer>
      <MessageDetailDialog v-model="selected" @navigate="open = false" />
    </VCard>
  </VMenu>
</template>

<style scoped>
.inbox-bell :deep(.v-badge__badge) {
  height: 16px;
  min-width: 16px;
  padding-inline: 4px;
  border-radius: 9px;
  font-size: var(--app-font-size-badge);
  font-weight: 600;
  pointer-events: none;
}
.inbox-panel {
  width: min(400px, calc(100vw - 24px));
  height: min(502px, calc(100dvh - 96px));
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(var(--v-border-color), 0.1);
}
.inbox-filters {
  display: flex;
  padding: 0 10px;
  flex-shrink: 0;
  overflow-x: auto;
}
.inbox-filters .v-btn {
  flex: 1 0 auto;
  min-width: 0;
  padding-inline: 4px;
  height: 40px;
  border-radius: 0;
  font-size: var(--app-font-size-body);
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.inbox-filters .v-btn[aria-pressed='true'] {
  color: rgb(var(--v-theme-primary));
  font-weight: 600;
  box-shadow: inset 0 -2px currentColor;
}
@media (max-width: 360px) {
  .inbox-filters {
    padding-inline: 2px;
  }
  .inbox-filters .v-btn {
    padding-inline: 2px;
  }
}
.inbox-list {
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  flex: 1;
  min-height: 0;
  padding: 5px 8px;
}
.inbox-row {
  position: relative;
  border-radius: 8px;
}
.inbox-row:hover,
.inbox-row:focus-within {
  background: rgba(var(--v-theme-primary), 0.065);
}
.inbox-item {
  display: flex;
  width: 100%;
  height: 70px;
  gap: 12px;
  align-items: center;
  text-align: start;
  padding-inline: 12px 40px;
  border: none;
  background: transparent;
  font: inherit;
  color: inherit;
  cursor: pointer;
  border-radius: inherit;
}
.inbox-hide {
  position: absolute;
  inset-inline-end: 6px;
  top: 50%;
  transform: translateY(-50%);
  opacity: 0;
  pointer-events: none;
}
.inbox-row:is(:hover, :focus-within) .inbox-hide {
  opacity: 0.75;
  pointer-events: auto;
}
.inbox-empty {
  height: 100%;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 12px;
  font-size: var(--app-font-size-body);
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
footer {
  border-top: 1px solid rgba(var(--v-border-color), 0.1);
}
@media (hover: none) {
  .inbox-hide {
    opacity: 0.6;
    pointer-events: auto;
  }
}
</style>
