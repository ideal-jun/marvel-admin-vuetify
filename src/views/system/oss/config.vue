<script setup lang="ts">
import OssConfigEditor from './modules/oss-config-editor.vue';
import Management from '@/views/system/modules/management.vue';
import { $t } from '@/locales';
import { updateRecordStatus } from '@/service/api/system/management';
</script>

<template>
  <Management resource="ossConfig" :editor-component="OssConfigEditor">
    <template #editMore="{ row, id, spec, change }">
      <VListItem
        :title="$t('page.manage.system.makeDefault')"
        @click="
          change($t('page.manage.system.confirmDefault', { name: String(row[spec.columns[0]]) }), () =>
            updateRecordStatus(spec.url, { ossConfigId: id, status: 'Y', configKey: row.configKey })
          )
        "
      />
    </template>
  </Management>
</template>
