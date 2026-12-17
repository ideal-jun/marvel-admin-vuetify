import type { Field, ManagementKey } from './resources';

// 与若依各模块 BO 的校验长度保持一致。
const limits: Partial<Record<ManagementKey, Record<string, number>>> = {
  user: { userName: 30, nickName: 30, email: 50 },
  dept: { deptName: 30, deptCategory: 100, phone: 11, email: 50 },
  role: { roleName: 30, roleKey: 100 },
  post: { postName: 50, postCode: 64, postCategory: 100 },
  menu: { menuName: 50, path: 200, component: 200, perms: 100, activeMenu: 255, ext: 2000 },
  notice: { noticeTitle: 50 },
  config: { configKey: 100, configName: 100, configValue: 500 },
  dict: { dictName: 100, dictType: 100 },
  data: { dictLabel: 100, dictValue: 100, dictType: 100, cssClass: 100 }
};

export function validateField(resource: ManagementKey, field: Field, value: unknown) {
  const { key, label } = field;
  if (Array.isArray(value)) return !field.required || value.length > 0 || '请选择' + label;
  const text = String(value ?? '');
  if (!text.trim()) return !field.required || '请填写' + label;
  if (resource === 'custom') return true;
  const limit = limits[resource]?.[key];
  if (limit && text.length > limit) return label + '不能超过' + limit + '个字符';
  if (key === 'userName' && text.length < 2) return '用户账号至少需要2个字符';
  if (key === 'phoneNumber' && !/^1[3-9]\d{9}$/.test(text)) return '请输入正确的手机号';
  if (key === 'email' && !/^[^\s@]+@[^\s@]+$/.test(text)) return '请输入正确的邮箱地址';
  if (key === 'dictType' && !/^[a-z][a-z0-9_]*$/.test(text)) return '以小写字母开头，只能使用小写字母、数字和下划线';
  if (key === 'perms' && !/^[a-zA-Z0-9_]+:[a-zA-Z0-9_*]+:[a-zA-Z0-9_*]+$/.test(text))
    return '权限标识格式应为 system:user:list';
  if (key === 'queryParam') {
    try {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return '路由参数应为 JSON 对象';
    } catch {
      return '路由参数应为 JSON 对象';
    }
  }
  return true;
}
