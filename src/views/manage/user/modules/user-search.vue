<script setup lang="ts">
import { computed, toRaw } from 'vue';
import { jsonClone } from '@sa/utils';
import { enableStatusOptions, userGenderOptions } from '@/constants/business';
import { $t } from '@/locales';
import { translateOptions } from '@/utils/common';

defineOptions({ name: 'UserSearch' });

interface Emits {
  (e: 'search'): void;
}

const emit = defineEmits<Emits>();

const model = defineModel<Api.SystemManage.UserSearchParams>('model', { required: true });

const genderOptions = computed(() => translateOptions(userGenderOptions));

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
  <VCard>
    <VForm @submit.prevent="search">
      <VCardText>
        <VRow>
          <VCol cols="12" sm="6" md="3">
            <VTextField
              v-model="model.userName"
              :label="$t('page.manage.user.userName')"
              :placeholder="$t('page.manage.user.form.userName')"
              clearable
            />
          </VCol>
          <VCol cols="12" sm="6" md="2">
            <VSelect
              v-model="model.userGender"
              :items="genderOptions"
              :label="$t('page.manage.user.userGender')"
              :placeholder="$t('page.manage.user.form.userGender')"
              clearable
            />
          </VCol>
          <VCol cols="12" sm="6" md="3">
            <VTextField
              v-model="model.userPhone"
              :label="$t('page.manage.user.userPhone')"
              :placeholder="$t('page.manage.user.form.userPhone')"
              clearable
            />
          </VCol>
          <VCol cols="12" sm="6" md="2">
            <VTextField
              v-model="model.userEmail"
              :label="$t('page.manage.user.userEmail')"
              :placeholder="$t('page.manage.user.form.userEmail')"
              clearable
            />
          </VCol>
          <VCol cols="12" sm="6" md="2">
            <VSelect
              v-model="model.status"
              :items="statusOptions"
              :label="$t('page.manage.user.userStatus')"
              :placeholder="$t('page.manage.user.form.userStatus')"
              clearable
            />
          </VCol>
        </VRow>
      </VCardText>

      <VCardActions>
        <VSpacer />
        <VBtn variant="text" prepend-icon="mdi-refresh" @click="reset">
          {{ $t('common.reset') }}
        </VBtn>
        <VBtn color="primary" variant="flat" prepend-icon="mdi-magnify" @click="search">
          {{ $t('common.search') }}
        </VBtn>
      </VCardActions>
    </VForm>
  </VCard>
</template>
