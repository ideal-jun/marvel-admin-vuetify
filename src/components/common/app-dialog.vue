<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { useDisplay } from 'vuetify';
import { Drag as vDrag } from 'vuetify/directives';
import { $t } from '@/locales';

const props = withDefaults(
  defineProps<{
    title: string;
    maxWidth?: number | string;
    persistent?: boolean;
    loading?: boolean;
    draggable?: boolean;
    resizable?: boolean;
    fullscreenable?: boolean;
    showFooter?: boolean;
    showClose?: boolean;
    confirmDisabled?: boolean;
    mobileFullscreen?: boolean;
    beforeClose?: () => boolean | Promise<boolean>;
    confirmText?: string;
    cancelText?: string;
  }>(),
  {
    maxWidth: 720,
    persistent: false,
    draggable: true,
    resizable: true,
    fullscreenable: true,
    showFooter: true,
    showClose: true,
    beforeClose: undefined,
    confirmText: undefined,
    cancelText: undefined
  }
);

const visible = defineModel<boolean>({ default: false });
const emit = defineEmits<{ confirm: []; cancel: []; afterLeave: [] }>();
const expanded = ref(false);
const origin = { x: 0, y: 0 };
const position = ref(origin);
const { width, height, mobile } = useDisplay();
const forceFullscreen = computed(() => props.mobileFullscreen && mobile.value);
const fullscreen = computed(() => expanded.value || forceFullscreen.value);
const size = ref<{ width: number; height: number }>();

function resetGeometry() {
  position.value = origin;
  size.value = undefined;
}

watch([width, height], resetGeometry);

// VDialog 默认居中，尺寸变化时补偿中心偏移以固定左上角。
let start: { width: number; height: number; x: number; y: number };
const resizeOptions = {
  translate: false,
  position: origin,
  onStart({ el }: { el: HTMLElement }) {
    const card = el.parentElement!;
    start = { width: card.offsetWidth, height: card.offsetHeight, ...position.value };
  },
  onMove({ x, y }: typeof origin) {
    const w = Math.min(width.value - 48, Math.max(320, start.width + x));
    const h = Math.min(height.value - 48, Math.max(200, start.height + y));
    size.value = { width: w, height: h };
    position.value = { x: start.x + (w - start.width) / 2, y: start.y + (h - start.height) / 2 };
  }
};

const dragOptions = computed(() => ({
  handle: '.app-dialog__header',
  cancel: 'button, a, input, textarea, select, [contenteditable], [role="button"]',
  disabled: fullscreen.value || !props.draggable,
  position: fullscreen.value ? origin : position.value,
  onEnd: ({ x, y }: typeof origin) => {
    position.value = { x, y };
  }
}));
const titleId = useId();
const fullscreenLabel = computed(() => (fullscreen.value ? $t('icon.fullscreenExit') : $t('icon.fullscreen')));

// 等待异步确认时父组件可能已关闭并重新打开另一条记录。
const closeRequest = ref<symbol>();
const closing = computed(() => Boolean(closeRequest.value));
watch(visible, open => {
  closeRequest.value = undefined;
  if (open) {
    expanded.value = false;
    resetGeometry();
  }
});

function updateVisible(open: boolean) {
  if (open) visible.value = true;
  else cancel();
}

async function cancel() {
  if (props.loading || closing.value) return;
  if (props.beforeClose) {
    const request = Symbol();
    closeRequest.value = request;
    try {
      if (!(await props.beforeClose()) || props.loading || !visible.value || closeRequest.value !== request) return;
    } finally {
      if (closeRequest.value === request) closeRequest.value = undefined;
    }
  }
  visible.value = false;
  emit('cancel');
}
</script>

<template>
  <VDialog
    :model-value="visible"
    :max-width="fullscreen || size ? undefined : maxWidth"
    :width="fullscreen ? undefined : size?.width"
    :height="fullscreen ? undefined : size?.height"
    :fullscreen="fullscreen"
    :persistent="persistent || loading || closing"
    :content-props="{ 'aria-labelledby': titleId }"
    scrollable
    @update:model-value="updateVisible"
    @after-leave="emit('afterLeave')"
  >
    <VCard v-drag="dragOptions" :rounded="fullscreen ? 0 : undefined" :aria-busy="loading">
      <header class="app-dialog__header flex items-center shrink-0 gap-1">
        <h2 :id="titleId" class="text-section-title flex-1 min-w-0 truncate" :title="title">
          <slot name="title">{{ title }}</slot>
        </h2>
        <slot name="headerActions" />
        <VBtn
          v-if="fullscreenable && !forceFullscreen"
          :icon="fullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
          :aria-label="fullscreenLabel"
          :title="fullscreenLabel"
          variant="text"
          size="small"
          @click="expanded = !expanded"
        />
        <VBtn
          v-if="showClose"
          icon="mdi-close"
          :aria-label="$t('common.close')"
          :title="$t('common.close')"
          variant="text"
          size="small"
          :disabled="loading"
          @click="cancel"
        />
      </header>
      <VDivider />
      <VCardText class="app-dialog__body min-h-0 overflow-y-auto">
        <slot />
      </VCardText>
      <template v-if="showFooter">
        <VDivider />
        <VCardActions class="app-dialog__footer shrink-0">
          <slot name="footer" :cancel="cancel">
            <VBtn variant="text" :disabled="loading" @click="cancel">{{ cancelText ?? $t('common.cancel') }}</VBtn>
            <VBtn
              variant="flat"
              color="primary"
              :disabled="confirmDisabled || closing"
              :loading="loading"
              @click="emit('confirm')"
            >
              {{ confirmText ?? $t('common.confirm') }}
            </VBtn>
          </slot>
        </VCardActions>
      </template>
      <span v-if="resizable && !fullscreen" v-drag="resizeOptions" class="app-dialog__resize" aria-hidden="true">
        <VIcon icon="mdi-resize-bottom-right" size="18" />
      </span>
    </VCard>
  </VDialog>
</template>

<style scoped>
.app-dialog__header {
  padding: 12px 12px 12px 24px;
}
.app-dialog__header h2 {
  margin: 0;
}
.app-dialog__body {
  padding: 20px 24px;
}
.app-dialog__footer {
  padding: 12px 24px;
}
.app-dialog__resize {
  position: absolute;
  right: 0;
  bottom: 0;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  cursor: nwse-resize;
  color: rgba(var(--v-theme-on-surface), 0.45);
  user-select: none;
}
.app-dialog__resize:hover {
  color: rgb(var(--v-theme-primary));
}
</style>
