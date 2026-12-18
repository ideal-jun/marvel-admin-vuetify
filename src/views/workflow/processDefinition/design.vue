<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref, watch, onActivated, onDeactivated, onBeforeUnmount } from 'vue';
import { useEventListener } from '@vueuse/core';
import { usePageParams } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';
import { useTabStore } from '@/store/modules/tab';
import { clientId } from '@/service/encryption';
import { getAuthorization } from '@/service/request/shared';
import { fetchDefinition } from '@/service/api/workflow';
import { proxyPattern } from '@/utils/service';

const params = usePageParams('workflow/processDefinition/design', raw =>
  typeof raw.id === 'string' && /^\d+$/.test(raw.id) ? { id: raw.id } : null
);
const { hasAuth } = useAuth();
const tabs = useTabStore();
const frame = ref<HTMLIFrameElement>();
const active = ref(true);
const src = ref('');
const loading = ref(false);
const base =
  import.meta.env.DEV && import.meta.env.VITE_HTTP_PROXY === 'Y' ? proxyPattern : import.meta.env.VITE_SERVICE_BASE_URL;

// Warm-Flow 2.1.1 按请求头名称读取同源存储，避免令牌进入地址、历史和访问日志。
let authorization: string | null = null;
function release() {
  if (authorization && localStorage.getItem('Warm-Authorization') === authorization) {
    localStorage.removeItem('Warm-Authorization');
    localStorage.removeItem('Warm-clientid');
  }
  authorization = null;
}
watch(
  [active, params],
  async ([enabled, route], _, cleanup) => {
    let stale = false;
    cleanup(() => {
      stale = true;
      release();
    });
    src.value = '';
    loading.value = false;
    if (!enabled || !route || !hasAuth('workflow:definition:query')) return;
    const url = new URL(base.replace(/\/$/, '') + '/warm-flow-ui/index.html', location.origin);
    if (url.origin !== location.origin) return;
    loading.value = true;
    const { data, error } = await fetchDefinition(route.id);
    if (stale) return;
    loading.value = false;
    if (error || !data) return;
    authorization = getAuthorization();
    if (!authorization) return;
    localStorage.setItem('Warm-Authorization', authorization);
    localStorage.setItem('Warm-clientid', clientId);
    url.searchParams.set('id', route.id);
    url.searchParams.set('disabled', String(data.isPublish !== 0 || !hasAuth('workflow:definition:edit')));
    src.value = url.href;
  },
  { immediate: true }
);
onActivated(() => {
  active.value = true;
});
onDeactivated(() => {
  active.value = false;
});
onBeforeUnmount(release);
useEventListener(window, 'pagehide', release);
useEventListener(window, 'message', event => {
  if (
    frame.value &&
    event.origin === location.origin &&
    event.source === frame.value.contentWindow &&
    event.data?.method === 'close'
  )
    tabs.removeActiveTab();
});
</script>

<template>
  <VCard class="h-full min-h-0" :loading="loading">
    <iframe
      v-if="src"
      ref="frame"
      :src="src"
      class="block size-full border-0"
      :title="$t('page.flowDefinition.designer')"
      referrerpolicy="no-referrer"
    />
    <VAlert v-else-if="!loading" type="warning" variant="tonal">
      {{ $t('page.flowDefinition.unavailable') }}
    </VAlert>
  </VCard>
</template>
