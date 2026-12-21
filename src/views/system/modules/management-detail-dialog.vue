<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import { useDialogContent } from '@/hooks/common/dialog-content';
import { $t } from '@/locales';
import { formatCell, type Row } from './resources';
import type { useDefinition } from './dictionaries';

const NoticeMarkdown = defineAsyncComponent(() => import('@/components/business/notice-markdown.vue'));
defineProps<{ spec: ReturnType<typeof useDefinition> }>();
const selection = defineModel<Row>();
const { content: detail, afterLeave } = useDialogContent(selection);
</script>

<template>
  <VDialog
    :model-value="!!selection"
    max-width="720"
    scrollable
    @update:model-value="selection = undefined"
    @after-leave="afterLeave"
  >
    <VCard v-if="detail" :title="$t('page.manage.system.detail', { name: spec.title })">
      <VCardText>
        <slot :row="detail" />
        <AppDescriptions rows>
          <AppDescriptionsItem
            v-for="f in [...spec.fields, ...spec.display.filter(d => !spec.fields.some(x => x.key === d.key))]"
            :key="f.key"
            :label="f.label"
          >
            <NoticeMarkdown v-if="f.key === 'noticeContent'" :content="String(detail.noticeContent ?? '')" />
            <slot v-else :name="`field-${f.key}`" :row="detail">
              <span>{{ f.kind === 'secret' ? '••••••' : formatCell(f, detail) }}</span>
            </slot>
          </AppDescriptionsItem>
        </AppDescriptions>
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn @click="selection = undefined">{{ $t('common.close') }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>
