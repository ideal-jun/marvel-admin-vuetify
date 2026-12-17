<script setup lang="ts">
import { computed } from 'vue';
import dayjs from 'dayjs';
import { VDateInput } from 'vuetify/components';

defineProps<{ label: string }>();
const start = defineModel<string | null>('start');
const end = defineModel<string | null>('end');
const format = (value: unknown) => (value instanceof Date ? dayjs(value).format('YYYY-MM-DD') : '');
const range = computed({
  get: () => (start.value && end.value ? [dayjs(start.value).toDate(), dayjs(end.value).toDate()] : []),
  set: (dates: Date[] | null) => {
    start.value = dates?.length ? format(dates[0]) : null;
    end.value = dates?.length ? format(dates[dates.length - 1]) : null;
  }
});
</script>

<template>
  <VDateInput
    v-model="range"
    multiple="range"
    :label="label"
    :display-format="format"
    :update-on="[]"
    :hide-actions="false"
    prepend-icon=""
    append-inner-icon="mdi-calendar-range"
    :title="label"
    :picker-props="{ hideHeader: true }"
    variant="outlined"
    density="compact"
    color="primary"
    hide-details="auto"
    clearable
  />
</template>
