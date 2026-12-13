<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { jsonClone } from '@sa/utils';
import { enableStatusOptions, menuIconTypeOptions, menuTypeOptions } from '@/constants/business';
import { $t } from '@/locales';
import { translateOptions } from '@/utils/common';
import { getLocalIcons } from '@/utils/icon';
import { useForm, useFormRules } from '@/hooks/common/form';
import {
  getLayoutAndPage,
  getPathParamFromRoutePath,
  getRoutePathByRouteName,
  getRoutePathWithParam,
  transformLayoutAndPageToComponent
} from './shared';

defineOptions({ name: 'MenuOperateModal' });

export type OperateType = 'add' | 'addChild' | 'edit';

interface Props {
  /** the type of operation */
  operateType: OperateType;
  /** the edit menu data or the parent menu data when adding a child menu */
  rowData?: Api.SystemManage.Menu | null;
  /** all pages */
  allPages: string[];
}

const props = defineProps<Props>();

interface Emits {
  (e: 'submitted'): void;
}

const emit = defineEmits<Emits>();

const visible = defineModel<boolean>('visible', { default: false });

const { formRef, validate, restoreValidation } = useForm();

const { defaultRequiredRule } = useFormRules();

const menuTypeOptionsTranslated = computed(() => translateOptions(menuTypeOptions));

const iconTypeOptionsTranslated = computed(() => translateOptions(menuIconTypeOptions));

const statusOptionsTranslated = computed(() => translateOptions(enableStatusOptions));

const localIconOptions = getLocalIcons().map(icon => ({ title: icon, value: icon }));

const title = computed(() => {
  const titles: Record<OperateType, string> = {
    add: $t('page.manage.menu.addMenu'),
    addChild: $t('page.manage.menu.addChildMenu'),
    edit: $t('page.manage.menu.editMenu')
  };

  return titles[props.operateType];
});

type Model = Pick<
  Api.SystemManage.Menu,
  | 'menuType'
  | 'menuName'
  | 'routeName'
  | 'routePath'
  | 'component'
  | 'order'
  | 'i18nKey'
  | 'icon'
  | 'iconType'
  | 'status'
  | 'parentId'
  | 'keepAlive'
  | 'constant'
  | 'href'
  | 'hideInMenu'
  | 'activeMenu'
  | 'multiTab'
  | 'fixedIndexInTab'
> & {
  query: { key: string; value: string }[];
  buttons: Api.SystemManage.MenuButton[];
  layout: string;
  page: string;
  pathParam: string;
};

function createDefaultModel(): Model {
  return {
    menuType: '1',
    menuName: '',
    routeName: '',
    routePath: '',
    pathParam: '',
    component: '',
    layout: '',
    page: '',
    i18nKey: null,
    icon: '',
    iconType: '1',
    parentId: 0,
    status: '1',
    keepAlive: false,
    constant: false,
    order: 0,
    href: null,
    hideInMenu: false,
    activeMenu: null,
    multiTab: false,
    fixedIndexInTab: null,
    query: [],
    buttons: []
  };
}

const model = ref<Model>(createDefaultModel());

const disabledMenuType = computed(() => props.operateType === 'edit');

const showLayout = computed(() => model.value.parentId === 0);

const showPage = computed(() => model.value.menuType === '2');

const pageOptions = computed(() => {
  const pages = [...props.allPages];

  if (model.value.routeName && !pages.includes(model.value.routeName)) {
    pages.unshift(model.value.routeName);
  }

  return pages.map(page => ({ title: page, value: page }));
});

const layoutOptions = [
  { title: 'base', value: 'base' },
  { title: 'blank', value: 'blank' }
];

function initModel() {
  model.value = createDefaultModel();

  if (!props.rowData) return;

  if (props.operateType === 'addChild') {
    model.value.parentId = props.rowData.id;
  }

  if (props.operateType === 'edit') {
    const { component, ...rest } = jsonClone(props.rowData);

    const { layout, page } = getLayoutAndPage(component);
    const { path, param } = getPathParamFromRoutePath(rest.routePath);

    Object.assign(model.value, rest, { layout, page, routePath: path, pathParam: param });
  }

  model.value.query = Object.entries(model.value.query ?? {}).map(([key, value]) => ({
    key,
    value: value === null ? '' : String(value)
  }));

  model.value.buttons = model.value.buttons ?? [];
}

function updateRoutePathByRouteName() {
  model.value.routePath = model.value.routeName ? getRoutePathByRouteName(model.value.routeName) : '';
  model.value.i18nKey = model.value.routeName ? (`route.${model.value.routeName}` as App.I18n.I18nKey) : null;
}

function addQueryItem() {
  model.value.query.push({ key: '', value: '' });
}

function removeQueryItem(index: number) {
  model.value.query.splice(index, 1);
}

function addButtonItem() {
  model.value.buttons.push({ code: '', desc: '' });
}

function removeButtonItem(index: number) {
  model.value.buttons.splice(index, 1);
}

async function handleSubmit() {
  if (!(await validate())) return;

  const { layout, page, pathParam, query, buttons, ...params } = model.value;

  const component = transformLayoutAndPageToComponent(layout, page);
  const routePath = getRoutePathWithParam(model.value.routePath, pathParam);

  const submitParams: Record<string, unknown> = {
    ...params,
    component,
    routePath,
    query: Object.fromEntries(query.filter(item => item.key).map(item => [item.key, item.value])),
    buttons
  };

  // 演示接口只提供查询，这里仅做前端反馈
  console.log('menu submit params', submitParams);

  window.$message?.success($t(props.operateType === 'edit' ? 'common.updateSuccess' : 'common.addSuccess'));

  visible.value = false;
  emit('submitted');
}

watch(visible, value => {
  if (!value) return;

  initModel();
  restoreValidation();
});

watch(
  () => model.value.routeName,
  () => {
    if (props.operateType === 'edit' && !model.value.routeName) return;

    updateRoutePathByRouteName();
  }
);
</script>

<template>
  <VDialog v-model="visible" max-width="800" scrollable persistent>
    <VCard :title="title">
      <VCardText>
        <VForm ref="formRef" @submit.prevent="handleSubmit">
          <VRow>
            <VCol cols="12" md="6">
              <div class="text-body-2 mb-1">{{ $t('page.manage.menu.menuType') }}</div>
              <VRadioGroup v-model="model.menuType" class="ga-4" inline hide-details :disabled="disabledMenuType">
                <VRadio
                  v-for="item in menuTypeOptionsTranslated"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </VRadioGroup>
            </VCol>

            <VCol cols="12" md="6">
              <VTextField
                v-model="model.menuName"
                :label="$t('page.manage.menu.menuName')"
                :placeholder="$t('page.manage.menu.form.menuName')"
                :rules="[defaultRequiredRule]"
                density="compact"
                variant="outlined"
              />
            </VCol>

            <VCol cols="12" md="6">
              <VTextField
                v-model="model.routeName"
                :label="$t('page.manage.menu.routeName')"
                :placeholder="$t('page.manage.menu.form.routeName')"
                :rules="[defaultRequiredRule]"
                density="compact"
                variant="outlined"
              />
            </VCol>

            <VCol cols="12" md="6">
              <VTextField
                v-model="model.routePath"
                :label="$t('page.manage.menu.routePath')"
                :placeholder="$t('page.manage.menu.form.routePath')"
                :rules="[defaultRequiredRule]"
                density="compact"
                variant="outlined"
                disabled
              />
            </VCol>

            <VCol cols="12" md="6">
              <VTextField
                v-model="model.pathParam"
                :label="$t('page.manage.menu.pathParam')"
                :placeholder="$t('page.manage.menu.form.pathParam')"
                density="compact"
                variant="outlined"
              />
            </VCol>

            <VCol v-if="showLayout" cols="12" md="6">
              <VSelect
                v-model="model.layout"
                :items="layoutOptions"
                :label="$t('page.manage.menu.layout')"
                :placeholder="$t('page.manage.menu.form.layout')"
                density="compact"
                variant="outlined"
              />
            </VCol>

            <VCol v-if="showPage" cols="12" md="6">
              <VSelect
                v-model="model.page"
                :items="pageOptions"
                :label="$t('page.manage.menu.page')"
                :placeholder="$t('page.manage.menu.form.page')"
                density="compact"
                variant="outlined"
              />
            </VCol>

            <VCol cols="12" md="6">
              <VTextField
                v-model="model.i18nKey"
                :label="$t('page.manage.menu.i18nKey')"
                :placeholder="$t('page.manage.menu.form.i18nKey')"
                density="compact"
                variant="outlined"
              />
            </VCol>

            <VCol cols="12" md="6">
              <VNumberInput
                v-model="model.order"
                :label="$t('page.manage.menu.order')"
                :placeholder="$t('page.manage.menu.form.order')"
                density="compact"
                variant="outlined"
                hide-details
              />
            </VCol>

            <VCol cols="12" md="6">
              <div class="text-body-2 mb-1">{{ $t('page.manage.menu.iconTypeTitle') }}</div>
              <VRadioGroup v-model="model.iconType" class="ga-4" inline hide-details>
                <VRadio
                  v-for="item in iconTypeOptionsTranslated"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </VRadioGroup>
            </VCol>

            <VCol cols="12" md="6">
              <VTextField
                v-if="model.iconType === '1'"
                v-model="model.icon"
                :label="$t('page.manage.menu.icon')"
                :placeholder="$t('page.manage.menu.form.icon')"
                density="compact"
                variant="outlined"
              >
                <template #append-inner>
                  <SvgIcon v-if="model.icon" :icon="model.icon" class="text-icon" />
                </template>
              </VTextField>

              <VSelect
                v-else
                v-model="model.icon"
                :items="localIconOptions"
                :label="$t('page.manage.menu.localIcon')"
                :placeholder="$t('page.manage.menu.form.localIcon')"
                density="compact"
                variant="outlined"
              />
            </VCol>

            <VCol cols="12" md="6">
              <div class="text-body-2 mb-1">{{ $t('page.manage.menu.menuStatus') }}</div>
              <VRadioGroup v-model="model.status" class="ga-4" inline hide-details>
                <VRadio
                  v-for="item in statusOptionsTranslated"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </VRadioGroup>
            </VCol>

            <VCol cols="12" md="6">
              <div class="text-body-2 mb-1">{{ $t('page.manage.menu.keepAlive') }}</div>
              <VRadioGroup v-model="model.keepAlive" class="ga-4" inline hide-details>
                <VRadio :label="$t('common.yesOrNo.yes')" :value="true" />
                <VRadio :label="$t('common.yesOrNo.no')" :value="false" />
              </VRadioGroup>
            </VCol>

            <VCol cols="12" md="6">
              <div class="text-body-2 mb-1">{{ $t('page.manage.menu.constant') }}</div>
              <VRadioGroup v-model="model.constant" class="ga-4" inline hide-details>
                <VRadio :label="$t('common.yesOrNo.yes')" :value="true" />
                <VRadio :label="$t('common.yesOrNo.no')" :value="false" />
              </VRadioGroup>
            </VCol>

            <VCol cols="12" md="6">
              <VTextField
                v-model="model.href"
                :label="$t('page.manage.menu.href')"
                :placeholder="$t('page.manage.menu.form.href')"
                density="compact"
                variant="outlined"
              />
            </VCol>

            <VCol cols="12" md="6">
              <div class="text-body-2 mb-1">{{ $t('page.manage.menu.hideInMenu') }}</div>
              <VRadioGroup v-model="model.hideInMenu" class="ga-4" inline hide-details>
                <VRadio :label="$t('common.yesOrNo.yes')" :value="true" />
                <VRadio :label="$t('common.yesOrNo.no')" :value="false" />
              </VRadioGroup>
            </VCol>

            <VCol v-if="model.hideInMenu" cols="12" md="6">
              <VSelect
                v-model="model.activeMenu"
                :items="pageOptions"
                :label="$t('page.manage.menu.activeMenu')"
                :placeholder="$t('page.manage.menu.form.activeMenu')"
                density="compact"
                variant="outlined"
                clearable
              />
            </VCol>

            <VCol cols="12" md="6">
              <div class="text-body-2 mb-1">{{ $t('page.manage.menu.multiTab') }}</div>
              <VRadioGroup v-model="model.multiTab" class="ga-4" inline hide-details>
                <VRadio :label="$t('common.yesOrNo.yes')" :value="true" />
                <VRadio :label="$t('common.yesOrNo.no')" :value="false" />
              </VRadioGroup>
            </VCol>

            <VCol cols="12" md="6">
              <VNumberInput
                v-model="model.fixedIndexInTab"
                :label="$t('page.manage.menu.fixedIndexInTab')"
                :placeholder="$t('page.manage.menu.form.fixedIndexInTab')"
                density="compact"
                variant="outlined"
                clearable
                hide-details
              />
            </VCol>

            <VCol cols="12">
              <div class="text-body-2 mb-2">{{ $t('page.manage.menu.query') }}</div>
              <div v-for="(item, index) in model.query" :key="index" class="d-flex align-center ga-2 mb-2">
                <VTextField
                  v-model="item.key"
                  :placeholder="$t('page.manage.menu.form.queryKey')"
                  density="compact"
                  variant="outlined"
                  hide-details
                />
                <VTextField
                  v-model="item.value"
                  :placeholder="$t('page.manage.menu.form.queryValue')"
                  density="compact"
                  variant="outlined"
                  hide-details
                />
                <VBtn icon="mdi-plus" size="small" variant="text" @click="addQueryItem" />
                <VBtn icon="mdi-minus" size="small" variant="text" color="error" @click="removeQueryItem(index)" />
              </div>
              <VBtn size="small" variant="tonal" prepend-icon="mdi-plus" @click="addQueryItem">
                {{ $t('common.add') }}
              </VBtn>
            </VCol>

            <VCol cols="12">
              <div class="text-body-2 mb-2">{{ $t('page.manage.menu.button') }}</div>
              <div v-for="(item, index) in model.buttons" :key="index" class="d-flex align-center ga-2 mb-2">
                <VTextField
                  v-model="item.code"
                  :placeholder="$t('page.manage.menu.form.buttonCode')"
                  density="compact"
                  variant="outlined"
                  hide-details
                />
                <VTextField
                  v-model="item.desc"
                  :placeholder="$t('page.manage.menu.form.buttonDesc')"
                  density="compact"
                  variant="outlined"
                  hide-details
                />
                <VBtn icon="mdi-plus" size="small" variant="text" @click="addButtonItem" />
                <VBtn icon="mdi-minus" size="small" variant="text" color="error" @click="removeButtonItem(index)" />
              </div>
              <VBtn size="small" variant="tonal" prepend-icon="mdi-plus" @click="addButtonItem">
                {{ $t('common.add') }}
              </VBtn>
            </VCol>
          </VRow>
        </VForm>
      </VCardText>

      <VCardActions>
        <VSpacer />
        <VBtn variant="text" @click="visible = false">{{ $t('common.cancel') }}</VBtn>
        <VBtn color="primary" variant="flat" @click="handleSubmit">{{ $t('common.confirm') }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<style scoped></style>
