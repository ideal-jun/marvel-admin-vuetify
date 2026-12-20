<script setup lang="ts">
import { dialog } from '@/utils/ui';
import { computed } from 'vue';
import type { VNode } from 'vue';
import { useAppStore } from '@/store/modules/app';
import { useAuthStore } from '@/store/modules/auth';
import { useRouterPush } from '@/hooks/common/router';
import { useSvgIcon } from '@/hooks/common/icon';
import { $t } from '@/locales';

defineOptions({
  name: 'UserAvatar'
});

const app = useAppStore();
const authStore = useAuthStore();
const { routerPushByKey, toLogin } = useRouterPush();
const { SvgIconVNode } = useSvgIcon();

function loginOrRegister() {
  toLogin();
}

type DropdownKey = 'logout' | 'user-center';

type DropdownOption = {
  key: DropdownKey;
  label: string;
  icon?: () => VNode;
};

const options = computed<DropdownOption[]>(() => [
  {
    label: $t('common.userCenter'),
    key: 'user-center',
    icon: SvgIconVNode({ icon: 'mdi-account-circle-outline', fontSize: 18 })
  },
  {
    label: $t('common.logout'),
    key: 'logout',
    icon: SvgIconVNode({ icon: 'mdi-logout', fontSize: 18 })
  }
]);

async function logout() {
  const confirmed = await dialog.info({
    title: $t('common.tip'),
    content: $t('common.logoutConfirm'),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel')
  });

  if (confirmed) authStore.logout();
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
      <VBtn v-bind="activatorProps" variant="text" :icon="app.isMobile" :aria-label="authStore.userInfo.userName">
        <VIcon size="large" icon="mdi-account-circle-outline" />
        <span v-if="!app.isMobile" class="ml-2">{{ authStore.userInfo.userName }}</span>
      </VBtn>
    </template>

    <VList density="compact" nav class="pa-1" prepend-gap="10">
      <VListItem
        v-for="option in options"
        :key="option.key"
        class="mt-0"
        min-height="32"
        @click="handleDropdown(option.key)"
      >
        <template v-if="option.icon" #prepend>
          <component :is="option.icon" />
        </template>
        <VListItemTitle>{{ option.label }}</VListItemTitle>
      </VListItem>
    </VList>
  </VMenu>
</template>

<style scoped></style>
