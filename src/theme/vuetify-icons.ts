import { h } from 'vue';
import type { IconProps, IconSet, IconAliases } from 'vuetify';
import SvgIcon from '@/components/custom/svg-icon.vue';

/**
 * 让 Vuetify 的图标走项目既有来源（iconify + 本地 svg），不引入 @mdi/font（见 design.md D8）
 *
 * VIcon 的 icon 值一律按 iconify 名称书写，例如 `ph:user`。
 */
export const iconifyIconSet: IconSet = {
  component: (props: IconProps) =>
    h(SvgIcon, {
      icon: typeof props.icon === 'string' ? props.icon : undefined
    })
};

/**
 * Vuetify 组件内部使用的图标别名
 *
 * 换成自定义图标集后，这些别名不会自动继承 mdi 的实现，必须显式给出，
 * 否则下拉箭头、勾选框、关闭按钮等内部图标会缺失。
 */
export const iconAliases: Partial<IconAliases> = {
  collapse: 'ph:caret-up',
  complete: 'ph:check',
  cancel: 'ph:x-circle',
  close: 'ph:x',
  delete: 'ph:trash',
  clear: 'ph:x-circle',
  success: 'ph:check-circle',
  info: 'ph:info',
  warning: 'ph:warning',
  error: 'ph:warning-circle',
  prev: 'ph:caret-left',
  next: 'ph:caret-right',
  checkboxOn: 'ph:square',
  checkboxOff: 'ph:square',
  checkboxIndeterminate: 'ph:minus-square',
  delimiter: 'ph:circle',
  sortAsc: 'ph:caret-up',
  sortDesc: 'ph:caret-down',
  expand: 'ph:caret-down',
  menu: 'ph:list',
  subgroup: 'ph:caret-down',
  dropdown: 'ph:caret-down',
  radioOn: 'ph:circle',
  radioOff: 'ph:circle',
  edit: 'ph:pencil-simple',
  ratingEmpty: 'ph:star',
  ratingFull: 'ph:star-fill',
  ratingHalf: 'ph:star-half',
  loading: 'ph:circle-notch',
  first: 'ph:caret-double-left',
  last: 'ph:caret-double-right',
  unfold: 'ph:arrows-down-up',
  file: 'ph:file',
  plus: 'ph:plus',
  minus: 'ph:minus',
  calendar: 'ph:calendar',
  clock: 'ph:clock',
  eye: 'ph:eye',
  eyeOff: 'ph:eye-slash',
  upload: 'ph:upload',
  /** VColorInput 的色块按钮默认用 $color */
  color: 'ph:palette'
};
