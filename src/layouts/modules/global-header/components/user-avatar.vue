<script setup lang="ts">
import { computed } from 'vue';
import type { VNode } from 'vue';
import { useAuthStore } from '@/store/modules/auth';
import { useRouterPush } from '@/hooks/common/router';
import { useSvgIcon } from '@/hooks/common/icon';
import { $t } from '@/locales';

defineOptions({
  name: 'UserAvatar'
});

const authStore = useAuthStore();
const { routerPushByKey, toLogin } = useRouterPush();
const { SvgIconVNode } = useSvgIcon();

function loginOrRegister() {
  toLogin();
}

type DropdownKey = 'logout';

type DropdownOption = {
  key: DropdownKey;
  label: string;
  icon?: () => VNode;
};

const options = computed<DropdownOption[]>(() => [
  {
    label: $t('common.logout'),
    key: 'logout',
    icon: SvgIconVNode({ icon: 'mdi-logout', fontSize: 18 })
  }
]);

async function logout() {
  const confirmed = await window.$dialog?.info({
    title: $t('common.tip'),
    content: $t('common.logoutConfirm'),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel')
  });

  if (confirmed) authStore.resetStore();
}

function handleDropdown(key: DropdownKey) {
  if (key === 'logout') {
    logout();
  } else {
    // If your other options are jumps from other routes, they will be directly supported here
    routerPushByKey(key);
  }
}
</script>

<template>
  <VBtn v-if="!authStore.isLogin" variant="text" @click="loginOrRegister">
    {{ $t('page.login.common.loginOrRegister') }}
  </VBtn>

  <VMenu v-else location="bottom end">
    <template #activator="{ props: activatorProps }">
      <VBtn v-bind="activatorProps" variant="text" class="px-2">
        <SvgIcon icon="mdi-account-circle-outline" class="text-icon-large" />
        <span class="text-16px font-medium">{{ authStore.userInfo.userName }}</span>
      </VBtn>
    </template>

    <VList density="compact" nav class="py-1">
      <VListItem v-for="option in options" :key="option.key" @click="handleDropdown(option.key)">
        <template v-if="option.icon" #prepend>
          <component :is="option.icon" />
        </template>
        <VListItemTitle>{{ option.label }}</VListItemTitle>
      </VListItem>
    </VList>
  </VMenu>
</template>

<style scoped></style>
