import { createApp } from 'vue';
import '@/plugins/assets';
import { vuetify } from '@/plugins/vuetify';
import { i18n } from '@/locales';
import 'vxe-table/es/style.css';
import '@/styles/vxe-table.css';
import 'virtual:uno.css';
import '@/styles/main.scss';
import MenuPreview from './menu-preview.vue';

createApp(MenuPreview).use(i18n).use(vuetify).mount('#app');
