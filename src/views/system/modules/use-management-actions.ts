import { ref, watch, type Ref } from 'vue';
import { $t } from '@/locales';
import { message } from '@/utils/ui';
import { removeRecords } from '@/service/api/system/management';
import type { Row } from './resources';
import type { useDefinition } from './dictionaries';
import { confirmAction } from './actions';

export function useManagementActions(
  spec: ReturnType<typeof useDefinition>,
  rows: Readonly<Ref<Row[]>>,
  locked: (row: Row) => boolean,
  afterMutation: () => void,
  cascade: boolean
) {
  const selected = ref<(string | number)[]>([]);

  const id = (row: Row) => String(row[spec.id]);
  watch(rows, () => {
    selected.value = [];
  });
  async function change(question: string, send: () => Promise<{ error: unknown }>) {
    if (!(await confirmAction(question))) return;
    const res = await send();
    if (!res.error) {
      message.success($t('common.done'));
      afterMutation();
    }
  }
  function deleteRow(row: Row) {
    const name = String(row[spec.columns[0]]);
    return change($t('page.manage.system.deleteOne', { name }), () => removeRecords(spec.url, [id(row)]));
  }
  function batchDelete() {
    if (!selected.value.length || rows.value.some(row => locked(row) && selected.value.includes(id(row)))) return;
    const ids = [...selected.value];
    if (
      cascade &&
      rows.value.some(row => selected.value.includes(String(row.parentId)) && !selected.value.includes(id(row)))
    ) {
      message.warning($t('page.manage.system.incomplete'));
      return;
    }
    change($t('page.manage.system.deleteBatch', { count: ids.length }), () => removeRecords(spec.url, ids, cascade));
  }
  return { id, selected, change, deleteRow, batchDelete };
}
