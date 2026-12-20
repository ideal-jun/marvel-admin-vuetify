<script setup lang="ts">
import { useThemeStore } from '@/store/modules/theme';
import { useRouteStore } from '@/store/modules/route';

defineOptions({
  name: 'GlobalBreadcrumb'
});

const themeStore = useThemeStore();
const routeStore = useRouteStore();
</script>

<template>
  <VBreadcrumbs v-if="themeStore.header.breadcrumb.visible" class="breadcrumbs">
    <VBreadcrumbsItem v-for="(item, index) in routeStore.breadcrumbs" :key="item.key" class="crumb">
      <VMenu v-if="item.options?.length" location="bottom start">
        <template #activator="{ props: activatorProps }">
          <VBtn
            v-bind="activatorProps"
            :title="item.label"
            :aria-label="item.label"
            :ripple="false"
            variant="text"
            slim
            class="crumb-menu opacity-80"
          >
            <VIcon v-if="themeStore.header.breadcrumb.showIcon && item.icon" :icon="item.icon" class="mr-1" />
            <span class="crumb-label">{{ item.label }}</span>
            <VIcon class="crumb-more" icon="mdi-dots-horizontal" />
          </VBtn>
        </template>
        <VList density="compact" nav color="primary" prepend-gap="10" class="pa-1">
          <VListItem
            v-for="option in item.options"
            :key="option.key"
            :title="option.label"
            :prepend-icon="option.icon"
            :to="option.routePath"
            class="mt-0"
          />
        </VList>
      </VMenu>
      <span v-else class="crumb-current" :title="item.label" aria-current="page">
        <VIcon v-if="themeStore.header.breadcrumb.showIcon && item.icon" :icon="item.icon" class="mr-1" />
        <span class="crumb-label">{{ item.label }}</span>
      </span>
      <span v-if="index < routeStore.breadcrumbs.length - 1" aria-hidden="true" class="mx-1">/</span>
    </VBreadcrumbsItem>
  </VBreadcrumbs>
</template>

<style scoped>
.breadcrumbs {
  min-width: 0;
  white-space: nowrap;
  padding-inline: 0;
}
.crumb,
.crumb-menu,
.crumb-current {
  min-width: 0;
  max-width: 100%;
}
.crumb-menu :deep(.v-btn__content),
.crumb-current {
  display: flex;
  align-items: center;
  min-width: 0;
}
.crumb:last-child {
  flex-shrink: 0;
}
.crumb-current {
  font-weight: 500;
  padding-inline: 8px;
}
.crumb-label {
  overflow: hidden;
  text-overflow: ellipsis;
}
.crumb-more {
  display: none;
}
@container breadcrumb-area (max-width: 350px) {
  .crumb:not(:first-child, :last-child) .crumb-menu :deep(.v-btn__content > :not(.crumb-more)) {
    display: none;
  }
  .crumb:not(:first-child, :last-child) .crumb-more {
    display: inline-flex;
  }
}
@container breadcrumb-area (max-width: 275px) {
  .crumb:not(:last-child) {
    display: none;
  }
}
</style>
