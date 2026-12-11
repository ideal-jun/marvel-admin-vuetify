import { ref, toValue } from 'vue';
import type { Ref } from 'vue';
import type { VForm } from 'vuetify/components';
import { REG_CODE_SIX, REG_EMAIL, REG_PHONE, REG_PWD, REG_USER_NAME } from '@/constants/reg';
import { $t } from '@/locales';

/**
 * 表单校验规则
 *
 * Vuetify 的规则是函数：返回 true 表示通过，返回字符串表示错误信息。
 * 与 naive 的 `{ required, pattern, message }` 结构不同，迁移时整体换掉。
 */
export type FormRule = (value: unknown) => true | string;

function isBlank(value: unknown) {
  return value === null || value === undefined || String(value).trim() === '';
}

export function useFormRules() {
  /** 必填 */
  function required(message: string): FormRule {
    return value => (isBlank(value) ? message : true);
  }

  /** 正则；空值交给 required 处理，避免重复报错 */
  function pattern(reg: RegExp, message: string): FormRule {
    return value => (isBlank(value) || reg.test(String(value)) ? true : message);
  }

  const formRules = {
    userName: [required($t('form.userName.required')), pattern(REG_USER_NAME, $t('form.userName.invalid'))],
    phone: [required($t('form.phone.required')), pattern(REG_PHONE, $t('form.phone.invalid'))],
    pwd: [required($t('form.pwd.required')), pattern(REG_PWD, $t('form.pwd.invalid'))],
    code: [required($t('form.code.required')), pattern(REG_CODE_SIX, $t('form.code.invalid'))],
    email: [required($t('form.email.required')), pattern(REG_EMAIL, $t('form.email.invalid'))]
  } satisfies Record<string, FormRule[]>;

  const defaultRequiredRule = required($t('form.required'));

  /** 两次密码一致 */
  function createConfirmPwdRule(password: string | Ref<string>) {
    const rules: FormRule[] = [
      required($t('form.confirmPwd.required')),
      value => (value === toValue(password) || String(value).trim() === '' ? true : $t('form.confirmPwd.invalid'))
    ];

    return rules;
  }

  return {
    required,
    pattern,
    formRules,
    defaultRequiredRule,
    createConfirmPwdRule
  };
}

/**
 * 表单实例
 *
 * Vuetify 的 `validate()` 不抛错，而是返回 `{ valid }`；这里统一成布尔返回值，
 * 调用方写 `if (!(await validate())) return;`，避免未捕获的 rejection。
 */
export function useForm() {
  const formRef = ref<VForm | null>(null);

  async function validate() {
    if (!formRef.value) return true;

    const { valid } = await formRef.value.validate();

    return valid;
  }

  function restoreValidation() {
    formRef.value?.resetValidation();
  }

  return {
    formRef,
    validate,
    restoreValidation
  };
}
