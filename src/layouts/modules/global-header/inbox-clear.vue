<script setup lang="ts">
import { computed, ref } from 'vue';
import { useDisplay } from 'vuetify';
import { clearTarget } from '@/hooks/business/message';
import { $t } from '@/locales';
import type { ClearTarget } from '@/service/api/message-box';
import { useInboxStore } from '@/store/modules/inbox';
import { useThemeStore } from '@/store/modules/theme';
import { message } from '@/utils/ui';

const props = defineProps<{ category: ClearTarget['scope'] }>();
const theme = useThemeStore();
const store = useInboxStore();
const { mobile } = useDisplay();
const menu = ref(false);
const target = ref<ClearTarget>();
const filters = ['all', 'read', 'unread'] as const;
const options = computed(() => filters.map(filter => clearTarget(store.summary, props.category, filter)));
function title(scope: ClearTarget['scope']) {
  return scope === 'all'
    ? $t('page.inbox.clearAll')
    : $t('page.inbox.clearCategory', { name: $t(`page.inbox.${scope}`) });
}

function choose(value: ClearTarget) {
  menu.value = false;
  if (!value.total || store.bulkPending) return;
  if (value.unread > 0) target.value = value;
  else execute(value);
}
async function execute(snapshot: ClearTarget) {
  if (store.bulkPending) return;
  const success = await store.clear(snapshot);
  target.value = undefined;
  if (success) message.success($t('page.inbox.cleared', { count: snapshot.total }));
}
</script>

<template>
  <VMenu v-model="menu" location="bottom end" :offset="4" :close-on-content-click="false">
    <template #activator="{ props: trigger }">
      <VBtn
        v-bind="trigger"
        class="inbox-clear"
        variant="text"
        size="small"
        :icon="mobile ? 'mdi-delete-sweep-outline' : undefined"
        :prepend-icon="mobile ? undefined : 'mdi-delete-sweep-outline'"
        :append-icon="mobile ? undefined : 'mdi-chevron-down'"
        :aria-label="$t('page.inbox.clearTitle')"
        :disabled="!options[0].total || store.bulkPending"
      >
        <VIcon v-if="mobile" icon="mdi-delete-sweep-outline" />
        <template v-else>{{ $t('page.inbox.clear') }}</template>
      </VBtn>
    </template>
    <VList density="compact" min-width="156" :rounded="theme.themeRadius">
      <VListSubheader>{{ title(category) }}</VListSubheader>
      <VListItem
        v-for="item in options"
        :key="item.filter"
        :title="$t(`page.inbox.${item.filter}`)"
        :disabled="!item.total || store.bulkPending"
        @click="choose(item)"
      >
        <template #append>
          <span class="text-medium-emphasis tabular-nums">{{ item.total }}</span>
        </template>
      </VListItem>
    </VList>
  </VMenu>
  <AppDialog
    :model-value="!!target"
    :title="target ? title(target.scope) : $t('page.inbox.clearTitle')"
    :max-width="400"
    :resizable="false"
    :fullscreenable="false"
    :loading="store.bulkPending"
    @update:model-value="target = undefined"
  >
    <template v-if="target" #title>
      <span class="flex items-center gap-3">
        <VAvatar color="error" variant="tonal" size="32" aria-hidden="true">
          <VIcon icon="mdi-delete-sweep-outline" size="20" />
        </VAvatar>
        <span class="truncate">{{ title(target.scope) }}</span>
      </span>
    </template>
    <template v-if="target">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
        <strong class="font-medium">
          {{
            $t(target.filter === 'unread' ? 'page.inbox.clearUnread' : 'page.inbox.clearQuestion', {
              count: target.total
            })
          }}
        </strong>
        <VChip v-if="target.filter === 'all'" size="small" color="error" variant="tonal" class="font-medium">
          {{ $t('page.inbox.clearWarning', { count: target.unread }) }}
        </VChip>
      </div>
      <div class="mt-2 text-medium-emphasis">{{ $t('page.inbox.clearIrreversible') }}</div>
    </template>
    <template #footer="{ cancel }">
      <VBtn variant="outlined" class="clear-cancel" :disabled="store.bulkPending" @click="cancel">
        {{ $t('common.cancel') }}
      </VBtn>
      <VBtn variant="flat" color="error" :loading="store.bulkPending" @click="target && execute(target)">
        {{ $t('page.inbox.clearConfirm') }}
      </VBtn>
    </template>
  </AppDialog>
</template>

<style scoped>
.clear-cancel {
  color: rgb(var(--v-theme-on-surface));
  border-color: rgba(var(--v-border-color), var(--v-border-opacity));
}
.inbox-clear {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.inbox-clear:is(:hover, :focus-visible) {
  color: rgb(var(--v-theme-error));
}
</style>
