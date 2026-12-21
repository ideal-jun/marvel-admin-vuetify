<script setup lang="ts">
import { shallowRef } from 'vue';
import { useAuth } from '@/hooks/business/auth';
import { treeOptions, type TreeNode } from '@/components/advanced/tree-options';
import { parentTree } from '../modules/parent-tree';
import NoticeScopeDialog from './modules/notice-scope-dialog.vue';
import NoticeScopeLabel from './modules/notice-scope-label.vue';
import { $t } from '@/locales';
import { fetchNoticeDepartments, fetchNoticeRoles, publishNotice, withdrawNotice } from '@/service/api/system/notice';
import { useInboxStore } from '@/store/modules/inbox';
import { resources, formatCell, type Row } from '@/views/system/modules/resources';
import NoticeEditor from './modules/notice-editor.vue';
import Management from '@/views/system/modules/management.vue';

const inbox = useInboxStore();
const scope = resources.notice.fields.find(field => field.key === 'noticeScope')!;
const { hasAuth } = useAuth();
const selectedScope = shallowRef<{ title: string; label: string; departmentIds?: string[]; names: string[] }>();
const departmentTree = shallowRef<TreeNode[]>([]);
const departments = shallowRef(new Map<string, string>());
const roles = shallowRef(new Map<string, string>());
const loadingTargets = shallowRef(false);
let revision = 0;
async function loadTargets(rows: Row[]) {
  const current = ++revision;
  const scopes = new Set(rows.map(row => row.noticeScope));
  loadingTargets.value = scopes.has('DEPT') || scopes.has('ROLE');
  try {
    const [depts, groups] = await Promise.all([
      scopes.has('DEPT') && hasAuth('system:dept:query') ? fetchNoticeDepartments() : null,
      scopes.has('ROLE') && hasAuth('system:role:query') ? fetchNoticeRoles() : null
    ]);
    if (revision !== current) return;
    departmentTree.value = parentTree(depts?.data ?? [], 'dept');
    const options = treeOptions(departmentTree.value);
    departments.value = new Map(options.map(item => [item.value, item.path]));
    roles.value = new Map((groups?.data ?? []).map(item => [item.roleId, item.roleName]));
  } finally {
    if (revision === current) loadingTargets.value = false;
  }
}
function names(row: Row) {
  if (row.noticeScope === 'ALL') return [];
  if (loadingTargets.value) return ['…'];
  const targets = row.noticeScope === 'DEPT' ? departments.value : roles.value;
  return String(row.targetIds ?? '')
    .split(',')
    .map(id => targets.get(id) ?? $t('page.manage.system.noticeTargetUnavailable'));
}
function showScope(row: Row) {
  selectedScope.value = {
    title: String(row.noticeTitle),
    label: formatCell(scope, row),
    departmentIds: row.noticeScope === 'DEPT' ? String(row.targetIds ?? '').split(',') : undefined,
    names: names(row)
  };
}
function question(row: Row) {
  const title = String(row.noticeTitle);
  if (row.status !== '1') return $t('page.manage.system.withdrawQuestion', { title });
  const audience = [formatCell(scope, row), ...names(row)].join(' · ');
  return `${$t('page.manage.system.publishQuestion', { title })}（${scope.label} · ${audience}）`;
}
async function publish(id: string, value: boolean) {
  const result = await (value ? publishNotice(id) : withdrawNotice(id));
  if (!result.error) inbox.refresh();
  return result;
}
</script>

<template>
  <Management resource="notice" :editor-component="NoticeEditor" @loaded="loadTargets">
    <template #field-noticeScope="{ row }">
      <span v-if="loadingTargets && row.noticeScope !== 'ALL'">…</span>
      <NoticeScopeLabel
        v-else
        :label="formatCell(scope, row)"
        :clickable="row.noticeScope === 'DEPT' || row.noticeScope === 'ROLE'"
        @open="showScope(row)"
      />
    </template>
    <template #overlay>
      <NoticeScopeDialog v-model="selectedScope" :departments="departmentTree" />
    </template>
    <template #actions="{ row, id, change, access }">
      <VBtn
        v-if="access.edit"
        variant="text"
        size="small"
        slim
        :disabled="loadingTargets && row.status === '1' && row.noticeScope !== 'ALL'"
        @click="change(question(row), () => publish(id, row.status === '1'))"
      >
        {{ $t(row.status === '1' ? 'page.manage.system.publishNotice' : 'page.manage.system.withdrawNotice') }}
      </VBtn>
    </template>
  </Management>
</template>
