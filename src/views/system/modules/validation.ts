import { $t } from '@/locales/core';
import type { Field, ManagementKey } from './resources';

// 与后端各模块 BO 的校验长度保持一致。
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
  if (Array.isArray(value)) return !field.required || value.length > 0 || $t('validation.select', { label });
  const text = String(value ?? '');
  if (resource === 'dept' && key === 'parentId' && (!text.trim() || text === '0')) {
    return $t('validation.select', { label });
  }
  if (!text.trim()) return !field.required || $t('validation.fill', { label });
  if (resource === 'custom') return true;
  const limit = limits[resource]?.[key];
  if (limit && text.length > limit) return $t('validation.maxLength', { label, limit });
  if (key === 'userName' && text.length < 2) return $t('validation.accountLength');
  if (key === 'phoneNumber' && !/^1[3-9]\d{9}$/.test(text)) return $t('validation.phone');
  if (key === 'email' && !/^[^\s@]+@[^\s@]+$/.test(text)) return $t('validation.email');
  if (key === 'dictType' && !/^[a-z][a-z0-9_]*$/.test(text)) return $t('validation.dictType');
  if (key === 'perms' && !/^[a-zA-Z0-9_]+:[a-zA-Z0-9_*]+:[a-zA-Z0-9_*]+$/.test(text))
    return $t('validation.permission');
  if (key === 'queryParam') {
    try {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return $t('validation.query');
    } catch {
      return $t('validation.query');
    }
  }
  return true;
}
