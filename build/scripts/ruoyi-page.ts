import { format } from 'oxfmt';
import { generatePage } from '../../src/views/tool/gen/modules/generate';
export { readGenTable } from '../../src/views/tool/gen/modules/generate';

export async function renderGenPage(input: unknown) {
  const { path, source } = generatePage(input);
  const result = await format('index.vue', source, {
    singleQuote: true,
    printWidth: 120,
    trailingComma: 'none',
    htmlWhitespaceSensitivity: 'ignore'
  });
  if (result.errors.length) throw new Error('生成的页面格式错误');
  return { path, source: result.code };
}
