<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { jsonClone } from '@sa/utils';
import { enableStatusOptions, userGenderOptions } from '@/constants/business';
import { fetchGetAllRoles } from '@/service/api';
import { $t } from '@/locales';
import { translateOptions } from '@/utils/common';
import { useForm, useFormRules } from '@/hooks/common/form';

defineOptions({ name: 'UserOperateDrawer' });

interface Props {
  /** the type of operation */
  operateType: 'add' | 'edit';
  /** the edit row data */
  rowData?: Api.SystemManage.User | null;
}

const props = defineProps<Props>();

interface Emits {
  (e: 'submitted'): void;
}

const emit = defineEmits<Emits>();

const visible = defineModel<boolean>('visible', { default: false });

const { formRef, validate, restoreValidation } = useForm();

const { defaultRequiredRule } = useFormRules();

const genderOptions = computed(() => translateOptions(userGenderOptions));

const statusOptions = computed(() => translateOptions(enableStatusOptions));

const roleOptions = ref<{ title: string; value: string }[]>([]);

const submitting = ref(false);

const title = computed(() =>
  props.operateType === 'add' ? $t('page.manage.user.addUser') : $t('page.manage.user.editUser')
);

type Model = Pick<
  Api.SystemManage.User,
  'userName' | 'userGender' | 'nickName' | 'userPhone' | 'userEmail' | 'userRoles' | 'status'
>;

function createDefaultModel(): Model {
  return {
    userName: '',
    userGender: null,
    nickName: '',
    userPhone: '',
    userEmail: '',
    userRoles: [],
    status: null
  };
}

const model = ref<Model>(createDefaultModel());

async function getRoleOptions() {
  const { data, error } = await fetchGetAllRoles();

  if (error) return;

  const options = data.map(item => ({
    title: item.roleName,
    value: item.roleCode
  }));

  // mock 数据里的角色可能没有角色编码，这里补齐已选中的角色
  const selectedOptions = model.value.userRoles.map(item => ({
    title: item,
    value: item
  }));

  roleOptions.value = [...selectedOptions, ...options];
}

async function handleSubmit() {
  if (!(await validate())) return;

  submitting.value = true;

  // 演示接口只提供查询，这里仅做前端反馈
  window.$message?.success($t(props.operateType === 'add' ? 'common.addSuccess' : 'common.updateSuccess'));

  submitting.value = false;
  visible.value = false;
  emit('submitted');
}

function closeDialog() {
  visible.value = false;
}

watch(visible, value => {
  if (!value) return;

  model.value = createDefaultModel();

  if (props.operateType === 'edit' && props.rowData) {
    Object.assign(model.value, jsonClone(props.rowData));
  }

  restoreValidation();
  getRoleOptions();
});
</script>

<template>
  <VDialog v-model="visible" max-width="520" persistent>
    <VCard :title="title">
      <VCardText>
        <VForm ref="formRef" @submit.prevent="handleSubmit">
          <VRow>
            <VCol cols="12" sm="6">
              <VTextField
                v-model="model.userName"
                :label="$t('page.manage.user.userName')"
                :placeholder="$t('page.manage.user.form.userName')"
                :rules="[defaultRequiredRule]"
                density="compact"
                variant="outlined"
              />
            </VCol>
            <VCol cols="12" sm="6">
              <VTextField
                v-model="model.nickName"
                :label="$t('page.manage.user.nickName')"
                :placeholder="$t('page.manage.user.form.nickName')"
                density="compact"
                variant="outlined"
              />
            </VCol>
            <VCol cols="12">
              <div class="text-body-2 mb-1">{{ $t('page.manage.user.userGender') }}</div>
              <VRadioGroup v-model="model.userGender" class="ga-4" inline hide-details>
                <VRadio v-for="item in genderOptions" :key="item.value" :label="item.label" :value="item.value" />
              </VRadioGroup>
            </VCol>
            <VCol cols="12" sm="6">
              <VTextField
                v-model="model.userPhone"
                :label="$t('page.manage.user.userPhone')"
                :placeholder="$t('page.manage.user.form.userPhone')"
                density="compact"
                variant="outlined"
              />
            </VCol>
            <VCol cols="12" sm="6">
              <VTextField
                v-model="model.userEmail"
                :label="$t('page.manage.user.userEmail')"
                :placeholder="$t('page.manage.user.form.userEmail')"
                density="compact"
                variant="outlined"
              />
            </VCol>
            <VCol cols="12">
              <VSelect
                v-model="model.userRoles"
                :items="roleOptions"
                :label="$t('page.manage.user.userRole')"
                :placeholder="$t('page.manage.user.form.userRole')"
                item-title="title"
                item-value="value"
                density="compact"
                variant="outlined"
                multiple
                chips
                closable-chips
              />
            </VCol>
            <VCol cols="12">
              <div class="text-body-2 mb-1">{{ $t('page.manage.user.userStatus') }}</div>
              <VRadioGroup v-model="model.status" class="ga-4" inline hide-details>
                <VRadio v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
              </VRadioGroup>
            </VCol>
          </VRow>
        </VForm>
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn variant="text" @click="closeDialog">{{ $t('common.cancel') }}</VBtn>
        <VBtn color="primary" variant="flat" :loading="submitting" @click="handleSubmit">
          {{ $t('common.confirm') }}
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<style scoped></style>
