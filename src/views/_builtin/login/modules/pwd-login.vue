<script setup lang="ts">
import { message } from '@/utils/ui';
import { computed, onMounted, reactive, ref } from 'vue';
import { fetchCaptcha } from '@/service/api';
import { useAuthStore } from '@/store/modules/auth';
import { useForm, useFormRules } from '@/hooks/common/form';
import { $t } from '@/locales';

defineOptions({
  name: 'PwdLogin'
});

const authStore = useAuthStore();

const { formRef, validate } = useForm();

interface FormModel {
  userName: string;
  password: string;
}

const model: FormModel = reactive({
  userName: '',
  password: ''
});

const showPassword = ref(false);

const rules = computed(() => {
  const { required } = useFormRules();

  return {
    userName: [required($t('form.userName.required'))],
    password: [required($t('form.pwd.required'))]
  };
});

const code = ref('');
const challenge = ref<{ uuid: string; img: string }>();
const ready = ref(false);
const refreshing = ref(false);

async function refreshCaptcha() {
  if (refreshing.value) return;
  refreshing.value = true;
  ready.value = false;
  challenge.value = undefined;
  code.value = '';
  try {
    const { data, error } = await fetchCaptcha();
    if (error) return;
    if (data.captchaEnabled !== false) {
      if (!data.uuid || !data.img) return;
      challenge.value = { uuid: data.uuid, img: data.img };
    }
    ready.value = true;
  } finally {
    refreshing.value = false;
  }
}

onMounted(() => {
  refreshCaptcha();
});

async function handleSubmit() {
  if (!ready.value || authStore.loginLoading || (challenge.value && !code.value.trim())) return;
  if (!(await validate())) return;

  const captcha = challenge.value ? { code: code.value.trim(), uuid: challenge.value.uuid } : undefined;
  try {
    await authStore.login(model.userName, model.password, true, captcha);
  } catch (error) {
    message.error(String(error));
  } finally {
    if (!authStore.isLogin) await refreshCaptcha();
  }
}
</script>

<template>
  <VForm ref="formRef" class="flex-col gap-4" @submit.prevent="handleSubmit">
    <VTextField v-model="model.userName" :rules="rules.userName" :label="$t('page.login.common.userName')" />
    <VTextField
      v-model="model.password"
      :rules="rules.password"
      :type="showPassword ? 'text' : 'password'"
      :label="$t('page.login.common.password')"
      :append-inner-icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
      @click:append-inner="showPassword = !showPassword"
    />

    <div v-if="challenge || !ready" class="captcha-row">
      <VTextField v-model="code" :label="$t('page.login.common.code')" autocomplete="off" :disabled="!ready" />
      <button
        type="button"
        class="captcha-button"
        :aria-label="$t('page.login.common.refreshCaptcha')"
        :title="$t('page.login.common.refreshCaptcha')"
        :disabled="authStore.loginLoading || refreshing"
        @click="refreshCaptcha"
      >
        <VProgressCircular v-if="refreshing" indeterminate color="primary" size="18" width="2" />
        <template v-else>
          <img v-if="challenge" :src="'data:image/png;base64,' + challenge.img" alt="" />
          <span v-else>{{ $t('common.refresh') }}</span>
          <VIcon icon="mdi-refresh" size="17" />
        </template>
      </button>
    </div>
    <VBtn
      color="primary"
      block
      size="large"
      rounded="pill"
      :loading="authStore.loginLoading"
      type="submit"
      :disabled="!ready || (!!challenge && !code.trim())"
    >
      {{ $t('common.confirm') }}
    </VBtn>
  </VForm>
</template>

<style scoped>
.captcha-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 136px;
  align-items: start;
  gap: 12px;
}
.captcha-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  height: 40px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-primary));
  box-shadow: inset 0 0 0 1px rgba(var(--v-theme-on-surface), 0.24);
  cursor: pointer;
  overflow: hidden;
}
.captcha-button img {
  display: block;
  height: 38px;
  width: 102px;
  object-fit: contain;
  background: white;
}
.captcha-button:hover:not(:disabled),
.captcha-button:focus-visible {
  box-shadow: inset 0 0 0 1px currentColor;
}
.captcha-button:disabled {
  cursor: wait;
}
</style>
