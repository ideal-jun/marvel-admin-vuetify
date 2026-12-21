import { Extension, type Editor } from '@tiptap/core';
import { TableKit } from '@tiptap/extension-table';

import { NoticeTableView } from './notice-table-view';

export const noticeTables = TableKit.configure({
  table: { View: NoticeTableView, resizable: true, cellMinWidth: 48, handleWidth: 6, lastColumnResizable: true }
});

export const rowHeight = Extension.create({
  name: 'noticeRowHeight',
  addGlobalAttributes() {
    return [
      {
        types: ['tableRow'],
        attributes: {
          height: {
            default: null,
            parseHTML: element => Number(element.getAttribute('height')) || null
          }
        }
      }
    ];
  }
});

// 按实际列宽等比缩放整表。Tiptap 用每个单元格的 colwidth 保存列宽。
export function sizeTable(editor: Editor, scale: number) {
  const { state, view } = editor;
  const { $from } = state.selection;
  let depth = $from.depth;
  while (depth && $from.node(depth).type.name !== 'table') depth--;
  if (!depth) return;
  const table = $from.node(depth);
  const start = $from.start(depth);
  const tr = state.tr;
  table.descendants((node, offset) => {
    if (node.type.name === 'tableRow') return true;
    const pos = start + offset;
    const cell = view.nodeDOM(pos);
    if (!(cell instanceof HTMLTableCellElement)) return false;
    const widths = Array.from({ length: node.attrs.colspan }, (_, i) =>
      Math.max(48, Math.round((node.attrs.colwidth?.[i] || cell.offsetWidth / node.attrs.colspan) * scale))
    );
    tr.setNodeMarkup(pos, undefined, { ...node.attrs, colwidth: widths });
    return false;
  });
  view.dispatch(tr);
}

export function sizeRow(editor: Editor, delta: number) {
  const { $from } = editor.state.selection;
  let depth = $from.depth;
  while (depth && $from.node(depth).type.name !== 'tableRow') depth--;
  if (!depth) return;
  const row = editor.view.nodeDOM($from.before(depth));
  if (row instanceof HTMLTableRowElement) {
    editor
      .chain()
      .focus()
      .updateAttributes('tableRow', { height: Math.max(24, row.offsetHeight + delta) })
      .run();
  }
}
