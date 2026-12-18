import { computed } from 'vue';
import type { ManagementRow as Row } from '@/service/api/system/management';
import { $t } from '@/locales/core';
type Label = keyof App.I18n.Schema['page']['manage']['system'];
type Options = Record<string, Label>;
const translate = (key: Label) => $t(`page.manage.system.${key}`);

export type { Row };
export type Choices = Record<string, string>;
export interface Field {
  key: string;
  label: string;
  kind?: 'department' | 'number' | 'secret' | 'area' | 'multi' | 'select' | 'tags';
  choices?: Choices;
  dict?: string;
  initial?: string | number;
  required?: boolean;
  writeOn?: 'create' | 'edit';
}
function field(
  key: string,
  label: Label,
  required = false,
  kind?: Field['kind'],
  initial?: string | number,
  choices?: Options
): Field {
  const options =
    choices &&
    computed(() => Object.fromEntries(Object.entries(choices).map(([value, text]) => [value, translate(text)])));
  return {
    key,
    required,
    kind,
    initial,
    get label() {
      return translate(label);
    },
    get choices() {
      return options?.value;
    }
  };
}
const required = (key: string, label: Label) => field(key, label, true);
const select = (key: string, label: Label, options: Options = {}, initial?: string) =>
  field(key, label, true, 'select', initial, options);
const sort = (key = 'orderNum') => field(key, 'order', true, 'number', 0);
const yes: Options = { Y: 'yes', N: 'no' };
const status = select('status', 'status', { '0': 'normal', '1': 'disabled' }, '0');
const remark = field('remark', 'remark', false, 'area');
const dept = select('deptId', 'deptId');
const parent = select('parentId', 'parent', {}, '0');
const result = select('status', 'result', { '0': 'success', '1': 'failure' });
const device = select('deviceType', 'deviceType', { pc: 'pc', android: 'android', ios: 'ios', xcx: 'mini' }, 'pc');
const created = field('createTime', 'created');
const base = (title: Label, id: string, fields: Field[], search: string[], columns: string[]) => ({
  get title() {
    return translate(title);
  },
  id,
  fields,
  search,
  columns
});
export const resources = {
  user: base(
    'user',
    'userId',
    [
      required('userName', 'account'),
      required('nickName', 'nickname'),
      field('password', 'loginPassword', true, 'secret'),
      dept,
      field('phoneNumber', 'phoneNumber'),
      field('email', 'email'),
      select('gender', 'gender', { '0': 'male', '1': 'female', '2': 'unknown' }, '2'),
      field('roleIds', 'role', true, 'multi'),
      field('postIds', 'post', false, 'multi'),
      status,
      remark
    ],
    [],
    []
  ),
  role: base(
    'role',
    'roleId',
    [required('roleName', 'roleName'), required('roleKey', 'roleKey'), sort('roleSort'), status, remark],
    ['roleName', 'roleKey', 'status'],
    ['roleName', 'roleKey', 'remark', 'status', 'roleSort', 'createTime']
  ),
  menu: base(
    'menu',
    'menuId',
    [
      parent,
      select('menuType', 'menuType', { M: 'folder', C: 'menu', F: 'button' }, 'C'),
      required('menuName', 'menuName'),
      sort(),
      required('path', 'path'),
      field('component', 'component'),
      field('perms', 'perms'),
      field('icon', 'icon'),
      field('queryParam', 'query'),
      field('activeMenu', 'activeMenu'),
      select('isFrame', 'external', yes, 'N'),
      select('isCache', 'cache', yes, 'Y'),
      select('visible', 'visibility', { '0': 'visible', '1': 'hidden' }, '0'),
      status,
      field('ext', 'extra'),
      remark
    ],
    ['menuName', 'menuType', 'visible', 'status'],
    ['menuName', 'icon', 'menuType', 'component', 'path', 'status', 'visible', 'orderNum', 'perms']
  ),
  dept: base(
    'dept',
    'deptId',
    [
      parent,
      required('deptName', 'deptName'),
      field('deptCategory', 'deptCategory'),
      sort(),
      field('leader', 'leader', false, 'select'),
      field('phone', 'phone'),
      field('email', 'email'),
      status
    ],
    ['deptName', 'deptCategory', 'status'],
    ['deptName', 'deptCategory', 'orderNum', 'status', 'createTime']
  ),
  post: base(
    'post',
    'postId',
    [
      dept,
      required('postName', 'postName'),
      required('postCode', 'postCode'),
      field('postCategory', 'postCategory'),
      sort('postSort'),
      status,
      remark
    ],
    ['postName', 'postCode', 'deptId', 'status'],
    ['postCode', 'postName', 'deptName', 'postSort', 'status', 'createTime']
  ),
  dict: base(
    'dictType',
    'dictId',
    [required('dictName', 'dictName'), required('dictType', 'dictType'), remark],
    ['dictName', 'dictType'],
    ['dictName', 'dictType', 'remark', 'createTime']
  ),
  data: base(
    'data',
    'dictCode',
    [
      required('dictType', 'dictType'),
      required('dictLabel', 'dictLabel'),
      required('dictValue', 'dictValue'),
      sort('dictSort'),
      field('cssClass', 'cssClass'),
      select(
        'listClass',
        'listClass',
        {
          default: 'defaultStyle',
          primary: 'primary',
          success: 'success',
          info: 'info',
          warning: 'warning',
          danger: 'danger'
        },
        'default'
      ),
      select('isDefault', 'isDefault', yes, 'N'),
      remark
    ],
    ['dictLabel'],
    ['dictLabel', 'dictValue', 'dictSort', 'listClass', 'isDefault', 'remark']
  ),
  config: base(
    'config',
    'configId',
    [
      required('configName', 'configName'),
      required('configKey', 'configKey'),
      field('configValue', 'configValue', true, 'area'),
      select('configType', 'builtIn', yes, 'N'),
      remark
    ],
    ['configName', 'configKey', 'configType'],
    ['configName', 'configKey', 'configValue', 'configType', 'remark', 'createTime']
  ),
  notice: base(
    'notice',
    'noticeId',
    [
      required('noticeTitle', 'noticeTitle'),
      select('noticeType', 'noticeType', { '1': 'notification', '2': 'announcement' }, '1'),
      select('status', 'status', { '0': 'normal', '1': 'closed' }, '0'),
      field('noticeContent', 'content', true, 'area'),
      remark
    ],
    ['noticeTitle', 'createByName', 'noticeType'],
    ['noticeTitle', 'noticeType', 'status', 'createByName', 'createTime']
  ),
  client: base(
    'client',
    'id',
    [
      required('clientKey', 'clientKey'),
      field('clientSecret', 'clientSecret', true, 'secret'),
      field('grantTypeList', 'grantType', true, 'multi', undefined, {
        password: 'password',
        sms: 'sms',
        email: 'mail',
        xcx: 'mini',
        social: 'social'
      }),
      device,
      field('accessPathList', 'accessPaths', false, 'tags'),
      field('ipWhitelistList', 'allowlist', false, 'tags'),
      field('activeTimeout', 'activeTimeout', true, 'number', 1800),
      field('timeout', 'timeout', true, 'number', 604800),
      status
    ],
    ['clientId', 'clientKey', 'status'],
    ['clientId', 'clientKey', 'deviceType', 'grantTypeList', 'activeTimeout', 'timeout', 'status']
  ),
  oss: base(
    'file',
    'ossId',
    [
      field('fileName', 'fileName'),
      field('originalName', 'originalName'),
      field('fileSuffix', 'suffix'),
      field('service', 'service')
    ],
    ['originalName', 'fileSuffix', 'service', 'fileName'],
    ['originalName', 'fileName', 'fileSuffix', 'service', 'createTime']
  ),
  ossConfig: base(
    'storage',
    'ossConfigId',
    [
      required('configKey', 'storageKey'),
      required('endpoint', 'endpoint'),
      required('bucketName', 'bucket'),
      required('accessKey', 'accessKey'),
      field('secretKey', 'secret', true, 'secret'),
      field('prefix', 'prefix'),
      field('domainUrl', 'domain'),
      field('region', 'region'),
      select('isHttps', 'https', yes, 'N'),
      select('accessPolicy', 'policy', { '0': 'private', '1': 'public', '2': 'custom' }, '1'),
      remark
    ],
    ['configKey', 'bucketName', 'status'],
    ['configKey', 'endpoint', 'bucketName', 'region', 'isHttps', 'accessPolicy', 'status']
  ),
  logininfo: base(
    'loginLog',
    'infoId',
    [
      field('userName', 'username'),
      field('ipaddr', 'loginIp'),
      field('loginLocation', 'location'),
      field('browser', 'browser'),
      field('os', 'os'),
      result,
      field('msg', 'message'),
      field('loginTime', 'loginTime'),
      device
    ],
    ['userName', 'ipaddr', 'status'],
    ['userName', 'ipaddr', 'loginLocation', 'browser', 'os', 'status', 'msg', 'loginTime']
  ),
  operlog: base(
    'operationLog',
    'operId',
    [
      field('title', 'module'),
      field('operName', 'operator'),
      field('operIp', 'operationIp'),
      field('operLocation', 'operationLocation'),
      select('businessType', 'business', {
        '0': 'other',
        '1': 'create',
        '2': 'update',
        '3': 'remove',
        '4': 'grant',
        '5': 'exportData',
        '6': 'importData',
        '7': 'forceLogout',
        '8': 'generate',
        '9': 'clear'
      }),
      field('requestMethod', 'requestMethod'),
      result,
      field('operTime', 'operationTime'),
      field('costTime', 'cost'),
      field('operUrl', 'url'),
      field('method', 'method'),
      field('operParam', 'params'),
      field('jsonResult', 'response'),
      field('errorMsg', 'error')
    ],
    ['title', 'operName', 'status', 'businessType', 'operIp'],
    ['title', 'businessType', 'requestMethod', 'operName', 'operIp', 'status', 'operTime', 'costTime']
  )
};
export type Resource = keyof typeof resources;
export type ManagementKey = Resource | 'custom';
export function definition(key: Resource) {
  const item = resources[key];
  const log = key === 'logininfo' || key === 'operlog';
  const tree = key === 'dept' || key === 'menu';
  const urls: Partial<Record<Resource, string>> = {
    dict: '/system/dict/type',
    data: '/system/dict/data',
    logininfo: '/monitor/loginInfo',
    operlog: '/monitor/operlog',
    oss: '/resource/oss',
    ossConfig: '/resource/oss/config'
  };
  const extra = [
    created,
    field('deptName', 'deptName'),
    field('createByName', 'creator'),
    field('clientId', 'clientId'),
    select('status', 'defaultConfig', yes)
  ];
  const lookup = (name: string) => [...item.fields, ...extra].find(f => f.key === name) ?? { key: name, label: name };
  return {
    ...item,
    get title() {
      return item.title;
    },
    log,
    tree,
    url: urls[key] ?? '/system/' + key,
    permission: (log ? 'monitor:' : 'system:') + (key === 'data' ? 'dict' : key) + ':',
    filters: item.search.map(lookup),
    display: item.columns.map(lookup)
  };
}
export function formatCell(f: Field, row: Row) {
  const v = row[f.key];
  return (Array.isArray(v) ? v : [v]).map(x => f.choices?.[String(x)] ?? x ?? '—').join('、');
}

export function protectedRow(key: ManagementKey, row: Row) {
  if (key === 'config') return row.configType === 'Y';
  if (key === 'role') return row.roleKey === 'superadmin' || String(row.roleId) === '1761300000000000001';
  return key === 'ossConfig' && row.status === 'Y';
}
