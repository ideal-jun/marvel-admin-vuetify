<script setup lang="ts">
import RoleEditor from './modules/role-editor.vue';
import Management from '@/views/system/modules/management.vue';
import { $t } from '@/locales';
import { updateRecordStatus } from '@/service/api/system/management';
import { useNavigation } from '@/hooks/common/navigation';
const { push, hasPage } = useNavigation();
</script>

<template>
  <Management resource="role" :editor-component="RoleEditor">
    <template #editMore="{ row, id, spec, access, editor, change }">
      <VListItem v-if="access.scope" :title="$t('page.manage.system.assignScope')" @click="editor?.openScope?.(id)" />
      <VListItem
        v-if="access.assignUsers && hasPage('system/role/authUser')"
        :title="$t('page.manage.system.assignUsers')"
        @click="push('system/role/authUser', { roleId: id })"
      />
      <VListItem
        :title="$t(row.status === '0' ? 'page.manage.system.disable' : 'page.manage.system.enable')"
        @click="
          change(
            $t(row.status === '0' ? 'page.manage.system.confirmDisable' : 'page.manage.system.confirmEnable', {
              name: String(row[spec.columns[0]])
            }),
            () => updateRecordStatus(spec.url, { roleId: id, status: row.status === '0' ? '1' : '0' })
          )
        "
      />
    </template>
  </Management>
</template>
