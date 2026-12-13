<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { loginModuleRecord } from '@/constants/app';
import { useAuthStore } from '@/store/modules/auth';
import { useRouterPush } from '@/hooks/common/router';
import { useForm, useFormRules } from '@/hooks/common/form';
import { $t } from '@/locales';

defineOptions({
  name: 'PwdLogin'
});

const authStore = useAuthStore();
const { toggleLoginModule } = useRouterPush();
const { formRef, validate } = useForm();

interface FormModel {
  userName: string;
  password: string;
}

const model: FormModel = reactive({
  userName: 'Soybean',
  password: '123456'
});

const showPassword = ref(false);
const rememberMe = ref(false);

const rules = computed(() => {
  const { formRules } = useFormRules();

  return {
    userName: formRules.userName,
    password: formRules.pwd
  };
});

async function handleSubmit() {
  if (!(await validate())) return;

  await authStore.login(model.userName, model.password);
}

type AccountKey = 'super' | 'admin' | 'user';

interface Account {
  key: AccountKey;
  label: string;
  userName: string;
  password: string;
}

const accounts = computed<Account[]>(() => [
  { key: 'super', label: $t('page.login.pwdLogin.superAdmin'), userName: 'Super', password: '123456' },
  { key: 'admin', label: $t('page.login.pwdLogin.admin'), userName: 'Admin', password: '123456' },
  { key: 'user', label: $t('page.login.pwdLogin.user'), userName: 'User', password: '123456' }
]);

async function handleAccountLogin(account: Account) {
  await authStore.login(account.userName, account.password);
}
</script>

<template>
  <VForm ref="formRef" class="flex-col gap-4" @submit.prevent="handleSubmit">
    <VTextField
      v-model="model.userName"
      :rules="rules.userName"
      :label="$t('page.login.common.userName')"
      variant="outlined"
      density="compact"
      hide-details="auto"
    />
    <VTextField
      v-model="model.password"
      :rules="rules.password"
      :type="showPassword ? 'text' : 'password'"
      :label="$t('page.login.common.password')"
      :append-inner-icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
      variant="outlined"
      density="compact"
      hide-details="auto"
      @click:append-inner="showPassword = !showPassword"
      @keyup.enter="handleSubmit"
    />

    <div class="flex-y-center justify-between">
      <VCheckbox v-model="rememberMe" :label="$t('page.login.pwdLogin.rememberMe')" density="compact" hide-details />
      <VBtn variant="text" color="primary" @click="toggleLoginModule('reset-pwd')">
        {{ $t('page.login.pwdLogin.forgetPassword') }}
      </VBtn>
    </div>

    <VBtn color="primary" block size="large" rounded="pill" :loading="authStore.loginLoading" @click="handleSubmit">
      {{ $t('common.confirm') }}
    </VBtn>

    <div class="flex-y-center gap-3">
      <VBtn class="flex-1 min-w-0" variant="outlined" @click="toggleLoginModule('code-login')">
        {{ $t(loginModuleRecord['code-login']) }}
      </VBtn>
      <VBtn class="flex-1 min-w-0" variant="outlined" @click="toggleLoginModule('register')">
        {{ $t(loginModuleRecord.register) }}
      </VBtn>
    </div>

    <VDivider class="my-1 text-body-medium">{{ $t('page.login.pwdLogin.otherAccountLogin') }}</VDivider>

    <div class="flex-center flex-wrap gap-3">
      <VBtn v-for="item in accounts" :key="item.key" color="primary" variant="flat" @click="handleAccountLogin(item)">
        {{ item.label }}
      </VBtn>
    </div>
  </VForm>
</template>

<style scoped></style>
