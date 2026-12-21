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

const infoItems = computed(() => [
  { icon: 'mdi-account-outline', label: $t('page.manage.system.account'), value: authStore.userInfo.userName },
  { icon: 'mdi-domain', label: $t('page.manage.system.deptId'), value: profile.deptName },
  {
    icon: 'mdi-shield-account-outline',
    label: $t('page.manage.system.role'),
    value: authStore.userInfo.roles.join(' · ')
  }
]);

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
    <VRow class="grow-0">
      <VCol cols="12" md="4">
        <VCard class="shadow-sm">
          <VCardText class="profile-card">
            <div class="identity">
              <VAvatar size="80" rounded="circle" :image="profile.avatarUrl || marvelAvatar" class="shadow-sm" />
              <h1 class="m-0 min-w-0 text-page-title font-semibold break-words">
                {{ savedProfile.nickName || authStore.userInfo.userName }}
              </h1>
            </div>
            <VDivider />
            <dl class="m-0 flex flex-col gap-3">
              <div
                v-for="item in infoItems"
                :key="item.label"
                class="flex items-start justify-between gap-3 text-body-medium"
              >
                <dt class="flex shrink-0 items-center gap-2 text-medium-emphasis">
                  <VIcon :icon="item.icon" size="18" />
                  {{ item.label }}
                </dt>
                <dd class="m-0 min-w-0 text-end break-words">{{ item.value || $t('page.userCenter.empty') }}</dd>
              </div>
            </dl>
          </VCardText>
        </VCard>
      </VCol>

      <VCol cols="12" md="8">
        <VCard class="shadow-sm">
          <VTabs v-model="activeTab" grow color="primary">
            <VTab class="px-2" min-width="0" value="basic">{{ $t('page.userCenter.basicInfo') }}</VTab>
            <VTab class="px-2" min-width="0" value="security">{{ $t('page.userCenter.security') }}</VTab>
            <VTab class="px-2" min-width="0" value="devices">{{ $t('page.userCenter.devices') }}</VTab>
          </VTabs>
          <VDivider />
          <VWindow v-model="activeTab">
            <VWindowItem value="basic">
              <VCardText>
                <VForm ref="basicFormRef" @submit.prevent="handleBasicSubmit">
                  <VRow>
                    <VCol cols="12">
                      <VTextField
                        v-model="basicModel.nickName"
                        :label="$t('page.manage.user.nickName')"
                        :rules="basicRules.nickName"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VTextField
                        v-model="basicModel.phone"
                        :label="$t('page.manage.user.userPhone')"
                        :rules="basicRules.phone"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VTextField
                        v-model="basicModel.email"
                        :label="$t('page.manage.user.userEmail')"
                        :rules="basicRules.email"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VRadioGroup v-model="basicModel.gender" inline :label="$t('page.manage.user.userGender')">
                        <VRadio
                          v-for="item in genderOptions"
                          :key="item.value"
                          class="me-4"
                          :label="item.label"
                          :value="item.value"
                        />
                      </VRadioGroup>
                    </VCol>
                  </VRow>
                  <div class="mt-4 flex justify-end gap-2">
                    <VBtn variant="tonal" @click="resetBasic">
                      {{ $t('common.reset') }}
                    </VBtn>
                    <VBtn type="submit" color="primary" variant="flat">
                      {{ $t('common.save') }}
                    </VBtn>
                  </div>
                </VForm>
              </VCardText>
            </VWindowItem>

            <VWindowItem value="security">
              <VCardText>
                <VForm ref="pwdFormRef" @submit.prevent="handlePwdSubmit">
                  <VRow>
                    <VCol cols="12">
                      <VPasswordInput
                        v-model="oldPassword"
                        autocomplete="current-password"
                        :label="$t('page.userCenter.password.oldPassword')"
                        :rules="oldPasswordRules"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VPasswordInput
                        v-model="newPassword"
                        autocomplete="new-password"
                        :label="$t('page.userCenter.password.newPassword')"
                        :rules="newPasswordRules"
                      />
                    </VCol>
                    <VCol cols="12">
                      <VPasswordInput
                        v-model="confirmPassword"
                        autocomplete="new-password"
                        :label="$t('page.userCenter.password.confirmPassword')"
                        :rules="confirmPasswordRules"
                      />
                    </VCol>
                  </VRow>
                  <div class="mt-4 flex justify-end">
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

<style scoped>
.profile-card,
.identity {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.identity {
  align-items: center;
  text-align: center;
  padding-top: 8px;
}
.identity h1 {
  max-width: 100%;
  overflow-wrap: anywhere;
}
@media (max-width: 959px) {
  .identity {
    flex-direction: row;
    text-align: start;
    padding-top: 0;
  }
}
</style>
