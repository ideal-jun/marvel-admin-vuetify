<script setup lang="ts">
import { computed } from 'vue';
import { enableStatusRecord, userGenderRecord } from '@/constants/business';
import { $t } from '@/locales';
const props = defineProps<{ user: Api.SystemManage.User }>();
const entries = computed<[string, string | null | undefined][]>(() => {
  const user = props.user;
  return [
    [$t('page.manage.user.userName'), user.userName],
    [$t('page.manage.user.nickName'), user.nickName],
    [$t('page.manage.user.department'), user.deptName],
    [$t('page.manage.user.userGender'), user.userGender ? $t(userGenderRecord[user.userGender]) : null],
    [$t('page.manage.user.userPhone'), user.userPhone],
    [$t('page.manage.user.userEmail'), user.userEmail],
    [$t('page.manage.user.userRole'), user.userRoles.join('、')],
    ['岗位', user.postNames?.join('、')],
    [$t('page.manage.user.created'), user.createTime],
    ['最后登录', user.loginDate],
    ['备注', user.remark]
  ];
});
</script>

<template>
  <div class="flex items-center gap-3 mb-5">
    <span class="text-h6">{{ user.nickName || user.userName }}</span>
    <ProTableStatus v-if="user.status" :active="user.status === '1'">
      {{ $t(enableStatusRecord[user.status]) }}
    </ProTableStatus>
  </div>
  <VDivider />
  <AppDescriptions>
    <AppDescriptionsItem
      v-for="([label, value], i) in entries"
      :key="label"
      :label="label"
      :full="i === entries.length - 1"
    >
      {{ value || '—' }}
    </AppDescriptionsItem>
  </AppDescriptions>
</template>
