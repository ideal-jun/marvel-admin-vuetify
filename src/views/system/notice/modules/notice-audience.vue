<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useAuth } from '@/hooks/business/auth';
import { $t } from '@/locales';
import { fetchNoticeRoles, type NoticeScope } from '@/service/api/system/notice';

import NoticeDepartmentTree from './notice-department-tree.vue';

const { hasAuth } = useAuth();
const scope = defineModel<NoticeScope>('scope', { required: true });
const targetIds = defineModel<string>('targetIds', { required: true });
const ids = computed({
  get: () => (targetIds.value ? targetIds.value.split(',') : []),
  set: (values: string[]) => {
    targetIds.value = values.join(',');
  }
});
const loading = ref(false);
const items = ref<{ value: string; title: string }[]>([]);
const labels = computed(() => ({
  ALL: $t('page.manage.system.noticeAll'),
  DEPT: $t('page.manage.system.noticeDept'),
  ROLE: $t('page.manage.system.noticeRole')
}));
watch(
  scope,
  async (target, previous, cleanup) => {
    if (previous !== undefined) ids.value = [];
    items.value = [];
    loading.value = target === 'ROLE';
    if (target !== 'ROLE') return;
    let stale = false;
    cleanup(() => {
      stale = true;
    });
    try {
      const { data, error } = await fetchNoticeRoles();
      if (!stale && !error) items.value = data.map(r => ({ value: r.roleId, title: r.roleName }));
    } finally {
      if (!stale) loading.value = false;
    }
  },
  { immediate: true, flush: 'sync' }
);
</script>

<template>
  <div>
    <VRadioGroup v-model="scope" :label="$t('page.manage.system.noticeScope')" inline hide-details>
      <VRadio
        v-for="(label, key) in labels"
        :key="key"
        class="me-4"
        :value="key"
        :label="label"
        :disabled="key !== 'ALL' && !hasAuth(`system:${key.toLowerCase()}:query`)"
      />
    </VRadioGroup>
    <NoticeDepartmentTree v-if="scope === 'DEPT'" v-model="ids" />
    <VAutocomplete
      v-else-if="scope === 'ROLE'"
      v-model="ids"
      required
      class="mt-4"
      :label="labels[scope]"
      :items="items"
      :loading="loading"
      :rules="[() => ids.length > 0 || $t('page.manage.system.noticeRequired')]"
      :hint="$t('page.manage.system.noticeRecipientHint')"
      persistent-hint
      multiple
      chips
      closable-chips
      clearable
      hide-selected
    />
  </div>
</template>
