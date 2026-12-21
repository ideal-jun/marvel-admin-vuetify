<script setup lang="ts">
defineOptions({
  name: 'GlobalFooter'
});
</script>

<template>
  <div class="bg-surface h-full flex-center">
    <a
      class="license"
      href="https://github.com/ideal-jun/marvel-admin-vuetify/blob/main/LICENSE"
      target="_blank"
      rel="noopener noreferrer"
    >
      Copyright MIT © 2021 Marvel
    </a>
  </div>
</template>

<style scoped>
.license {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-size: 12px;
  text-decoration: none;
}
.license:hover,
.license:focus-visible {
  color: rgb(var(--v-theme-primary));
  text-decoration: underline;
}
</style>
