import { fetchManagementDetail, saveManagementRecord } from './management';

export interface OssConfigForm {
  ossConfigId?: string;
  configKey: string;
  endpoint: string;
  bucketName: string;
  accessKey: string;
  secretKey: string;
  prefix: string;
  domainUrl: string;
  region: string;
  isHttps: string;
  accessPolicy: string;
  remark: string;
  status: string;
}
const url = '/resource/oss/config';
export function fetchOssConfig(id: string) {
  return fetchManagementDetail<OssConfigForm>(url, id);
}
export function saveOssConfig(data: OssConfigForm) {
  return saveManagementRecord(url, data, Boolean(data.ossConfigId));
}
