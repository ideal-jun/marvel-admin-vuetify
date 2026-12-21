<script setup lang="ts">
import { computed } from 'vue';

import { enableStatusOptions } from '@/constants/business';
import { $t } from '@/locales';
import { translateOptions } from '@/utils/common';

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
    :active-count="activeCount"
    :disabled="invalid"
    @search="emit('search')"
    @reset="emit('reset')"
  >
    <VCol v-for="field in fields" :key="field">
      <VTextField
        v-model="model[field]"
        :label="$t(`page.manage.user.${field}`)"
        :placeholder="$t(`page.manage.user.form.${field}`)"
      />
    </VCol>
    <VCol>
      <VSelect
        v-model="model.status"
        :items="statusOptions"
        item-title="label"
        item-value="value"
        :label="$t('page.manage.user.userStatus')"
        :placeholder="$t('page.manage.user.form.userStatus')"
      />
    </VCol>
    <template #range>
      <VCol class="search-range">
        <DateRange
          v-model:start="model.startDate"
          v-model:end="model.endDate"
          :label="$t('page.manage.user.created')"
        />
      </VCol>
    </template>
    <template #feedback>
      <div v-if="invalid" class="mt-2 text-error text-body-small" role="alert">
        {{ $t('page.manage.user.dateError') }}
      </div>
    </template>
  </ProSearchPanel>
</template>
