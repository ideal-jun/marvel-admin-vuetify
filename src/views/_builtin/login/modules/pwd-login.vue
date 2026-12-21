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
  try {
    const { data, error } = await fetchCaptcha();
    if (error) return;
    if (data.captchaEnabled === false) {
      challenge.value = undefined;
    } else {
      if (!data.uuid || !data.img) return;
      challenge.value = { uuid: data.uuid, img: data.img };
    }
    ready.value = true;
  } finally {
    if (!ready.value) challenge.value = undefined;
    code.value = '';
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
  <VForm ref="formRef" @submit.prevent="handleSubmit">
    <VTextField
      v-model="model.userName"
      name="username"
      prepend-inner-icon="mdi-account-outline"
      :rules="rules.userName"
      :hide-details="false"
      :label="$t('page.login.common.userName')"
    />
    <VPasswordInput
      v-model="model.password"
      name="password"
      prepend-inner-icon="mdi-lock-outline"
      :rules="rules.password"
      :label="$t('page.login.common.password')"
      :hide-details="false"
    />

    <div v-if="challenge || !ready" class="captcha-row">
      <VTextField
        v-model="code"
        prepend-inner-icon="mdi-shield-check-outline"
        :label="$t('page.login.common.code')"
        autocomplete="off"
        :hide-details="false"
        :disabled="!challenge"
      />
      <button
        type="button"
        class="captcha-button"
        :aria-label="$t('page.login.common.refreshCaptcha')"
        :title="$t('page.login.common.refreshCaptcha')"
        :disabled="authStore.loginLoading || refreshing"
        @click="refreshCaptcha"
      >
        <img v-if="challenge" :src="'data:image/png;base64,' + challenge.img" alt="" />
        <VProgressCircular v-else-if="refreshing" indeterminate color="primary" size="18" width="2" />
        <span v-else>{{ $t('common.refresh') }}</span>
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
/* 浏览器强制设置自动填充底色，用内阴影覆盖并跟随当前主题。 */
:deep(input:autofill) {
  box-shadow: inset 0 0 0 100px rgb(var(--v-theme-surface));
  -webkit-text-fill-color: rgb(var(--v-theme-on-surface));
}

/* Chrome 首次交互前已显示预填内容，但尚未触发 Vuetify 的 input 事件。 */
:deep(.v-field:not(.v-field--active):has(input:autofill)) {
  & .v-field-label {
    visibility: hidden;
  }
  & .v-field-label--floating {
    visibility: visible;
  }
  & .v-field__outline__notch::before {
    opacity: 0;
  }
}

.captcha-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 106px;
  align-items: start;
  gap: 12px;
}
.captcha-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.24);
  border-radius: var(--theme-radius);
  height: 40px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-primary));
  cursor: pointer;
  overflow: hidden;
}
.captcha-button img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: fill;
  background: white;
}
.captcha-button:hover:not(:disabled),
.captcha-button:focus-visible {
  border-color: currentColor;
}
.captcha-button:disabled {
  cursor: wait;
}
</style>
