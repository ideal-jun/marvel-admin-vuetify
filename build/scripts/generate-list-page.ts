import { generatePages } from '../plugins/router';
import { readFileSync } from 'node:fs';
import { renderGenPage } from './ruoyi-page';
import { scaffoldPage, writePage } from './list-page';

const [target, title, option, ...extra] = process.argv.slice(2);
try {
  if (!target || !title || (option && option !== '--dry-run') || extra.length) {
    throw new Error(
      '用法：pnpm gen:page catalog/product 商品 [--dry-run] 或 pnpm gen:page --from table.json [--dry-run]'
    );
  }
  const generated = target === '--from' ? await renderGenPage(JSON.parse(readFileSync(title, 'utf8'))) : undefined;
  const path = generated?.path ?? target;
  const dryRun = option === '--dry-run';
  const source = generated
    ? writePage('src/views', path, generated.source, dryRun)
    : scaffoldPage('src/views', path, title, dryRun);
  if (option) {
    console.log(source);
  } else {
    generatePages();
    console.log('已生成 src/views/' + path + '/index.vue，若依菜单组件路径为 ' + path + '/index');
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
