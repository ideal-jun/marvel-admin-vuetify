import type { useNavigation } from '../src/hooks/common/navigation';

// Compile-only checks for generated keys and module-local parameter declarations.
export function checkNavigation({ push }: ReturnType<typeof useNavigation>) {
  push('system/user/index');
  push('system/user/detail', { id: '123' });
  // @ts-expect-error Unknown page
  push('system/missing/index');
  // @ts-expect-error Missing user id
  push('system/user/detail');
  // @ts-expect-error Preserve large identifiers as strings
  push('system/user/detail', { id: 123 });
  // @ts-expect-error Nested components are not pages
  push('system/user/modules/user-search');
}
