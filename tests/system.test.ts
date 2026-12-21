import assert from 'node:assert/strict';
import test from 'node:test';
import { fileName, fileType, pdfBlob } from '../src/views/system/oss/modules/file-display';
import { cleanFilters, listParams } from '../src/views/system/modules/filters';
import { permissionIds } from '../src/views/system/modules/permissions';
import { definition, resources } from '../src/views/system/modules/resources';
import type { Resource } from '../src/views/system/modules/resources';

test('联动选择包含半选父节点，不扩大到兄弟节点，保留长整型字符串', () => {
  const parent = '1761400000000000001';
  const child = '1761400000000000002';
  const leaf = '1761400000000000003';
  const tree = [
    {
      id: parent,
      label: '管理',
      children: [
        {
          id: child,
          label: '角色',
          children: [
            { id: leaf, label: '查询' },
            { id: '4', label: '删除' }
          ]
        }
      ]
    }
  ];
  assert.deepEqual(permissionIds(tree, [leaf], true), [leaf, child, parent]);
  assert.deepEqual(permissionIds(tree, [leaf], false), [leaf]);
  assert.deepEqual(permissionIds(tree, [], true), []);
});
test('系统管理的接口路径、权限前缀和字段定义保持一致', () => {
  assert.equal(definition('logininfo').url, '/monitor/loginInfo');
  assert.equal(definition('ossConfig').url, '/resource/oss/config');
  assert.equal(definition('data').permission, 'system:dict:');
  for (const key of Object.keys(resources) as Resource[]) {
    const spec = definition(key);
    for (const f of [...spec.filters, ...spec.display]) assert.notEqual(f.key, f.label);
    assert.equal(new Set(spec.fields.map(f => f.key)).size, spec.fields.length);
  }
});

test('搜索去掉空白条件，保留零值、布尔值和长 ID', () => {
  const id = '1761400000000000001';
  assert.deepEqual(cleanFilters({ id, name: '  张三 ', empty: ' ', status: 0, enabled: false, dept: null }), {
    id,
    name: '张三',
    status: 0,
    enabled: false
  });
});

test('操作日志和文件管理分别使用对应的日期参数', () => {
  const range = { beginTime: '2026-01-01', endTime: '2026-01-02' };
  assert.deepEqual(listParams('operlog', { ...range, businessType: 0 }), {
    businessTypes: 0,
    'params[beginTime]': '2026-01-01 00:00:00',
    'params[endTime]': '2026-01-02 23:59:59'
  });
  assert.deepEqual(listParams('oss', range), {
    'params[beginCreateTime]': '2026-01-01 00:00:00',
    'params[endCreateTime]': '2026-01-02 23:59:59'
  });
});

test('同一天覆盖全天，清空日期后不提交时间条件', () => {
  const day = '2026-01-01';
  assert.deepEqual(listParams('post', { beginTime: day, endTime: day }), {
    'params[beginTime]': '2026-01-01 00:00:00',
    'params[endTime]': '2026-01-01 23:59:59'
  });
  assert.deepEqual(listParams('post', { beginTime: null, endTime: null }), {});
});

test('文件列表、详情和筛选均不暴露存储字段', () => {
  const spec = definition('oss');
  for (const fields of [spec.display, spec.fields, spec.filters]) {
    assert.ok(fields.some(f => f.key === 'originalName'));
    assert.ok(!fields.some(f => ['fileName', 'url', 'ext1'].includes(f.key)));
  }
});

test('文件展示只取原名，识别图片与文件类型，未知格式回退到普通图标', () => {
  assert.equal(fileName('private/2026/截图.PNG'), '截图.PNG');
  assert.equal(fileName('C:\\fakepath\\报告.pdf'), '报告.pdf');
  assert.equal(fileName(null), '—');
  assert.ok(fileType('截图.PNG').image);
  assert.equal(fileType('截图.png.zip').icon, 'mdi-folder-zip-outline');
  assert.equal(fileType('报告.PDF').icon, 'mdi-file-pdf-box');
  assert.equal(fileType('unknown').icon, 'mdi-file-outline');
});

test('PDF 预览只接受 PDF 文件，兼容通用下载类型并拒绝 HTML 错误页', async () => {
  assert.ok(fileType('报告.PDF').pdf);
  assert.ok(!fileType('报告.pdf.xlsx').pdf);
  const original = new Blob(['%PDF-1.7\n%%EOF'], { type: 'application/octet-stream' });
  const pdf = await pdfBlob(original);
  assert.equal(pdf?.type, 'application/pdf');
  assert.equal(await pdf?.text(), await original.text());
  assert.equal(await pdfBlob(new Blob(['<html>登录</html>'], { type: 'application/pdf' })), null);
  assert.equal(await pdfBlob(new Blob([])), null);
});

test('音视频文件分类只匹配最后的扩展名，不改变 Office 和 PDF 预览', () => {
  assert.equal(fileType('音乐.MP3').media, 'audio');
  assert.equal(fileType('课程.webm').media, 'video');
  assert.equal(fileType('视频.mp4.docx').media, undefined);
  assert.equal(fileType('报告.pdf').media, undefined);
});
