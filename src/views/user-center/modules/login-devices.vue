<script setup lang="ts">
import { message } from '@/utils/ui';
import { ref, onMounted } from 'vue';
import { useAuthStore } from '@/store/modules/auth';
import { formatTimestamp } from '@/utils/timestamp';
import { fetchSessions, logoutSession, type Session } from '@/service/api/monitor/online';
import { $t } from '@/locales';
import { confirmAction } from '../../system/modules/actions';
const auth = useAuthStore();
const sessions = ref<Session[]>([]);
const loading = ref(false);
const busy = ref(false);
async function load() {
  if (loading.value) return;
  loading.value = true;
  try {
    const { data, error } = await fetchSessions('self');
    if (!error) sessions.value = data.rows.filter(Boolean).sort((a, b) => Number(b.loginTime) - Number(a.loginTime));
  } finally {
    loading.value = false;
  }
}
async function signOut(item: Session) {
  if (!item.tokenId || item.tokenId === auth.token || busy.value) return;
  if (
    !(await confirmAction(
      $t('page.userCenter.deviceQuestion', { device: [item.browser, item.os, item.ipaddr].filter(Boolean).join(' · ') })
    ))
  )
    return;
  busy.value = true;
  try {
    const { error } = await logoutSession(item.tokenId, 'self');
    if (!error) {
      message.success($t('page.userCenter.deviceRemoved'));
      await load();
    }
  } finally {
    busy.value = false;
  }
}
onMounted(load);
</script>

<template>
  <VCardText>
    <div class="flex items-center justify-end">
      <VBtn variant="text" prepend-icon="mdi-refresh" :loading="loading" :disabled="busy" @click="load">
        {{ $t('common.refresh') }}
      </VBtn>
    </div>
    <VList lines="three">
      <VListItem
        v-for="item in sessions"
        :key="item.tokenId"
        :prepend-icon="item.deviceType === 'pc' ? 'mdi-monitor' : 'mdi-cellphone'"
        :title="[item.browser, item.os].filter(Boolean).join(' · ') || item.deviceType"
      >
        <div class="text-body-medium text-medium-emphasis">
          {{ [item.ipaddr, item.loginLocation].filter(Boolean).join(' · ') }}
        </div>
        <div class="text-body-medium text-medium-emphasis">{{ formatTimestamp(item.loginTime) }}</div>
        <template #append>
          <VChip v-if="item.tokenId === auth.token" size="small" color="primary">
            {{ $t('page.userCenter.currentDevice') }}
          </VChip>
          <VBtn v-else variant="text" color="error" :disabled="busy || loading || !item.tokenId" @click="signOut(item)">
            {{ $t('page.userCenter.signOutDevice') }}
          </VBtn>
        </template>
      </VListItem>
    </VList>
    <AppEmptyState
      v-if="!loading && !sessions.length"
      class="py-4"
      icon="mdi-devices"
      :text="$t('page.userCenter.noDevices')"
    />
  </VCardText>
</template>
