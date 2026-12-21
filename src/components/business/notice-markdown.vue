<script setup lang="ts">
import { ref, watchPostEffect } from 'vue';
import { renderNotice } from '@/utils/notice-markdown';
import { useNoticeImages } from '@/hooks/business/notice-images';

const props = defineProps<{ content: string }>();
const body = ref<HTMLElement>();
const { resolveImages } = useNoticeImages();
watchPostEffect(() => {
  if (!props.content || !body.value) return;
  void resolveImages(Array.from(body.value.querySelectorAll('img[data-oss-id]')));
  // 根据白名单中的数字列宽重建布局，不接受正文中的内联样式。
  for (const table of body.value.querySelectorAll('table')) {
    const row = table.rows[0];
    if (!row || table.querySelector('colgroup')) continue;
    const group = document.createElement('colgroup');
    let total = 0;
    let fixed = true;
    for (const cell of row.cells) {
      const widths = cell.getAttribute('colwidth')?.split(',') ?? [];
      for (let i = 0; i < cell.colSpan; i++) {
        const col = document.createElement('col');
        const width = Number(widths[i]);
        if (Number.isInteger(width) && width > 0 && width <= 10000) {
          col.style.width = `${width}px`;
          total += width;
        } else {
          fixed = false;
          total += 48;
        }
        group.append(col);
      }
    }
    table.prepend(group);
    table.style.minWidth = `${total}px`;
    if (fixed) table.style.width = `${total}px`;
  }
});
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -->
  <div ref="body" class="notice-markdown" v-html="renderNotice(content)" />
</template>

<style src="./notice-markdown.css"></style>
