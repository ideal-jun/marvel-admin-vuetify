<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue';
import type Viewer from 'viewerjs';
import { $t } from '@/locales';

defineOptions({ name: 'ImagePreview', inheritAttrs: false });

const defaultTools = ['rotateLeft', 'rotateRight', 'actualSize', 'zoomOut', 'zoomIn', 'fullscreen', 'close'] as const;
type Tool = (typeof defaultTools)[number] | 'download';

const props = withDefaults(
  defineProps<{
    src: string;
    alt?: string;
    /** 缩略图和预览图不同时指定大图地址。 */
    previewSrc?: string;
    /** 默认不显示下载。数组按顺序展示指定操作，false 隐藏工具栏。 */
    toolbar?: boolean | readonly Tool[];
    /** 仅在 toolbar 包含 download 时使用。 */
    downloadName?: string;
    width?: number;
    height?: number;
    fit?: 'contain' | 'cover';
  }>(),
  {
    toolbar: true,
    alt: '',
    previewSrc: undefined,
    downloadName: undefined,
    width: undefined,
    height: undefined,
    fit: 'contain'
  }
);
defineEmits<{ error: [event: Event] }>();

const imageUrl = computed(() => props.previewSrc || props.src);
const previewLabel = computed(() => [$t('common.preview'), props.alt].filter(Boolean).join(' '));
const opened = ref(false);
const origin = ref('center');
const fullscreen = ref(false);
const source = useTemplateRef('source');
let viewer: Viewer | undefined;

function openPreview(event: MouseEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  origin.value = `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`;
  fullscreen.value = false;
  opened.value = true;
}

// 弹层离场后才释放查看器，避免关闭动画中图片提前消失。
watch(source, async (image, _, cleanup) => {
  if (!image) return;
  const [{ default: ViewerJS }] = await Promise.all([import('viewerjs'), import('viewerjs/dist/viewer.css')]);
  if (source.value !== image) return;
  viewer = new ViewerJS(image, {
    inline: true,
    backdrop: false,
    button: false,
    toolbar: false,
    title: false,
    navbar: false,
    slideOnTouch: false,
    slideOnWheel: false,
    initialCoverage: 0.95
  });
  cleanup(() => {
    viewer?.destroy();
    viewer = undefined;
  });
});

function toggleFullscreen() {
  const image = source.value;
  if (!viewer || !image?.naturalWidth) return;
  fullscreen.value = !fullscreen.value;
  viewer.reset();
  if (fullscreen.value) {
    viewer.zoomTo(Math.min(window.innerWidth / image.naturalWidth, window.innerHeight / image.naturalHeight));
  }
}

const actions = computed(() => {
  if (props.toolbar === false) return [];
  const tools = {
    rotateLeft: { label: $t('common.rotateLeft'), icon: 'mdi-rotate-left', run: () => viewer?.rotate(-90) },
    rotateRight: { label: $t('common.rotateRight'), icon: 'mdi-rotate-right', run: () => viewer?.rotate(90) },
    actualSize: { label: $t('common.actualSize'), icon: 'mdi-aspect-ratio', run: () => viewer?.toggle() },
    zoomOut: { label: $t('common.zoomOut'), icon: 'mdi-magnify-minus-outline', run: () => viewer?.zoom(-0.25, true) },
    zoomIn: { label: $t('common.zoomIn'), icon: 'mdi-magnify-plus-outline', run: () => viewer?.zoom(0.25, true) },
    fullscreen: {
      label: fullscreen.value ? $t('icon.fullscreenExit') : $t('icon.fullscreen'),
      icon: fullscreen.value ? 'mdi-fullscreen-exit' : 'mdi-fullscreen',
      run: toggleFullscreen
    },
    download: { label: $t('common.download'), icon: 'mdi-download-outline', run: undefined },
    close: {
      label: $t('common.close'),
      icon: 'mdi-close',
      run: () => {
        opened.value = false;
      }
    }
  };
  const keys = props.toolbar === true ? defaultTools : props.toolbar;
  return keys.map(key => ({ key, ...tools[key] }));
});
</script>

<template>
  <div>
    <button
      v-bind="$attrs"
      type="button"
      class="preview-button"
      :aria-label="previewLabel"
      :title="previewLabel"
      @click.stop="openPreview"
    >
      <img
        :src="src"
        :alt="alt"
        :width="width"
        :height="height"
        :style="{ objectFit: fit }"
        @error="$emit('error', $event)"
      />
    </button>
    <VDialog v-model="opened" fullscreen :scrim="false" :aria-label="previewLabel" transition="fade-transition">
      <div
        class="viewer-shell"
        :class="{ fullscreen }"
        :style="{ '--preview-origin': origin }"
        @click.self="opened = false"
      >
        <div class="viewer-stage">
          <img :key="imageUrl" ref="source" :src="imageUrl" :alt="alt" hidden />
        </div>
        <div v-if="actions.length" class="viewer-tools" role="group" :aria-label="previewLabel">
          <VBtn
            v-for="action in actions"
            :key="action.key"
            v-tooltip:top="action.label"
            :icon="action.icon"
            :aria-label="action.label"
            :href="action.key === 'download' ? imageUrl : undefined"
            :download="action.key === 'download' ? downloadName || alt || '' : undefined"
            @click="action.run?.()"
          />
        </div>
      </div>
    </VDialog>
  </div>
</template>

<style scoped>
.preview-button {
  display: block;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: zoom-in;
}

.preview-button img {
  display: block;
  max-width: 100%;
  max-height: inherit;
  border-radius: inherit;
}

.viewer-shell {
  position: relative;
  height: 100%;
  overflow: hidden;
  background: rgb(0 0 0 / 30%);
  transition: background-color 0.2s;
}

.viewer-shell.fullscreen {
  background: #15171c;
}

.viewer-stage {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transform-origin: var(--preview-origin);
}

.viewer-stage :deep(.viewer-canvas) {
  overflow: clip;
}

.viewer-stage :deep(.viewer-canvas > img) {
  pointer-events: auto;
  cursor: grab;
}

.viewer-stage :deep(.viewer-canvas > img:active) {
  cursor: grabbing;
}

.viewer-tools {
  position: absolute;
  bottom: max(40px, env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  padding: 0 10px;
  height: 48px;
  border-radius: 24px;
  background: rgb(0 0 0 / 42%);
  color: rgb(255 255 255 / 95%);
  backdrop-filter: blur(8px);
}

.viewer-tools .v-btn {
  width: clamp(32px, 11vw, 44px);
  height: 40px;
  color: inherit;
  background: transparent;
  box-shadow: none;
}

@media (prefers-reduced-motion: no-preference) {
  .viewer-stage {
    animation: preview-in 0.25s ease-out;
    transition: transform 0.2s ease-in;
  }

  .fade-transition-leave-active .viewer-stage {
    transform: scale(0.8);
  }
}

@keyframes preview-in {
  from {
    opacity: 0;
    transform: scale(0.8);
  }
}
</style>
