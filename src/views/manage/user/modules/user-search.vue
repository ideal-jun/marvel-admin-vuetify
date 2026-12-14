<script setup lang="ts">
import { computed, ref, toRaw, watch } from 'vue';
import { jsonClone } from '@sa/utils';
import { useDisplay } from 'vuetify';
import { enableStatusOptions, userGenderOptions } from '@/constants/business';
import { $t } from '@/locales';
import { translateOptions } from '@/utils/common';

defineOptions({ name: 'UserSearch' });

interface Emits {
  (e: 'search'): void;
}

const emit = defineEmits<Emits>();

const model = defineModel<Api.SystemManage.UserSearchParams>('model', { required: true });

const { mdAndUp } = useDisplay();

/** 桌面端默认展开筛选条件，移动端默认收起以留出列表空间 */
const opened = ref(mdAndUp.value ? ['search'] : []);

watch(mdAndUp, value => {
  opened.value = value ? ['search'] : [];
});

const genderOptions = computed(() => translateOptions(userGenderOptions));

const statusOptions = computed(() => translateOptions(enableStatusOptions));

const defaultModel = jsonClone(toRaw(model.value));

function reset() {
  Object.assign(model.value, jsonClone(defaultModel));
}

function search() {
  emit('search');
}
</script>

<template>
  <VExpansionPanels v-model="opened" multiple static :hover="false" flat>
    <VExpansionPanel value="search" :title="$t('common.search')" class="shadow-sm">
      <VExpansionPanelText>
        <VForm class="flex flex-col gap-4" @submit.prevent="search">
          <VRow density="compact">
            <VCol cols="12" sm="6" md="3">
              <VTextField
                v-model="model.userName"
                :label="$t('page.manage.user.userName')"
                :placeholder="$t('page.manage.user.form.userName')"
                clearable
              />
            </VCol>
            <VCol cols="12" sm="6" md="2">
              <VSelect
                v-model="model.userGender"
                :items="genderOptions"
                item-title="label"
                item-value="value"
                :label="$t('page.manage.user.userGender')"
                :placeholder="$t('page.manage.user.form.userGender')"
                clearable
              />
            </VCol>
            <VCol cols="12" sm="6" md="3">
              <VTextField
                v-model="model.userPhone"
                :label="$t('page.manage.user.userPhone')"
                :placeholder="$t('page.manage.user.form.userPhone')"
                clearable
              />
            </VCol>
            <VCol cols="12" sm="6" md="2">
              <VTextField
                v-model="model.userEmail"
                :label="$t('page.manage.user.userEmail')"
                :placeholder="$t('page.manage.user.form.userEmail')"
                clearable
              />
            </VCol>
            <VCol cols="12" sm="6" md="2">
              <VSelect
                v-model="model.status"
                :items="statusOptions"
                item-title="label"
                item-value="value"
                :label="$t('page.manage.user.userStatus')"
                :placeholder="$t('page.manage.user.form.userStatus')"
                clearable
              />
            </VCol>
          </VRow>

          <div class="flex justify-end gap-2">
            <VBtn variant="outlined" color="warning" class="opacity-80" prepend-icon="mdi-refresh" @click="reset">
              {{ $t('common.reset') }}
            </VBtn>
            <VBtn color="primary" variant="flat" prepend-icon="mdi-magnify" @click="search">
              {{ $t('common.search') }}
            </VBtn>
          </div>
        </VForm>
      </VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
</template>
