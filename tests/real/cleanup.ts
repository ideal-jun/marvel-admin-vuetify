export type Cleanup = () => Promise<void>;

// 注册顺序与创建顺序一致，逆序回收。某项失败仍继续清理其他资源。
export async function withCleanup(run: (defer: (fn: Cleanup) => void) => Promise<void>) {
  const stack: Cleanup[] = [];
  const failures: unknown[] = [];
  try {
    await run(fn => stack.push(fn));
  } catch (error) {
    failures.push(error);
  }
  for (const fn of stack.reverse()) {
    try {
      await fn();
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length) throw new AggregateError(failures, '回归或清理失败，请按运行标识核对测试数据');
}
