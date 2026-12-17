import type { ManagementRow as Row } from '@/service/api/system/management';
export type { Row };
export type Choices = Record<string, string>;
export interface Field {
  key: string;
  label: string;
  kind?: 'number' | 'secret' | 'area' | 'multi' | 'select' | 'tags';
  choices?: Choices;
  dict?: string;
  initial?: string | number;
  required?: boolean;
  writeOn?: 'create' | 'edit';
}
function field(
  key: string,
  label: string,
  required = false,
  kind?: Field['kind'],
  initial?: string | number,
  choices?: Choices
): Field {
  return { key, label, required, kind, initial, choices };
}
const required = (key: string, label: string) => field(key, label, true);
const select = (key: string, label: string, options: Choices = {}, initial?: string) =>
  field(key, label, true, 'select', initial, options);
const sort = (key = 'orderNum') => field(key, '排序', true, 'number', 0);
const yes = { Y: '是', N: '否' };
const status = select('status', '状态', { '0': '正常', '1': '停用' }, '0');
const remark = field('remark', '备注', false, 'area');
const dept = select('deptId', '所属部门');
const parent = select('parentId', '上级', {}, '0');
const result = select('status', '结果', { '0': '成功', '1': '失败' });
const device = select('deviceType', '设备类型', { pc: '电脑', android: '安卓', ios: 'iOS', xcx: '小程序' }, 'pc');
const created = field('createTime', '创建时间');
const base = (title: string, id: string, fields: Field[], search: string[], columns: string[]) => ({
  title,
  id,
  fields,
  search,
  columns
});
export const resources = {
  user: base(
    '用户',
    'userId',
    [
      required('userName', '用户账号'),
      required('nickName', '用户昵称'),
      field('password', '登录密码', true, 'secret'),
      dept,
      field('phoneNumber', '手机号码'),
      field('email', '邮箱'),
      select('gender', '性别', { '0': '男', '1': '女', '2': '未知' }, '2'),
      field('roleIds', '角色', true, 'multi'),
      field('postIds', '岗位', false, 'multi'),
      status,
      remark
    ],
    [],
    []
  ),
  role: base(
    '角色',
    'roleId',
    [required('roleName', '角色名称'), required('roleKey', '权限字符'), sort('roleSort'), status, remark],
    ['roleName', 'roleKey', 'status'],
    ['roleName', 'roleKey', 'remark', 'status', 'roleSort', 'createTime']
  ),
  menu: base(
    '菜单',
    'menuId',
    [
      parent,
      select('menuType', '菜单类型', { M: '目录', C: '菜单', F: '按钮' }, 'C'),
      required('menuName', '菜单名称'),
      sort(),
      required('path', '路由地址'),
      field('component', '组件路径'),
      field('perms', '权限标识'),
      field('icon', '图标'),
      field('queryParam', '路由参数'),
      field('activeMenu', '高亮菜单'),
      select('isFrame', '外链', yes, 'N'),
      select('isCache', '缓存', yes, 'Y'),
      select('visible', '显示状态', { '0': '显示', '1': '隐藏' }, '0'),
      status,
      field('ext', '扩展参数'),
      remark
    ],
    ['menuName', 'menuType', 'visible', 'status'],
    ['menuName', 'icon', 'menuType', 'component', 'path', 'status', 'visible', 'orderNum', 'perms']
  ),
  dept: base(
    '部门',
    'deptId',
    [
      parent,
      required('deptName', '部门名称'),
      field('deptCategory', '部门类别'),
      sort(),
      field('leader', '负责人', false, 'select'),
      field('phone', '电话'),
      field('email', '邮箱'),
      status
    ],
    ['deptName', 'deptCategory', 'status'],
    ['deptName', 'deptCategory', 'orderNum', 'status', 'createTime']
  ),
  post: base(
    '岗位',
    'postId',
    [
      dept,
      required('postName', '岗位名称'),
      required('postCode', '岗位编码'),
      field('postCategory', '岗位类别'),
      sort('postSort'),
      status,
      remark
    ],
    ['postName', 'postCode', 'deptId', 'status'],
    ['postCode', 'postName', 'deptName', 'postSort', 'status', 'createTime']
  ),
  dict: base(
    '字典类型',
    'dictId',
    [required('dictName', '字典名称'), required('dictType', '字典类型'), remark],
    ['dictName', 'dictType'],
    ['dictName', 'dictType', 'remark', 'createTime']
  ),
  data: base(
    '字典数据',
    'dictCode',
    [
      required('dictType', '字典类型'),
      required('dictLabel', '字典标签'),
      required('dictValue', '字典键值'),
      sort('dictSort'),
      field('cssClass', '样式类名'),
      select(
        'listClass',
        '回显样式',
        { default: '默认', primary: '主要', success: '成功', info: '信息', warning: '警告', danger: '危险' },
        'default'
      ),
      select('isDefault', '默认值', yes, 'N'),
      remark
    ],
    ['dictLabel'],
    ['dictLabel', 'dictValue', 'dictSort', 'listClass', 'isDefault', 'remark']
  ),
  config: base(
    '参数配置',
    'configId',
    [
      required('configName', '参数名称'),
      required('configKey', '参数键名'),
      field('configValue', '参数键值', true, 'area'),
      select('configType', '系统内置', yes, 'N'),
      remark
    ],
    ['configName', 'configKey', 'configType'],
    ['configName', 'configKey', 'configValue', 'configType', 'remark', 'createTime']
  ),
  notice: base(
    '通知公告',
    'noticeId',
    [
      required('noticeTitle', '公告标题'),
      select('noticeType', '公告类型', { '1': '通知', '2': '公告' }, '1'),
      select('status', '状态', { '0': '正常', '1': '关闭' }, '0'),
      field('noticeContent', '公告内容', true, 'area'),
      remark
    ],
    ['noticeTitle', 'createByName', 'noticeType'],
    ['noticeTitle', 'noticeType', 'status', 'createByName', 'createTime']
  ),
  client: base(
    '客户端',
    'id',
    [
      required('clientKey', '客户端标识'),
      field('clientSecret', '客户端密钥', true, 'secret'),
      field('grantTypeList', '授权类型', true, 'multi', undefined, {
        password: '密码',
        sms: '短信',
        email: '邮件',
        xcx: '小程序',
        social: '第三方'
      }),
      device,
      field('accessPathList', '访问路径', false, 'tags'),
      field('ipWhitelistList', 'IP 白名单', false, 'tags'),
      field('activeTimeout', '活跃超时（秒）', true, 'number', 1800),
      field('timeout', '令牌有效期（秒）', true, 'number', 604800),
      status
    ],
    ['clientId', 'clientKey', 'status'],
    ['clientId', 'clientKey', 'deviceType', 'grantTypeList', 'activeTimeout', 'timeout', 'status']
  ),
  oss: base(
    '文件',
    'ossId',
    [
      field('fileName', '文件名'),
      field('originalName', '原始名称'),
      field('fileSuffix', '文件后缀'),
      field('service', '服务商')
    ],
    ['originalName', 'fileSuffix', 'service', 'fileName'],
    ['originalName', 'fileName', 'fileSuffix', 'service', 'createTime']
  ),
  ossConfig: base(
    '存储配置',
    'ossConfigId',
    [
      required('configKey', '配置标识'),
      required('endpoint', '访问站点'),
      required('bucketName', '存储桶'),
      required('accessKey', '访问密钥 ID'),
      field('secretKey', '访问密钥', true, 'secret'),
      field('prefix', '前缀'),
      field('domainUrl', '自定义域名'),
      field('region', '区域'),
      select('isHttps', 'HTTPS', yes, 'N'),
      select('accessPolicy', '访问策略', { '0': '私有', '1': '公开', '2': '自定义' }, '1'),
      remark
    ],
    ['configKey', 'bucketName', 'status'],
    ['configKey', 'endpoint', 'bucketName', 'region', 'isHttps', 'accessPolicy', 'status']
  ),
  logininfo: base(
    '登录日志',
    'infoId',
    [
      field('userName', '用户名'),
      field('ipaddr', '登录 IP'),
      field('loginLocation', '登录地点'),
      field('browser', '浏览器'),
      field('os', '操作系统'),
      result,
      field('msg', '提示信息'),
      field('loginTime', '登录时间'),
      device
    ],
    ['userName', 'ipaddr', 'status'],
    ['userName', 'ipaddr', 'loginLocation', 'browser', 'os', 'status', 'msg', 'loginTime']
  ),
  operlog: base(
    '操作日志',
    'operId',
    [
      field('title', '系统模块'),
      field('operName', '操作人员'),
      field('operIp', '操作 IP'),
      field('operLocation', '操作地点'),
      select('businessType', '业务类型', {
        '0': '其他',
        '1': '新增',
        '2': '修改',
        '3': '删除',
        '4': '授权',
        '5': '导出',
        '6': '导入',
        '7': '强退',
        '8': '生成代码',
        '9': '清空数据'
      }),
      field('requestMethod', '请求方式'),
      result,
      field('operTime', '操作时间'),
      field('costTime', '耗时（毫秒）'),
      field('operUrl', '请求地址'),
      field('method', '方法'),
      field('operParam', '请求参数'),
      field('jsonResult', '返回结果'),
      field('errorMsg', '错误信息')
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
    field('deptName', '部门名称'),
    field('createByName', '创建人'),
    field('clientId', '客户端 ID'),
    select('status', '默认配置', yes)
  ];
  const lookup = (name: string) => [...item.fields, ...extra].find(f => f.key === name) ?? field(name, name);
  return {
    ...item,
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
