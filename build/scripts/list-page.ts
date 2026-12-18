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

const templates = {
  crud: { file: 'product.vue', entity: 'product', label: '商品' },
  tree: { file: 'tree.vue', entity: 'category', label: '分类' },
  split: { file: 'split.vue', entity: 'asset', label: '资产' }
} as const;
export type PageTemplate = keyof typeof templates;

export function parsePageArgs(args: string[]) {
  const [target, title, ...options] = args;
  if (!target || !title || (target.startsWith('-') && target !== '--from') || title.startsWith('-'))
    throw new Error(
      '用法 pnpm gen:page 模块/资源 标题 [--template crud|tree|split] [--dry-run] 或 pnpm gen:page --from table.json [--dry-run]'
    );
  let template: PageTemplate | undefined;
  let dryRun = false;
  while (options.length) {
    const flag = options.shift();
    if (flag === '--dry-run' && !dryRun) dryRun = true;
    else if (flag === '--template' && !template && target !== '--from') {
      const value = options.shift();
      if (!value || !Object.hasOwn(templates, value)) throw new Error('请选择 crud、tree 或 split 模板');
      template = value as PageTemplate;
    } else throw new Error('不支持或重复的参数 ' + flag);
  }
  return { target, title, dryRun, template };
}

export function scaffoldPage(views: string, path: string, title: string, dryRun = false, kind: PageTemplate = 'crud') {
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u.test(title)) throw new Error('请输入有效的业务名称');
  const [moduleName, resource] = path.split('/');
  if ((kind === 'tree' && resource === 'parent') || (kind === 'split' && resource === 'dept')) {
    throw new Error('生成的主键与模板关联字段冲突，请更换资源名');
  }
  const { file, entity, label } = templates[kind];
  const template = readFileSync(new URL('../../examples/management/' + file, import.meta.url), 'utf8');
  const source = template.replace(new RegExp(`catalog|${entity}|${label}`, 'g'), key =>
    key === 'catalog' ? moduleName : key === entity ? resource : title
  );
  return writePage(views, path, source, dryRun);
}
