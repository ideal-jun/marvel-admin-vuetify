<script setup lang="ts">
import { $t } from '@/locales';
import { ref, watch } from 'vue';
import { usePageParams, useNavigation } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';
import { fetchUserDetail } from '@/service/api';
import UserInfo from './modules/user-info.vue';

const params = usePageParams('system/user/detail', value => {
  if (typeof value.id !== 'string' || !/^\d+$/.test(value.id)) return null;
  return { id: value.id };
});
const { hasAuth } = useAuth();
const { push } = useNavigation();
const user = ref<Api.SystemManage.User | null>(null);
const loading = ref(false);
watch(
  params,
  async value => {
    user.value = null;
    loading.value = false;
    if (!value || !hasAuth('system:user:query')) return;
    loading.value = true;
    const result = await fetchUserDetail(value.id);
    if (value !== params.value) return;
    user.value = result;
    loading.value = false;
  },
  { immediate: true }
);
</script>

<template>
  <ExceptionBase v-if="!params" type="404" />
  <ExceptionBase v-else-if="!hasAuth('system:user:query')" type="403" />
  <VCard v-else :title="$t('page.manage.user.detail')" :loading="loading" class="shadow-sm overflow-y-auto">
    <template #append>
      <VBtn variant="text" prepend-icon="mdi-arrow-left" @click="push('system/user/index')">
        {{ $t('page.manage.user.backToList') }}
      </VBtn>
    </template>
    <VCardText>
      <UserInfo v-if="user" :user="user" />
      <span v-else-if="!loading">{{ $t('page.manage.user.missing') }}</span>
    </VCardText>
  </VCard>
</template>
