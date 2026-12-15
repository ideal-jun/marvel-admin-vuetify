import { createApp } from 'vue';
import '@/plugins/assets';
import { vuetify } from '@/plugins/vuetify';
import { i18n } from '@/locales';
import 'virtual:uno.css';
import '@/styles/main.scss';
import AdvancedTable from './advanced-table.vue';

createApp(AdvancedTable).use(i18n).use(vuetify).mount('#app');
