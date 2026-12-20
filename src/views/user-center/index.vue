<script setup lang="ts">
import { message } from '@/utils/ui';
import { computed, nextTick, reactive, ref } from 'vue';
import { userGenderOptions } from '@/constants/business';
import { REG_EMAIL, REG_PHONE } from '@/constants/reg';
import LoginDevices from './modules/login-devices.vue';
import { $t } from '@/locales';
import { useForm, useFormRules } from '@/hooks/common/form';
import { useAuthStore } from '@/store/modules/auth';
import { updateProfile, updatePassword } from '@/service/api';
import { translateOptions } from '@/utils/common';
import marvelAvatar from '@/assets/imgs/marvel.jpg';

defineOptions({ name: 'UserCenter' });

type ActiveTab = 'basic' | 'security' | 'devices';

const authStore = useAuthStore();

const genderOptions = translateOptions(userGenderOptions);

const profile = authStore.userInfo.profile;
const savedProfile = reactive({
  nickName: profile.nickName || authStore.userInfo.userName,
  gender: profile.gender === '0' ? '1' : profile.gender === '1' ? '2' : '',
  phone: profile.phoneNumber || '',
  email: profile.email || ''
});
const basicModel = reactive({ ...savedProfile });

const activeTab = ref<ActiveTab>('basic');

const { formRef: basicFormRef, validate: validateBasic, restoreValidation: restoreBasicValidation } = useForm();

const { formRef: pwdFormRef, validate: validatePwd, restoreValidation: restorePwdValidation } = useForm();

const { required, pattern, formRules, createConfirmPwdRule } = useFormRules();

const basicRules = {
  nickName: [required($t('page.userCenter.nickNameRequired'))],
  phone: [pattern(REG_PHONE, $t('form.phone.invalid'))],
  email: [pattern(REG_EMAIL, $t('form.email.invalid'))]
};

const oldPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');

const oldPasswordRules = [required($t('form.pwd.required'))];
const newPasswordRules = formRules.pwd;
const confirmPasswordRules = createConfirmPwdRule(newPassword);

const genderLabel = computed(() => genderOptions.find(item => item.value === savedProfile.gender)?.label ?? '');

const infoItems = computed(() =>
  [
    { icon: 'mdi-gender-male-female', label: $t('page.manage.user.userGender'), value: genderLabel.value },
    { icon: 'mdi-phone-outline', label: $t('page.manage.user.userPhone'), value: savedProfile.phone },
    { icon: 'mdi-email-outline', label: $t('page.manage.user.userEmail'), value: savedProfile.email }
  ].map(item => ({ ...item, value: item.value || $t('page.userCenter.empty') }))
);

async function handleBasicSubmit() {
  if (!(await validateBasic())) return;

  const fields = {
    nickName: basicModel.nickName,
    gender: basicModel.gender ? String(Number(basicModel.gender) - 1) : '2',
    phoneNumber: basicModel.phone,
    email: basicModel.email
  };
  const { error } = await updateProfile(fields);
  if (error) return;
  Object.assign(profile, fields);
  Object.assign(savedProfile, basicModel);
  message.success($t('page.userCenter.saveSuccess'));
}

function resetBasic() {
  Object.assign(basicModel, savedProfile);
  restoreBasicValidation();
}

async function handlePwdSubmit() {
  if (!(await validatePwd())) return;
  try {
    const { error } = await updatePassword(oldPassword.value, newPassword.value);
    if (error) return;
  } catch (error) {
    message.error(String(error));
    return;
  }

  message.success($t('page.userCenter.password.success'));
  oldPassword.value = '';
  newPassword.value = '';
  confirmPassword.value = '';

  await nextTick();
  restorePwdValidation();
}
</script>

<template>
  <div class="flex flex-col grow min-h-0 gap-4">
    <VRow>
      <VCol cols="12" md="4">
        <VCard class="shadow-sm">
          <VCardText class="flex flex-col items-center gap-3">
            <VAvatar size="110" class="elevation-2">
              <VImg :src="profile.avatarUrl || marvelAvatar" alt="avatar" />
            </VAvatar>
            <div class="text-center">
              <div class="text-18px font-600">{{ savedProfile.nickName || authStore.userInfo.userName }}</div>
              <div class="mt-1 text-body-small opacity-60">
                {{ profile.deptName || authStore.userInfo.userName }}
              </div>
            </div>
            <VDivider class="w-full" />
            <div class="w-full flex flex-col gap-3">
              <div v-for="item in infoItems" :key="item.label" class="flex-y-center gap-2">
                <VIcon :icon="item.icon" size="18" class="text-primary" />
                <span class="text-body-small opacity-60">{{ item.label }}</span>
                <VSpacer />
                <span class="text-body-medium text-right">{{ item.value }}</span>
              </div>
            </div>
          </VCardText>
        </VCard>
      </VCol>

      <VCol cols="12" md="8">
        <VCard class="shadow-sm">
          <VTabs v-model="activeTab" color="primary">
            <VTab value="basic">{{ $t('page.userCenter.basicInfo') }}</VTab>
            <VTab value="security">{{ $t('page.userCenter.security') }}</VTab>
            <VTab value="devices">{{ $t('page.userCenter.devices') }}</VTab>
          </VTabs>
          <VDivider />
          <VWindow v-model="activeTab">
            <VWindowItem value="basic">
              <VCardText>
                <VForm ref="basicFormRef" @submit.prevent="handleBasicSubmit">
                  <VRow density="compact">
                    <VCol cols="12">
                      <VTextField
                        v-model="basicModel.nickName"
                        :label="$t('page.manage.user.nickName')"
                        :rules="basicRules.nickName"
                        :hide-details="false"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VTextField
                        v-model="basicModel.phone"
                        :label="$t('page.manage.user.userPhone')"
                        :rules="basicRules.phone"
                        :hide-details="false"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VTextField
                        v-model="basicModel.email"
                        :label="$t('page.manage.user.userEmail')"
                        :rules="basicRules.email"
                        :hide-details="false"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VRadioGroup v-model="basicModel.gender" inline :hide-details="false">
                        <VRadio
                          v-for="item in genderOptions"
                          :key="item.value"
                          :label="item.label"
                          :value="item.value"
                        />
                      </VRadioGroup>
                    </VCol>
                  </VRow>
                  <div class="mt-4 flex gap-2">
                    <VBtn variant="outlined" color="primary" @click="resetBasic">
                      {{ $t('common.reset') }}
                    </VBtn>
                    <VBtn type="submit" color="primary" variant="flat">
                      {{ $t('common.confirm') }}
                    </VBtn>
                  </div>
                </VForm>
              </VCardText>
            </VWindowItem>

            <VWindowItem value="security">
              <VCardText>
                <VForm ref="pwdFormRef" @submit.prevent="handlePwdSubmit">
                  <VRow density="compact">
                    <VCol cols="12">
                      <VPasswordInput
                        v-model="oldPassword"
                        autocomplete="current-password"
                        :hide-details="false"
                        :label="$t('page.userCenter.password.oldPassword')"
                        :rules="oldPasswordRules"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VPasswordInput
                        v-model="newPassword"
                        autocomplete="new-password"
                        :hide-details="false"
                        :label="$t('page.userCenter.password.newPassword')"
                        :rules="newPasswordRules"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VPasswordInput
                        v-model="confirmPassword"
                        autocomplete="new-password"
                        :hide-details="false"
                        :label="$t('page.userCenter.password.confirmPassword')"
                        :rules="confirmPasswordRules"
                      />
                    </VCol>
                  </VRow>
                  <div class="mt-4 flex">
                    <VBtn type="submit" color="primary" variant="flat">
                      {{ $t('page.userCenter.password.submit') }}
                    </VBtn>
                  </div>
                </VForm>
              </VCardText>
            </VWindowItem>
            <VWindowItem value="devices"><LoginDevices v-if="activeTab === 'devices'" /></VWindowItem>
          </VWindow>
        </VCard>
      </VCol>
    </VRow>
  </div>
</template>
