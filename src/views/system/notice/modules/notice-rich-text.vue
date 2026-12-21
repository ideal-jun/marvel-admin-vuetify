<script setup lang="ts">
import { computed, ref } from 'vue';
import type { JSONContent } from '@tiptap/core';
import { EditorContent, useEditor } from '@tiptap/vue-3';
import { StarterKit } from '@tiptap/starter-kit';
import { noticeImage } from './notice-image';
import NoticeTable from './notice-table.vue';
import { noticeTables, rowHeight, sizeRow, sizeTable } from './notice-table-tools';
import { useAuth } from '@/hooks/business/auth';
import { useNoticeImages } from '@/hooks/business/notice-images';
import { uploadFile } from '@/service/api/files';
import { exceedsUploadLimit, uploadLimitMB } from '@/utils/upload';
import { message } from '@/utils/ui';
import { $t } from '@/locales/core';
import { renderNotice } from '@/utils/notice-markdown';

const props = defineProps<{ label: string }>();
const emit = defineEmits<{ count: [value: number] }>();
const content = defineModel<string>({ required: true });
const progress = ref<number>();
const uploading = defineModel<boolean>('uploading');
const { hasAuth } = useAuth();
const { urls, resolveImages } = useNoticeImages();
const picker = ref<HTMLInputElement>();
const imageTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const canUpload = computed(() => hasAuth('system:oss:upload') && hasAuth('system:oss:query'));
const linkOpen = ref(false);
const address = ref('');
const invalid = ref(false);

const editor = useEditor({
  extensions: [
    StarterKit.configure({ link: { openOnClick: false, autolink: false } }),
    noticeTables,
    rowHeight,
    noticeImage(resolveImages, $t('common.uploadImage'))
  ],
  content: renderNotice(content.value || ''),
  enableInputRules: false,
  enablePasteRules: false,
  editorProps: {
    handlePaste(_, event) {
      const images = Array.from(event.clipboardData?.files ?? []).filter(file => file.type.startsWith('image/'));
      if (!images.length) return false;
      void sendImages(images);
      return true;
    },
    attributes: { class: 'notice-markdown', 'aria-label': props.label, role: 'textbox', 'aria-multiline': 'true' }
  },
  onCreate({ editor: instance }) {
    emit('count', Array.from(instance.state.doc.textContent).length);
  },
  onUpdate({ editor: instance }) {
    emit('count', Array.from(instance.state.doc.textContent).length);
    const { doc } = instance.state;
    const hasMedia = instance.view.dom.querySelector('img[data-oss-id], table');
    content.value = doc.textContent.trim() || hasMedia ? instance.getHTML() : '';
  }
});

async function sendImages(files: File[]) {
  const instance = editor.value;
  if (!instance || uploading.value || !files.length) return;
  if (!canUpload.value || files.some(file => !imageTypes.includes(file.type))) {
    message.error($t('request.failed'));
    return;
  }
  if (files.some(exceedsUploadLimit)) {
    message.error($t('common.uploadTooLarge', { limit: uploadLimitMB }));
    return;
  }
  const images: JSONContent[] = [];
  uploading.value = true;
  instance.setEditable(false, false);
  try {
    for (const file of files) {
      progress.value = 0;
      const { data, error } = await uploadFile(file, value => {
        progress.value = value;
      });
      if (instance.isDestroyed || error) return;
      if (!data?.url || !data.ossId) {
        message.error($t('request.failed'));
        return;
      }
      urls.set(String(data.ossId), data.url);
      images.push({ type: 'image', attrs: { 'data-oss-id': String(data.ossId), alt: file.name } });
    }
  } finally {
    if (!instance.isDestroyed) {
      uploading.value = false;
      // 只读状态插入会让 Tiptap 移除缩放手柄。恢复编辑后再一次性插入已上传的图片。
      instance.setEditable(true, false);
      if (images.length) instance.commands.insertContent(images);
      instance.commands.focus();
    }
  }
}

function selectImages() {
  const input = picker.value;
  if (!input) return;
  const files = Array.from(input.files ?? []);
  input.value = '';
  void sendImages(files);
}

function openLink() {
  address.value = editor.value?.getAttributes('link').href ?? '';
  invalid.value = false;
  linkOpen.value = true;
}

function applyLink() {
  const href = address.value.trim();
  if (!URL.canParse(href) || !['http:', 'https:'].includes(new URL(href).protocol)) {
    invalid.value = true;
    return;
  }
  const instance = editor.value;
  if (!instance) return;
  const chain = instance.chain().focus().extendMarkRange('link');
  if (instance.state.selection.empty && !instance.isActive('link')) {
    chain.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
  } else {
    chain.setLink({ href }).run();
  }
  linkOpen.value = false;
}

const actions = computed(() => {
  const e = editor.value;
  if (!e) return [];

  const chain = () => e.chain().focus();
  return [
    { text: $t('page.manage.system.noticeToolRevoke'), icon: 'undo', run: () => chain().undo().run() },
    { text: $t('page.manage.system.noticeToolNext'), icon: 'redo', run: () => chain().redo().run() },
    {
      text: $t('page.manage.system.noticeToolTitle'),
      icon: 'format-header-2',
      active: e.isActive('heading'),
      run: () => chain().toggleHeading({ level: 2 }).run()
    },
    {
      text: $t('page.manage.system.noticeToolBold'),
      icon: 'format-bold',
      active: e.isActive('bold'),
      run: () => chain().toggleBold().run()
    },
    {
      text: $t('page.manage.system.noticeToolUnderline'),
      icon: 'format-underline',
      active: e.isActive('underline'),
      run: () => chain().toggleUnderline().run()
    },
    {
      text: $t('page.manage.system.noticeToolItalic'),
      icon: 'format-italic',
      active: e.isActive('italic'),
      run: () => chain().toggleItalic().run()
    },
    {
      text: $t('page.manage.system.noticeToolStrikeThrough'),
      icon: 'format-strikethrough',
      active: e.isActive('strike'),
      run: () => chain().toggleStrike().run()
    },
    {
      text: $t('page.manage.system.noticeToolUnorderedList'),
      icon: 'format-list-bulleted',
      active: e.isActive('bulletList'),
      run: () => chain().toggleBulletList().run()
    },
    {
      text: $t('page.manage.system.noticeToolOrderedList'),
      icon: 'format-list-numbered',
      active: e.isActive('orderedList'),
      run: () => chain().toggleOrderedList().run()
    },
    {
      text: $t('page.manage.system.noticeToolQuote'),
      icon: 'format-quote-open',
      active: e.isActive('blockquote'),
      run: () => chain().toggleBlockquote().run()
    },
    {
      text: $t('page.manage.system.noticeToolLink'),
      icon: 'link-variant',
      active: e.isActive('link'),
      run: openLink
    },
    ...(canUpload.value
      ? [{ text: $t('common.uploadImage'), icon: 'image-plus-outline', run: () => picker.value?.click() }]
      : []),
    ...(e.isActive('table')
      ? [
          {
            text: $t('page.manage.system.noticeRowAdd'),
            icon: 'table-row-plus-after',
            run: () => chain().addRowAfter().run()
          },
          {
            text: $t('page.manage.system.noticeRowRemove'),
            icon: 'table-row-remove',
            run: () => chain().deleteRow().run()
          },
          {
            text: $t('page.manage.system.noticeColAdd'),
            icon: 'table-column-plus-after',
            run: () => chain().addColumnAfter().run()
          },
          {
            text: $t('page.manage.system.noticeColRemove'),
            icon: 'table-column-remove',
            run: () => chain().deleteColumn().run()
          },
          { text: $t('page.manage.system.noticeWider'), icon: 'arrow-expand-horizontal', run: () => sizeTable(e, 1.1) },
          {
            text: $t('page.manage.system.noticeNarrower'),
            icon: 'arrow-collapse-horizontal',
            run: () => sizeTable(e, 0.9)
          },
          { text: $t('page.manage.system.noticeTaller'), icon: 'arrow-expand-vertical', run: () => sizeRow(e, 12) },
          { text: $t('page.manage.system.noticeShorter'), icon: 'arrow-collapse-vertical', run: () => sizeRow(e, -12) },
          {
            text: $t('page.manage.system.deleteNoticeTable'),
            icon: 'table-remove',
            run: () => chain().deleteTable().run()
          }
        ]
      : []),
    {
      text: $t('page.manage.system.noticeToolCodeRow'),
      icon: 'code-tags',
      active: e.isActive('code'),
      run: () => chain().toggleCode().run()
    },
    {
      text: $t('page.manage.system.noticeToolCode'),
      icon: 'code-braces',
      active: e.isActive('codeBlock'),
      run: () => chain().toggleCodeBlock().run()
    },
    {
      text: $t('page.manage.system.clearFormatting'),
      icon: 'format-clear',
      run: () => chain().unsetAllMarks().clearNodes().run()
    }
  ];
});
</script>

<template>
  <div class="rich">
    <input ref="picker" type="file" hidden multiple :accept="imageTypes.join(',')" @change="selectImages" />
    <div class="tools flex flex-wrap items-center px-1 py-1">
      <VTooltip v-for="action in actions" :key="action.icon" :text="action.text" location="top" :open-delay="150">
        <template #activator="{ props: tip }">
          <VBtn
            v-bind="tip"
            :aria-label="action.text"
            :class="{
              'group-start': [
                'format-header-2',
                'format-list-bulleted',
                'link-variant',
                'table-row-plus-after'
              ].includes(action.icon)
            }"
            :icon="'mdi-' + action.icon"
            :active="action.active"
            :disabled="uploading"
            :color="action.active ? 'primary' : undefined"
            variant="text"
            size="x-small"
            rounded="sm"
            type="button"
            @mousedown.prevent
            @click="action.run()"
          />
        </template>
      </VTooltip>
      <NoticeTable v-if="editor && !editor.isActive('table')" :editor="editor" :disabled="uploading" />
    </div>
    <div v-if="linkOpen" class="tools flex flex-wrap items-center gap-1 pa-2">
      <VTextField
        v-model="address"
        autofocus
        :label="$t('page.manage.system.linkAddress')"
        placeholder="https://"
        hide-details="auto"
        :error-messages="invalid ? $t('page.manage.system.invalidLinkAddress') : ''"
        @keydown.enter.stop.prevent="applyLink"
        @keydown.esc.stop="linkOpen = false"
      />
      <VBtn size="small" color="primary" type="button" @click="applyLink">{{ $t('common.confirm') }}</VBtn>
      <VBtn
        v-if="editor?.isActive('link')"
        size="small"
        type="button"
        @click="
          editor.chain().focus().unsetLink().run();
          linkOpen = false;
        "
      >
        {{ $t('common.remove') }}
      </VBtn>
      <VBtn size="small" type="button" variant="text" @click="linkOpen = false">{{ $t('common.cancel') }}</VBtn>
    </div>
    <VProgressLinear
      v-if="uploading"
      color="primary"
      :aria-label="$t('common.uploadImage')"
      :model-value="progress"
      :indeterminate="progress === undefined || progress === 100"
    />
    <EditorContent
      class="body"
      :editor="editor"
      :data-placeholder="$t('page.manage.system.richPlaceholder')"
      :class="{ empty: editor?.isEmpty && !editor.isActive('table') }"
    />
  </div>
</template>

<style scoped>
:is(.v-dialog--fullscreen) .rich {
  height: 58dvh;
}

.rich {
  height: clamp(17rem, 36dvh, 34rem);
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
}

.tools {
  border-bottom: var(--line);
}

.tools .group-start {
  margin-inline-start: 12px;
}
.tools .group-start::before {
  content: '';
  position: absolute;
  inset-inline-start: -6px;
  height: 16px;
  border-inline-start: var(--line);
}
.body {
  position: relative;
  line-height: 1.65;
  flex: 1;
  min-height: 6rem;
  overflow: auto;
}

.body :deep(.tiptap) {
  min-height: 100%;
  padding: 1rem;
  outline: none;
}

.body :deep(.tiptap > :first-child) {
  margin-block-start: 0;
}

.empty::before {
  position: absolute;
  inset: 1rem;
  color: rgba(var(--v-theme-on-surface), 0.55);
  content: attr(data-placeholder);
  pointer-events: none;
}

.body :deep([data-resize-wrapper]) {
  max-width: 100%;
  min-width: 0;
}

.body :deep([data-resize-handle]) {
  width: 12px;
  height: 12px;
  border: 2px solid rgb(var(--v-theme-surface));
  border-radius: 3px;
  background: rgb(var(--v-theme-primary));
  box-shadow: 0 0 0 1px rgb(var(--v-theme-primary));
  touch-action: none;
  cursor: nwse-resize;
  visibility: hidden;
}

.body :deep([data-resize-handle='left']),
.body :deep([data-resize-handle='right']) {
  height: 22px;
  margin-block: auto;
  cursor: ew-resize;
}

.body :deep([data-resize-handle='top-right']),
.body :deep([data-resize-handle='bottom-left']) {
  cursor: nesw-resize;
}

.body
  :deep(:is([data-resize-wrapper]:hover, .ProseMirror-selectednode, [data-resize-state='true']) [data-resize-handle]) {
  visibility: visible;
}

.body :deep([data-resize-wrapper]:hover),
.body :deep(.ProseMirror-selectednode [data-resize-wrapper]),
.body :deep([data-resize-state='true'] [data-resize-wrapper]) {
  outline: 2px solid rgb(var(--v-theme-primary));
}

.body :deep(.tableWrapper) {
  overflow-x: auto;
  position: relative;
  padding: 2px 9px 10px 1px;
}

.body :deep(.table-grip),
.body :deep(.row-grip) {
  position: absolute;
  touch-action: none;
  user-select: none;
  z-index: 2;
}

.body :deep(.table-grip) {
  width: 14px;
  height: 14px;
  transform: translate(-50%, -50%);
  background: rgb(var(--v-theme-primary));
  border: 2px solid rgb(var(--v-theme-surface));
  border-radius: 3px;
  box-shadow: 0 0 0 1px rgb(var(--v-theme-primary));
  cursor: nwse-resize;
  z-index: 3;
}

.body :deep(.row-grip) {
  height: 8px;
  transform: translateY(-50%);
  cursor: row-resize;
}

.body :deep(.row-grip:is(:hover, .dragging)) {
  background: linear-gradient(transparent 30%, rgb(var(--v-theme-primary)) 30% 70%, transparent 70%);
}

.body :deep(.column-resize-handle) {
  position: absolute;
  inset: 0 -2px 0 auto;
  width: 4px;
  background: rgb(var(--v-theme-primary));
  pointer-events: none;
  z-index: 1;
}

.body :deep(.resize-cursor) {
  cursor: col-resize;
}

.body :deep(.selectedCell) {
  background: rgba(var(--v-theme-primary), 0.12);
}
</style>
