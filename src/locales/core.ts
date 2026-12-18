import { createI18n } from 'vue-i18n';
import type { LocaleSchema } from './locale';
import messages from './locale';

function resolveLocale(lang: string | null | undefined): App.I18n.LangType {
  return lang && Object.hasOwn(messages, lang) ? (lang as App.I18n.LangType) : 'zh-CN';
}

// Vuetify 适配器接受 string 语言标识，业务层仍只使用已注册的语言。
export const i18n = createI18n<[LocaleSchema], string, false>({
  locale: 'zh-CN',
  fallbackLocale: 'en-US',
  messages,
  legacy: false
});

export const $t = i18n.global.t as App.I18n.$T;

export function setLocale(locale: App.I18n.LangType) {
  i18n.global.locale.value = resolveLocale(locale);
}

export function getLocale(): App.I18n.LangType {
  return resolveLocale(i18n.global.locale.value);
}
