<script setup lang="ts">
import { createReusableTemplate } from '@vueuse/core';
import { useThemeStore } from '@/store/modules/theme';
import { useRouteStore } from '@/store/modules/route';

defineOptions({
  name: 'GlobalBreadcrumb'
});

const themeStore = useThemeStore();
const routeStore = useRouteStore();

interface BreadcrumbContentProps {
  breadcrumb: App.Global.Breadcrumb;
}

const [DefineBreadcrumbContent, BreadcrumbContent] = createReusableTemplate<BreadcrumbContentProps>();
</script>

<template>
  <VBreadcrumbs v-if="themeStore.header.breadcrumb.visible" class="ml-2" divider=">">
    <!-- define component start: BreadcrumbContent -->
    <DefineBreadcrumbContent v-slot="{ breadcrumb }">
      <VBtn v-if="breadcrumb.options?.length" :ripple="false" variant="text" slim class="opacity-80">
        <VIcon v-if="themeStore.header.breadcrumb.showIcon && breadcrumb.icon" :icon="breadcrumb.icon" class="mr-1" />
        {{ breadcrumb.label }}
      </VBtn>
      <VBtn v-else slim readonly>
        <VIcon v-if="themeStore.header.breadcrumb.showIcon && breadcrumb.icon" :icon="breadcrumb.icon" class="mr-1" />
        {{ breadcrumb.label }}
      </VBtn>
    </DefineBreadcrumbContent>
    <!-- define component end: BreadcrumbContent -->

    <VBreadcrumbsItem v-for="item in routeStore.breadcrumbs" :key="item.key">
      <VMenu v-if="item.options?.length" location="bottom start">
        <template #activator="{ props: activatorProps }">
          <div v-bind="activatorProps">
            <BreadcrumbContent :breadcrumb="item" />
            <VBreadcrumbsDivider divider="/" class="px-1" />
          </div>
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
      <BreadcrumbContent v-else :breadcrumb="item" />
    </VBreadcrumbsItem>
  </VBreadcrumbs>
</template>

<style scoped></style>
