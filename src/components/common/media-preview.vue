<script lang="ts">
export interface MediaSource {
  name: string;
  type: 'audio' | 'video';
  src: string;
}
</script>

<script setup lang="ts">
import { computed, ref, watch, useTemplateRef, watchEffect, type VNode } from 'vue';
import { useDialogContent } from '@/hooks/common/dialog-content';
import { $t } from '@/locales';
import { useThemeStore } from '@/store/modules/theme';
import { message } from '@/utils/ui';
import MediaRateMenu from './media-rate-menu.vue';

const videoSlider = { color: 'primary', trackColor: '#fff', hideDetails: true, thumbSize: 16 };
const videoControlDefaults = {
  VIconBtn: { color: 'primary', rounded: 'lg', size: 36, variant: 'flat' },
  VSlider: videoSlider,
  VMediaVolume: { VSlider: videoSlider }
};

const theme = useThemeStore();
const selection = defineModel<MediaSource>();
const { content, afterLeave } = useDialogContent(selection);
const rate = ref(1);
const playing = ref(false);
const failed = ref(false);
const mini = ref(false);
const isVideo = computed(() => content.value?.type === 'video');
const aspectRatio = ref(16 / 9);
const maxWidth = computed(() => {
  if (!isVideo.value) return 360;
  if (failed.value) return 480;
  if (mini.value) return aspectRatio.value < 1 ? 'min(320px, 80vw)' : 'min(360px, 80vw)';
  return `min(960px, ${80 * aspectRatio.value}dvh)`;
});

function updateAspectRatio(event: Event) {
  const video = event.target;
  if (video instanceof HTMLVideoElement && video.videoWidth && video.videoHeight) {
    aspectRatio.value = video.videoWidth / video.videoHeight;
  }
}

// VVideo 未提供 playbackRate 属性，使用它公开的原生视频元素。
const player = useTemplateRef<{ video?: HTMLVideoElement; togglePictureInPicture: () => Promise<void> }>('player');
// 部分内置浏览器声明支持画中画，但实际请求时会抛出 NotSupportedError。
async function togglePip() {
  const current = player.value;
  if (!current?.video) return;
  if (mini.value || !document.pictureInPictureEnabled || !current.video.requestPictureInPicture) {
    mini.value = !mini.value;
    return;
  }
  try {
    await current.togglePictureInPicture();
  } catch (error) {
    if (current !== player.value || !selection.value) return;
    if (error instanceof DOMException && error.name === 'NotSupportedError') {
      mini.value = true;
    } else {
      message.warning($t('common.pictureInPictureFailed'));
    }
  }
}

function pipLabel(active: boolean) {
  return $t(active || mini.value ? 'common.exitPictureInPicture' : 'common.pictureInPicture');
}

watchEffect(() => {
  const video = player.value?.video;
  if (video) {
    video.defaultPlaybackRate = rate.value;
    video.playbackRate = rate.value;
  }
});

// 先断开媒体地址，避免播放器卸载时重置 srcObject 又触发一次下载。
function releaseMedia({ el }: VNode) {
  const media = el?.querySelector('audio, video') as HTMLMediaElement | null;
  if (!media) return;
  media.pause();
  media.removeAttribute('src');
  media.querySelector('source')?.removeAttribute('src');
  media.load();
}

watch(selection, file => {
  playing.value = false;
  if (file) {
    mini.value = false;
    failed.value = false;
    aspectRatio.value = 16 / 9;
    rate.value = 1;
  }
});
</script>

<template>
  <VDialog
    v-if="content"
    :model-value="!!selection"
    :max-width="maxWidth"
    :class="{ 'video-mini': mini }"
    :scrim="!mini"
    :persistent="mini"
    :no-click-animation="mini"
    :retain-focus="!mini"
    :scroll-strategy="mini ? 'none' : 'block'"
    :aria-modal="!mini"
    :content-props="{ 'aria-label': content.name }"
    @update:model-value="selection = undefined"
    @after-leave="afterLeave"
  >
    <VSheet
      :key="content.src"
      class="relative overflow-hidden"
      :color="isVideo ? '#000' : 'surface'"
      :rounded="isVideo ? 'lg' : theme.themeRadius"
      elevation="2"
      @error.capture="failed = true"
      @vue:before-unmount="releaseMedia"
    >
      <div class="flex items-center gap-1" :class="isVideo && !failed ? 'video-header' : 'pl-6 pr-3 py-3'">
        <span class="min-w-0 flex-1 truncate text-body-2 font-medium" :title="content.name">{{ content.name }}</span>
        <MediaRateMenu v-if="!failed" v-model="rate" />
        <VBtn
          icon="mdi-close"
          :aria-label="$t('common.close')"
          :title="$t('common.close')"
          variant="text"
          size="small"
          @click="selection = undefined"
        />
      </div>
      <div v-if="failed" class="flex-center flex-col gap-3 px-6 pb-6">
        {{ $t('common.mediaUnavailable') }}
        <slot name="fallback" :file="content" />
      </div>
      <VVideo
        v-else-if="isVideo"
        ref="player"
        v-model:playing="playing"
        :src="content.src"
        :aspect-ratio="aspectRatio"
        class="video-player"
        theme="dark"
        eager
        preload="metadata"
        hide-overlay
        pills
        @loadedmetadata="updateAspectRatio"
      >
        <template #controls="controls">
          <VDefaultsProvider :defaults="videoControlDefaults">
            <div class="video-actions flex items-center w-full min-w-0">
              <VIconBtn
                v-tooltip:top="controls.labels.playAction"
                :aria-label="controls.labels.playAction"
                :icon="controls.playing ? 'mdi-pause' : 'mdi-play'"
                @click="controls.playing ? controls.pause() : controls.play()"
              />
              <VSlider
                class="min-w-0 flex-1"
                :aria-label="controls.labels.seek"
                :model-value="controls.progress"
                no-keyboard
                @update:model-value="controls.skipTo"
              />
              <VMediaVolume
                v-model="controls.volume.value"
                :muted="controls.muted"
                :label="controls.labels.volumeAction"
                :slider-props="{ width: 'clamp(88px, 16cqw, 100px)' }"
                inline
                @update:muted="controls.toggleMuted"
              />
              <VIconBtn
                v-tooltip:top="pipLabel(controls.pictureInPicture)"
                :aria-label="pipLabel(controls.pictureInPicture)"
                :icon="
                  controls.pictureInPicture || mini
                    ? 'mdi-picture-in-picture-bottom-right'
                    : 'mdi-picture-in-picture-bottom-right-outline'
                "
                @click="togglePip"
              />
              <VIconBtn
                v-tooltip:top="controls.labels.fullscreenAction"
                :aria-label="controls.labels.fullscreenAction"
                :icon="controls.fullscreen ? '$fullscreenExit' : '$fullscreen'"
                @click="controls.toggleFullscreen"
              />
            </div>
          </VDefaultsProvider>
        </template>
      </VVideo>
      <VAudio
        v-else
        v-model:playing="playing"
        :src="content.src"
        :playback-rate="rate"
        :actions="['play', '-', 'volume']"
        :gap="[0, 12]"
        :progress-props="{ color: 'primary' }"
        class="px-6 pb-3"
        bg-color="transparent"
        crossorigin="anonymous"
        preload="metadata"
      >
        <template #progress="{ props }">
          <div class="w-full min-w-0">
            <VAudioWaveform
              v-bind="props"
              bar-gap="2"
              bar-width="6"
              bars="42"
              class="mx-auto mb-2"
              live="spectrum"
              mirror="0"
            />
            <VMediaProgressBar v-bind="props" />
          </div>
        </template>
      </VAudio>
    </VSheet>
  </VDialog>
</template>

<style scoped>
.video-mini {
  align-items: flex-end;
  justify-content: flex-end;
}

.video-header {
  position: absolute;
  inset: 0 0 auto;
  z-index: 2;
  padding: 8px 8px 16px 16px;
  background: linear-gradient(rgb(0 0 0 / 70%), transparent);
  transition: opacity 0.2s;
}

.video-header:has(+ .v-video--controls-idle):not(:focus-within, :hover) {
  opacity: 0;
  pointer-events: none;
}

.video-player :deep(.v-video-controls) {
  container-type: inline-size;
  background: linear-gradient(transparent, rgb(0 0 0 / 75%));
}

.video-actions {
  gap: clamp(4px, 2cqw, 12px);
  padding-inline: clamp(0px, 2cqw - 5px, 8px);
}

@container (max-width: 350px) {
  .video-actions :deep(.v-icon-btn) {
    max-width: 30px;
    max-height: 30px;
  }

  .video-actions {
    gap: 4px;
    padding-inline: 0;
  }
}

.video-player :deep(video) {
  object-fit: contain;
}
</style>
