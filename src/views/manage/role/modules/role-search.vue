<script setup lang="ts">
import { computed, toRaw } from 'vue';
import { jsonClone } from '@sa/utils';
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

const defaultModel = jsonClone(toRaw(model.value));

function reset() {
  Object.assign(model.value, jsonClone(defaultModel));
}

function search() {
  emit('search');
}
</script>

<template>
  <VCard class="mb-4" variant="outlined">
    <VCardText>
      <VForm @submit.prevent="search">
        <VRow>
          <VCol cols="12" sm="6" md="3">
            <VTextField
              v-model="model.roleName"
              :label="$t('page.manage.role.roleName')"
              :placeholder="$t('page.manage.role.form.roleName')"
              density="compact"
              variant="outlined"
              hide-details
              clearable
            />
          </VCol>
          <VCol cols="12" sm="6" md="3">
            <VTextField
              v-model="model.roleCode"
              :label="$t('page.manage.role.roleCode')"
              :placeholder="$t('page.manage.role.form.roleCode')"
              density="compact"
              variant="outlined"
              hide-details
              clearable
            />
          </VCol>
          <VCol cols="12" sm="6" md="3">
            <VSelect
              v-model="model.status"
              :items="statusOptions"
              :label="$t('page.manage.role.roleStatus')"
              :placeholder="$t('page.manage.role.form.roleStatus')"
              density="compact"
              variant="outlined"
              hide-details
              clearable
            />
          </VCol>
          <VCol cols="12" sm="6" md="3" class="d-flex align-center justify-end ga-2">
            <VBtn variant="text" prepend-icon="mdi-refresh" @click="reset">
              {{ $t('common.reset') }}
            </VBtn>
            <VBtn color="primary" variant="flat" prepend-icon="mdi-magnify" @click="search">
              {{ $t('common.search') }}
            </VBtn>
          </VCol>
        </VRow>
      </VForm>
    </VCardText>
  </VCard>
</template>

<style scoped></style>
