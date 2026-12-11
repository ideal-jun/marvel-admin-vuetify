<script setup lang="ts">
defineOptions({
  name: 'AppProvider'
});

// 说明：naive 的四个 Provider 暂时保留，等 naive 组件全部替换后再移除（组 8）。
// window.$message / $dialog / $notification / $loadingBar 已改由 src/utils/ui 提供。
</script>

<template>
  <NLoadingBarProvider>
    <NDialogProvider>
      <NNotificationProvider>
        <NMessageProvider>
          <slot></slot>
        </NMessageProvider>
      </NNotificationProvider>
    </NDialogProvider>
  </NLoadingBarProvider>
</template>

<style scoped></style>
