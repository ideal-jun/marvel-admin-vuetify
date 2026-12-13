<script setup lang="ts">
import { computed, reactive } from 'vue';
import { useRouterPush } from '@/hooks/common/router';
import { useForm, useFormRules } from '@/hooks/common/form';
import { useCaptcha } from '@/hooks/business/captcha';
import { $t } from '@/locales';

defineOptions({
  name: 'CodeLogin'
});

const { toggleLoginModule } = useRouterPush();
const { formRef, validate } = useForm();
const { label, isCounting, loading, getCaptcha } = useCaptcha();

interface FormModel {
  phone: string;
  code: string;
}

const model: FormModel = reactive({
  phone: '',
  code: ''
});

const rules = computed(() => {
  const { formRules } = useFormRules();

  return {
    phone: formRules.phone,
    code: formRules.code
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

    <VBtn color="primary" block size="large" rounded="pill" @click="handleSubmit">
      {{ $t('common.confirm') }}
    </VBtn>
    <VBtn block size="large" rounded="pill" variant="outlined" @click="toggleLoginModule('pwd-login')">
      {{ $t('page.login.common.back') }}
    </VBtn>
  </VForm>
</template>

<style scoped></style>
