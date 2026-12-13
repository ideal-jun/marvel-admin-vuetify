<script setup lang="ts">
import { createReusableTemplate } from '@vueuse/core';
import type { RouteKey } from '@elegant-router/types';
import { useThemeStore } from '@/store/modules/theme';
import { useRouteStore } from '@/store/modules/route';
import { useRouterPush } from '@/hooks/common/router';

defineOptions({
  name: 'GlobalBreadcrumb'
});

const themeStore = useThemeStore();
const routeStore = useRouteStore();
const { routerPushByKey } = useRouterPush();

interface BreadcrumbContentProps {
  breadcrumb: App.Global.Menu;
}

const [DefineBreadcrumbContent, BreadcrumbContent] = createReusableTemplate<BreadcrumbContentProps>();

function handleClickMenu(key: RouteKey) {
  routerPushByKey(key);
}
</script>

<template>
  <VBreadcrumbs v-if="themeStore.header.breadcrumb.visible" class="ml-3">
    <!-- define component start: BreadcrumbContent -->
    <DefineBreadcrumbContent v-slot="{ breadcrumb }">
      <div class="i-flex-y-center align-middle">
        <SvgIcon
          v-if="themeStore.header.breadcrumb.showIcon && (breadcrumb.icon || breadcrumb.localIcon)"
          :icon="breadcrumb.icon"
          :local-icon="breadcrumb.localIcon"
          class="mr-1 text-icon"
        />
        {{ breadcrumb.label }}
      </div>
    </DefineBreadcrumbContent>
    <!-- define component end: BreadcrumbContent -->

    <VBreadcrumbsItem v-for="item in routeStore.breadcrumbs" :key="item.key">
      <VMenu v-if="item.options?.length" location="bottom start">
        <template #activator="{ props: activatorProps }">
          <div v-bind="activatorProps">
            <BreadcrumbContent :breadcrumb="item" />
          </div>
        </template>
        <VList density="compact" nav class="py-1">
          <VListItem
            v-for="option in item.options"
            :key="option.key"
            :title="option.label"
            @click="handleClickMenu(option.routeKey)"
          />
        </VList>
      </VMenu>
      <BreadcrumbContent v-else :breadcrumb="item" />
    </VBreadcrumbsItem>
  </VBreadcrumbs>
</template>

<style scoped></style>
