<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouterPush } from '@/hooks/common/router';
import { useForm, useFormRules } from '@/hooks/common/form';
import { useCaptcha } from '@/hooks/business/captcha';
import { $t } from '@/locales';

defineOptions({
  name: 'Register'
});

const { toggleLoginModule } = useRouterPush();
const { formRef, validate } = useForm();
const { label, isCounting, loading, getCaptcha } = useCaptcha();

interface FormModel {
  phone: string;
  code: string;
  password: string;
  confirmPassword: string;
}

const model: FormModel = reactive({
  phone: '',
  code: '',
  password: '',
  confirmPassword: ''
});

const showPassword = ref(false);
const showConfirmPassword = ref(false);

const rules = computed(() => {
  const { formRules, createConfirmPwdRule } = useFormRules();

  return {
    phone: formRules.phone,
    code: formRules.code,
    password: formRules.pwd,
    confirmPassword: createConfirmPwdRule(model.password)
  };
});

async function handleSubmit() {
  if (!(await validate())) return;

  // request
  window.$message?.success($t('page.login.common.validateSuccess'));
}
</script>

<template>
  <VForm ref="formRef" class="flex-col gap-4" @submit.prevent="handleSubmit">
    <VTextField
      v-model="model.phone"
      :rules="rules.phone"
      :label="$t('page.login.common.phone')"
      variant="outlined"
      density="compact"
      hide-details="auto"
    />

    <div class="flex items-start gap-4">
      <VTextField
        v-model="model.code"
        :rules="rules.code"
        :label="$t('page.login.common.code')"
        variant="outlined"
        density="compact"
        hide-details="auto"
        class="flex-1"
      />
      <VBtn variant="outlined" height="40" :disabled="isCounting" :loading="loading" @click="getCaptcha(model.phone)">
        {{ label }}
      </VBtn>
    </div>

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
    />
    <VTextField
      v-model="model.confirmPassword"
      :rules="rules.confirmPassword"
      :type="showConfirmPassword ? 'text' : 'password'"
      :label="$t('page.login.common.confirmPassword')"
      :append-inner-icon="showConfirmPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
      variant="outlined"
      density="compact"
      hide-details="auto"
      @click:append-inner="showConfirmPassword = !showConfirmPassword"
    />

    <VBtn color="primary" block size="large" rounded="pill" @click="handleSubmit">
      {{ $t('common.confirm') }}
    </VBtn>
    <VBtn block size="large" rounded="pill" variant="outlined" @click="toggleLoginModule('pwd-login')">
      {{ $t('page.login.common.back') }}
    </VBtn>
  </VForm>
</template>

<style scoped></style>
