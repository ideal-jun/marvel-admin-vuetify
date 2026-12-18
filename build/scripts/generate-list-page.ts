import { generatePages } from '../plugins/router';
import { readFileSync } from 'node:fs';
import { renderGenPage } from './ruoyi-page';
import { parsePageArgs, scaffoldPage, writePage } from './list-page';

try {
  const { target, title, dryRun, template } = parsePageArgs(process.argv.slice(2));
  const generated = target === '--from' ? await renderGenPage(JSON.parse(readFileSync(title, 'utf8'))) : undefined;
  const path = generated?.path ?? target;
  const source = generated
    ? writePage('src/views', path, generated.source, dryRun)
    : scaffoldPage('src/views', path, title, dryRun, template);
  if (dryRun) {
    console.log(source);
  } else {
    generatePages();
    console.log('已生成 src/views/' + path + '/index.vue，若依菜单组件路径为 ' + path + '/index');
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
