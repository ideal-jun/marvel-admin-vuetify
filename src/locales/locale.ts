import { en, zhHans } from 'vuetify/locale';
import zhCN from './langs/zh-cn';
import enUS from './langs/en-us';

export type LocaleSchema = App.I18n.Schema & { $vuetify: typeof en };

const locales = {
  'zh-CN': { ...zhCN, $vuetify: zhHans },
  'en-US': { ...enUS, $vuetify: en }
} satisfies Record<App.I18n.LangType, LocaleSchema>;

export default locales;
