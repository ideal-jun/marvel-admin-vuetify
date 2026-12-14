import type { App } from 'vue';
import { watch } from 'vue';
import { createI18n } from 'vue-i18n';
import { localStg } from '@/utils/storage';
import { setDayjsLocale } from './dayjs';
import type { LocaleSchema } from './locale';
import messages from './locale';

function resolveLocale(lang: string | null | undefined): App.I18n.LangType {
  return lang && Object.hasOwn(messages, lang) ? (lang as App.I18n.LangType) : 'zh-CN';
}

// Vuetify 适配器接受 string 语言标识，业务层仍只使用已注册的语言。
export const i18n = createI18n<[LocaleSchema], string, false>({
  locale: resolveLocale(localStg.get('lang')),
  fallbackLocale: 'en-US',
  messages,
  legacy: false
});

/**
 * Setup plugin i18n
 *
 * @param app
 */
export function setupI18n(app: App) {
  app.use(i18n);

  const stop = watch(
    getLocale,
    (lang, previous) => {
      document.documentElement.lang = lang;
      setDayjsLocale(lang);
      if (previous) localStg.set('lang', lang);
    },
    { immediate: true }
  );
  app.onUnmount(stop);
}

export const $t = i18n.global.t as App.I18n.$T;

export function setLocale(locale: App.I18n.LangType) {
  i18n.global.locale.value = locale;
}

export function getLocale(): App.I18n.LangType {
  return resolveLocale(i18n.global.locale.value);
}
