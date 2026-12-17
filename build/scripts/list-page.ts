import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const reserved = new Set(['components', 'modules', 'hooks', 'utils']);

export function writePage(views: string, path: string, source: string, dryRun: boolean) {
  const parts = path.split('/');
  if (parts.length !== 2 || parts.some(part => !/^[a-z][a-zA-Z0-9]*$/.test(part) || reserved.has(part))) {
    throw new Error('路径格式应为 模块/资源，使用小驼峰命名，不能使用路由排除目录');
  }
  const [moduleName, resource] = parts;
  const parent = join(views, moduleName);
  const directory = join(parent, resource);
  if (existsSync(parent) && lstatSync(parent).isSymbolicLink()) throw new Error('模块目录不能是符号链接');
  if (existsSync(directory) || existsSync(directory + '.vue')) throw new Error('目标页面或目录已存在');
  if (!dryRun) {
    mkdirSync(parent, { recursive: true });
    mkdirSync(directory);
    writeFileSync(join(directory, 'index.vue'), source, { flag: 'wx' });
  }
  return source;
}

export function scaffoldPage(views: string, path: string, title: string, dryRun = false) {
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u.test(title)) throw new Error('请输入有效的业务名称');
  const [moduleName, resource] = path.split('/');
  const template = readFileSync(new URL('../../examples/management/product.vue', import.meta.url), 'utf8');
  const source = template.replace(/catalog|product|商品/g, key =>
    key === 'catalog' ? moduleName : key === 'product' ? resource : title
  );
  return writePage(views, path, source, dryRun);
}
