<script setup lang="ts">
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { ref } from 'vue';
import { fetchUserEditor, saveUser, resetUserPassword, type UserForm, type Role } from '@/service/api/system/user';
import { fetchDepartments, fetchPostOptions, type PostOption } from '@/service/api/system/department';
import EditorDialog from '../../modules/editor-dialog.vue';
import { useEditor, editorFields } from '../../modules/use-editor';

defineProps<{ persistent?: boolean }>();
const emit = defineEmits<{ saved: [] }>();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
const { field, choices } = editorFields<UserForm>('user', {
  userName: 'page.manage.user.account',
  nickName: 'page.manage.user.nicknameLabel',
  password: 'page.manage.user.passwordLabel',
  deptId: 'page.manage.user.deptLabel',
  phoneNumber: 'page.manage.user.phoneLabel',
  email: 'page.manage.user.userEmail',
  gender: 'page.manage.user.userGender',
  roleIds: 'page.manage.user.rolesLabel',
  postIds: 'page.manage.user.post',
  status: 'page.manage.user.statusLabel',
  remark: 'common.remark'
});
const form = ref<UserForm>();
const passwordUser = ref('');
const password = ref('');
const roles = ref<Role[]>([]);
const posts = ref<PostOption[]>([]);
const departments = ref<Api.SystemManage.DepartmentNode[]>([]);
const { hasAuth } = useAuth();
const canQueryPosts = hasAuth('system:post:query');
let revision = 0;
async function changeDepartment(deptId?: string | null) {
  if (!form.value) return;
  const current = ++revision;
  form.value.postIds = [];
  posts.value = [];
  if (!deptId || !canQueryPosts) return;
  const { data, error } = await fetchPostOptions(deptId);
  if (!error && current === revision) posts.value = data;
}
function open(id?: string) {
  return prepare(async () => {
    revision++;
    passwordUser.value = '';
    const [detail, tree] = await Promise.all([fetchUserEditor(id), fetchDepartments('user')]);
    if (detail.error || tree.error) return false;
    const { user, roleIds, postIds } = detail.data;
    if (id && !user) return false;
    roles.value = detail.data.roles;
    posts.value = detail.data.posts ?? [];
    departments.value = tree.data;
    form.value = {
      userId: id,
      userName: user?.userName ?? '',
      nickName: user?.nickName ?? '',
      password: '',
      deptId: user?.deptId ?? '',
      phoneNumber: user?.phoneNumber ?? '',
      email: user?.email ?? '',
      gender: user?.gender ?? '2',
      roleIds: roleIds ?? [],
      postIds: postIds ?? [],
      status: user?.status ?? '0',
      remark: user?.remark ?? ''
    };
    return true;
  });
}
function openPassword(id: string) {
  if (busy.value) return;
  revision++;
  passwordUser.value = id;
  password.value = '';
  visible.value = true;
}
function save() {
  if (passwordUser.value) return submit(() => resetUserPassword(passwordUser.value, password.value));
  const values = form.value;
  if (values) return submit(() => saveUser(values));
}
defineExpose({ open, openPassword });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :loading="busy"
    :persistent="persistent"
    :max-width="passwordUser ? 520 : 740"
    :title="
      passwordUser
        ? $t('page.manage.user.resetPassword')
        : form?.userId
          ? $t('page.manage.user.editUser')
          : $t('page.manage.user.addUser')
    "
    @submit="save"
  >
    <VPasswordInput
      v-if="passwordUser"
      v-model="password"
      required
      :label="$t('page.manage.user.newPassword')"
      autocomplete="new-password"
      :rules="[value => Boolean(String(value ?? '').trim()) || $t('common.required')]"
    />
    <VRow v-else-if="form">
      <VCol cols="12" sm="6">
        <VTextField v-model="form.userName" v-bind="field('userName')" autocomplete="off" :readonly="!!form.userId" />
      </VCol>
      <VCol cols="12" sm="6"><VTextField v-model="form.nickName" v-bind="field('nickName')" autocomplete="off" /></VCol>
      <VCol v-if="!form.userId" cols="12" sm="6">
        <VPasswordInput v-model="form.password" v-bind="field('password')" autocomplete="new-password" />
      </VCol>
      <VCol cols="12" sm="6">
        <DeptSelect
          v-model="form.deptId"
          v-bind="field('deptId')"
          source="user"
          show-path
          :items="departments"
          :readonly="!canQueryPosts && !!form.postIds?.length"
          @update:model-value="changeDepartment"
        />
      </VCol>
      <VCol cols="12" sm="6">
        <VTextField v-model="form.phoneNumber" v-bind="field('phoneNumber')" autocomplete="off" />
      </VCol>
      <VCol cols="12" sm="6"><VTextField v-model="form.email" v-bind="field('email')" autocomplete="off" /></VCol>
      <VCol cols="12" sm="6">
        <DictSelect
          v-model="form.gender"
          v-bind="field('gender')"
          type="sys_user_gender"
          searchable
          :fallback="choices('gender')"
        />
      </VCol>
      <VCol cols="12" sm="6"><RoleSelect v-model="form.roleIds" v-bind="field('roleIds')" :items="roles" /></VCol>
      <VCol cols="12" sm="6">
        <VAutocomplete
          v-model="form.postIds"
          v-bind="field('postIds')"
          :items="posts"
          :readonly="!canQueryPosts"
          item-value="postId"
          item-title="postName"
          multiple
          clearable
        />
      </VCol>
      <VCol cols="12" sm="6">
        <DictSelect
          v-model="form.status"
          v-bind="field('status')"
          type="sys_normal_disable"
          searchable
          :fallback="choices('status')"
        />
      </VCol>
      <VCol cols="12"><VTextarea v-model="form.remark" v-bind="field('remark')" :rows="2" /></VCol>
    </VRow>
  </EditorDialog>
</template>
