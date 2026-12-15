<script setup lang="ts">
import { computed } from 'vue';
import { enableStatusOptions } from '@/constants/business';
import { $t } from '@/locales';
import { translateOptions } from '@/utils/common';

defineOptions({ name: 'RoleSearch' });

interface Emits {
  (e: 'search'): void;
}

const emit = defineEmits<Emits>();

const model = defineModel<Api.SystemManage.RoleSearchParams>('model', { required: true });

const statusOptions = computed(() => translateOptions(enableStatusOptions));
</script>

<template>
  <ProSearchPanel v-model:model="model" @search="emit('search')">
    <VCol cols="12" sm="6" md="3">
      <VTextField
        v-model="model.roleName"
        :label="$t('page.manage.role.roleName')"
        :placeholder="$t('page.manage.role.form.roleName')"
        clearable
      />
    </VCol>
    <VCol cols="12" sm="6" md="3">
      <VTextField
        v-model="model.roleCode"
        :label="$t('page.manage.role.roleCode')"
        :placeholder="$t('page.manage.role.form.roleCode')"
        clearable
      />
    </VCol>
    <VCol cols="12" sm="6" md="3">
      <VSelect
        v-model="model.status"
        :items="statusOptions"
        item-title="label"
        item-value="value"
        :label="$t('page.manage.role.roleStatus')"
        :placeholder="$t('page.manage.role.form.roleStatus')"
        clearable
      />
    </VCol>
  </ProSearchPanel>
</template>
