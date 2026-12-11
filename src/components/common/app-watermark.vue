<script setup lang="ts">
import { computed, watchEffect } from 'vue';
import { useThemeStore } from '@/store/modules/theme';

defineOptions({
  name: 'AppWatermark'
});

const themeStore = useThemeStore();

/** 单个水印单元的尺寸，与 naive 版本保持一致的观感 */
const TILE_SIZE = 384;

/**
 * 生成水印底图
 *
 * naive 的 NWatermark 没有了，这里用 canvas 画一张可平铺的图；
 * 画两遍文字（一排一列）复刻它 `cross: true` 的对角交叉效果。
 */
function createWatermarkTile(text: string) {
  const canvas = document.createElement('canvas');
  const size = TILE_SIZE;

  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');

  if (!ctx) return '';

  ctx.translate(size / 2, size / 2);
  ctx.rotate((-15 * Math.PI) / 180);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillText(text, 0, 0);
  ctx.fillText(text, -size / 2, -size / 2);

  return canvas.toDataURL('image/png');
}

const tile = computed(() => createWatermarkTile(themeStore.watermarkContent));

watchEffect(() => {
  // 提前算一次，避免首帧闪烁
  void tile.value;
});
</script>

<template>
  <div
    class="pointer-events-none fixed inset-0 z-9999"
    :style="{
      backgroundImage: `url(${tile})`,
      backgroundRepeat: 'repeat',
      backgroundSize: `${TILE_SIZE}px ${TILE_SIZE}px`
    }"
  />
</template>

<style scoped></style>
