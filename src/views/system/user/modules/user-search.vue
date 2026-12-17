<script setup lang="ts">
import { computed } from 'vue';

import { enableStatusOptions } from '@/constants/business';
import { $t } from '@/locales';
import { translateOptions } from '@/utils/common';

import DateRange from '../../modules/date-range.vue';

const props = defineProps<{ applied: Api.SystemManage.UserSearchParams }>();
const activeCount = computed(
  () =>
    Object.entries(props.applied).filter(([key, v]) => key !== 'endDate' && key !== 'deptId' && v != null && v !== '')
      .length
);
const emit = defineEmits<{ search: []; reset: [] }>();
const model = defineModel<Api.SystemManage.UserSearchParams>('model', { required: true });
const statusOptions = computed(() => translateOptions(enableStatusOptions));
const fields = ['userName', 'nickName', 'userPhone'] as const;

const invalid = computed(() => {
  const { startDate, endDate } = model.value;
  return Boolean(startDate || endDate) && (!startDate || !endDate || startDate > endDate);
});
</script>

<template>
  <ProSearchPanel
    v-model:model="model"
    more
    :active-count="activeCount"
    :extra-count="applied.startDate ? 1 : 0"
    :disabled="invalid"
    @search="emit('search')"
    @reset="emit('reset')"
  >
    <template #default="{ expanded }">
      <VCol v-for="field in fields" :key="field" class="query-field" cols="12" sm="6" md="3">
        <VTextField
          v-model="model[field]"
          :label="$t(`page.manage.user.${field}`)"
          :placeholder="$t(`page.manage.user.form.${field}`)"
          clearable
        />
      </VCol>
      <VCol class="query-field" cols="12" sm="6" md="3">
        <VSelect
          v-model="model.status"
          :items="statusOptions"
          item-title="label"
          item-value="value"
          :label="$t('page.manage.user.userStatus')"
          :placeholder="$t('page.manage.user.form.userStatus')"
          clearable
        />
      </VCol>
      <VCol v-if="expanded" cols="12" sm="12" md="6">
        <DateRange
          v-model:start="model.startDate"
          v-model:end="model.endDate"
          :label="$t('page.manage.user.created')"
        />
      </VCol>
      <VCol v-if="invalid" cols="12" class="text-error text-caption" role="alert">
        {{ $t('page.manage.user.dateError') }}
      </VCol>
    </template>
  </ProSearchPanel>
</template>

<style scoped>
@container user-main (min-width: 480px) and (max-width: 689px) {
  .v-col.query-field {
    flex: 1 1 40%;
    max-width: none;
  }
}
</style>
