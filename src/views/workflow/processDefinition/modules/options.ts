import type { Definition } from '@/service/api/workflow';

export function definitionActions(row: Pick<Definition, 'isPublish'>, can: (permission: string) => boolean) {
  const draft = row.isPublish === 0;
  const published = row.isPublish === 1;
  return {
    edit: draft && can('query') && can('edit'),
    remove: !published && can('remove'),
    publish: draft && can('publish'),
    unPublish: published && can('publish'),
    active: published && can('active'),
    copy: can('copy'),
    export: can('export')
  };
}
