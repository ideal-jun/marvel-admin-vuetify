<script setup lang="ts">
import Management from '@/views/system/modules/management.vue';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { unlockLogin } from '@/service/api/monitor/log';
const { hasAuth } = useAuth();
</script>

<template>
  <Management resource="logininfo">
    <template v-if="hasAuth('monitor:logininfo:unlock')" #more="{ row, change }">
      <VListItem
        :title="$t('page.manage.system.unlock')"
        @click="
          change($t('page.manage.system.unlockQuestion', { name: String(row.userName) }), () =>
            unlockLogin(String(row.userName))
          )
        "
      />
    </template>
  </Management>
</template>
