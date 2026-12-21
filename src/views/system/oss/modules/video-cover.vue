<script setup lang="ts">
import { ref, watch } from 'vue';
import { prepareMediaStream } from '@/service/api/files';

const props = defineProps<{ id: string; size: number }>();
const cover = ref('');

watch(
  () => props.id,
  async (id, _, cleanup) => {
    cover.value = '';
    const controller = new AbortController();
    const { signal } = controller;
    cleanup(() => controller.abort());
    const src = await prepareMediaStream(id, signal);
    if (!src || signal.aborted) return;

    // 只保留一张小图，取帧结束、超时或切换行时立即释放解码器和流。
    const video = document.createElement('video');
    const stop = () => controller.abort();
    const timeout = window.setTimeout(stop, 10000);
    signal.addEventListener('abort', () => {
      window.clearTimeout(timeout);
      video.removeAttribute('src');
      video.load();
    });
    video.addEventListener('error', stop, { signal });
    video.addEventListener(
      'loadedmetadata',
      () => {
        if (!video.videoWidth || !video.videoHeight) return stop();
        video.currentTime = Math.min(0.5, video.duration / 2);
      },
      { signal }
    );
    video.addEventListener(
      'seeked',
      () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = props.size * 2;
          canvas.height = props.size * 2;
          const context = canvas.getContext('2d');
          if (!context) return;
          const { videoWidth: w, videoHeight: h } = video;
          const side = Math.min(w, h);
          context.drawImage(video, (w - side) / 2, (h - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
          cover.value = canvas.toDataURL('image/jpeg', 0.85);
        } finally {
          stop();
        }
      },
      { signal }
    );
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.src = src;
  },
  { immediate: true }
);
</script>

<template>
  <span class="relative flex-center size-full overflow-hidden rounded-6px">
    <template v-if="cover">
      <img :src="cover" alt="" class="absolute inset-0 size-full" />
      <VIcon icon="mdi-play" color="#fff" :size="Math.round(size * 0.55)" class="rounded-full bg-black/50" />
    </template>
    <slot v-else />
  </span>
</template>
