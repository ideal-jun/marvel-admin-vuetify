<script setup lang="ts">
import { ref } from 'vue';
import { $t } from '@/locales';
import { useShortcuts } from './use-shortcuts';
import ShortcutDialog from './shortcut-dialog.vue';

const { links, tree, pages, defaults, loading, failed, saving, refresh, save } = useShortcuts();
const editing = ref(false);
const accents = ['primary', 'teal', 'blue', 'amber', 'purple', 'teal', 'blue', 'amber', 'primary'];

async function submit(keys: string[] | null) {
  if (await save(keys)) editing.value = false;
}
</script>

<template>
  <VCard class="shadow-sm">
    <div class="flex items-center gap-2 pl-5 pr-3 pt-2">
      <h2 class="flex items-center gap-2 m-0 text-section-title font-semibold">
        <VIcon size="21" color="primary" icon="mdi-view-grid-outline" />
        {{ $t('page.home.links') }}
      </h2>
      <VSpacer />
      <VBtn v-if="failed" size="small" variant="text" prepend-icon="mdi-refresh" :loading="loading" @click="refresh">
        {{ $t('page.home.retry') }}
      </VBtn>
      <VBtn
        v-else
        icon="mdi-cog-outline"
        variant="text"
        size="small"
        :title="$t('page.home.configure')"
        :aria-label="$t('page.home.configure')"
        :disabled="loading"
        @click="editing = true"
      />
    </div>
    <div v-if="links.length" class="shortcuts">
      <VBtn
        v-for="(item, i) in links"
        :key="item.routeKey"
        :stacked="$vuetify.display.xs"
        variant="text"
        class="shortcut"
        :title="item.label"
        :to="{ name: item.routeKey }"
      >
        <template #prepend>
          <span class="tile" :class="accents[i]">
            <VIcon :icon="item.icon || 'mdi-application-outline'" size="21" />
          </span>
        </template>
        <span class="truncate">{{ item.label }}</span>
      </VBtn>
    </div>

    <VCardText v-else class="flex-center flex-col gap-2 min-h-152px text-medium-emphasis">
      {{ $t('page.home.emptyLinks') }}
      <VBtn v-if="!failed" variant="tonal" color="primary" prepend-icon="mdi-plus" @click="editing = true">
        {{ $t('page.home.configure') }}
      </VBtn>
    </VCardText>
    <ShortcutDialog
      v-if="editing"
      v-model="editing"
      :tree="tree"
      :pages="pages"
      :defaults="defaults"
      :links="links"
      :saving="saving"
      @save="submit"
    />
  </VCard>
</template>

<style scoped>
.shortcuts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  padding: 6px 16px 16px;
}
.shortcut {
  height: 56px;
  justify-content: flex-start;
  letter-spacing: 0;
  padding-inline: 8px;
  text-transform: none;
}
.shortcut :deep(.v-btn__content) {
  min-width: 0;
}
.tile {
  color: rgb(var(--v-theme-primary));
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: color-mix(in srgb, currentColor 11%, transparent);
}
.teal {
  color: #12ae97;
}
.blue {
  color: #398ae7;
}
.amber {
  color: #ed9826;
}
.purple {
  color: #9965e8;
}
@media (min-width: 960px) and (max-height: 760px) {
  .shortcut {
    height: 44px;
  }
}

@media (max-width: 600px) {
  .shortcuts {
    padding-inline: 8px;
  }
  .shortcut {
    justify-content: center;
    font-size: var(--app-font-size-caption);
    height: 68px;
  }
  .shortcut :deep(.v-btn__prepend) {
    margin: 0 0 5px;
  }
}
</style>
