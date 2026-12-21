import assert from 'node:assert/strict';
import test from 'node:test';
import { exceedsUploadLimit, uploadPercent } from '../src/utils/upload';

test('单文件允许 500 MB，超过一个字节即拒绝', () => {
  const size = 500 * 1024 * 1024;
  assert.equal(exceedsUploadLimit({ size }), false);
  assert.equal(exceedsUploadLimit({ size: size + 1 }), true);
});

test('上传总量未知时使用不定进度，未传完不提前进入处理状态', () => {
  assert.equal(uploadPercent(1), undefined);
  assert.equal(uploadPercent(0, 0), undefined);
  assert.equal(uploadPercent(0, 10), 0);
  assert.equal(uploadPercent(999, 1000), 99);
  assert.equal(uploadPercent(1000, 1000), 100);
});
