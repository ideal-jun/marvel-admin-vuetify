<script setup lang="ts">
import { computed } from 'vue';
import { enableStatusOptions, userGenderOptions } from '@/constants/business';
import { $t } from '@/locales';
import { translateOptions } from '@/utils/common';
const genderOptions = computed(() => translateOptions(userGenderOptions));

const statusOptions = computed(() => translateOptions(enableStatusOptions));
const props = defineProps<{ rowData: Api.SystemManage.User }>();
const model = computed(() => props.rowData);
const visible = defineModel<boolean>('visible');
</script>

<template>
  <VDialog v-model="visible" max-width="520" persistent>
    <VCard :title="model.userName">
      <VCardText>
        <VForm readonly>
          <VRow density="compact">
            <VCol cols="12" sm="6">
              <VTextField
                :model-value="model.userName"
                :label="$t('page.manage.user.userName')"
                :placeholder="$t('page.manage.user.form.userName')"
              />
            </VCol>
            <VCol cols="12" sm="6">
              <VTextField
                :model-value="model.nickName"
                :label="$t('page.manage.user.nickName')"
                :placeholder="$t('page.manage.user.form.nickName')"
              />
            </VCol>
            <VCol cols="12">
              <VRadioGroup :model-value="model.userGender" :label="$t('page.manage.user.userGender')" inline>
                <VRadio v-for="item in genderOptions" :key="item.value" :label="item.label" :value="item.value" />
              </VRadioGroup>
            </VCol>
            <VCol cols="12" sm="6">
              <VTextField
                :model-value="model.userPhone"
                :label="$t('page.manage.user.userPhone')"
                :placeholder="$t('page.manage.user.form.userPhone')"
              />
            </VCol>
            <VCol cols="12" sm="6">
              <VTextField
                :model-value="model.userEmail"
                :label="$t('page.manage.user.userEmail')"
                :placeholder="$t('page.manage.user.form.userEmail')"
              />
            </VCol>
            <VCol cols="12">
              <VSelect
                :model-value="model.userRoles"
                :items="model.userRoles"
                :label="$t('page.manage.user.userRole')"
                :placeholder="$t('page.manage.user.form.userRole')"
                item-title="title"
                item-value="value"
                multiple
                chips
              />
            </VCol>
            <VCol cols="12">
              <VRadioGroup :model-value="model.status" :label="$t('page.manage.user.userStatus')" inline>
                <VRadio v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
              </VRadioGroup>
            </VCol>
          </VRow>
        </VForm>
      </VCardText>

      <VCardActions>
        <VSpacer />
        <VBtn @click="visible = false">{{ $t('common.close') }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>
