<script setup lang="ts">
import { $t } from '@/locales';
import UserInfo from './user-info.vue';

defineProps<{ rowData: Api.SystemManage.User; persistent?: boolean }>();
const visible = defineModel<boolean>('visible');
</script>

<template>
  <AppDialog
    v-model="visible"
    :title="$t('page.manage.user.detail')"
    :max-width="640"
    :persistent="persistent"
    :show-footer="false"
  >
    <UserInfo :user="rowData" />
  </AppDialog>
</template>
