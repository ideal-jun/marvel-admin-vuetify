import { TableView } from '@tiptap/extension-table';
import { closeHistory } from '@tiptap/pm/history';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { TableMap } from '@tiptap/pm/tables';
import type { EditorView, ViewMutationRecord } from '@tiptap/pm/view';

export class NoticeTableView extends TableView {
  private readonly observer = new ResizeObserver(() => this.layout());
  private readonly corner = this.grip('table-grip');
  private readonly lines: HTMLElement[] = [];
  private frame = 0;

  constructor(
    node: ProseMirrorNode,
    minWidth: number,
    private view: EditorView,
    attrs?: Record<string, string>
  ) {
    super(node, minWidth, view, attrs);
    this.observer.observe(this.table);
  }

  private grip(className: string, rowIndex?: number) {
    const handle = document.createElement('div');
    handle.className = className;
    handle.contentEditable = 'false';
    handle.addEventListener('pointerdown', event => this.startDrag(event, handle, rowIndex));
    this.dom.append(handle);
    return handle;
  }

  // 手柄放在可编辑文档外，避免进入复制内容或公告 HTML。
  private layout() {
    const { table } = this;
    this.corner.style.left = `${table.offsetLeft + table.offsetWidth}px`;
    this.corner.style.top = `${table.offsetTop + table.offsetHeight}px`;
    while (this.lines.length > table.rows.length) this.lines.pop()?.remove();
    Array.from(table.rows).forEach((row, i) => {
      const line = (this.lines[i] ??= this.grip('row-grip', i));
      line.style.left = `${table.offsetLeft}px`;
      line.style.top = `${table.offsetTop + row.offsetTop + row.offsetHeight}px`;
      line.style.width = `${table.offsetWidth}px`;
    });
  }

  override update(node: ProseMirrorNode) {
    if (!super.update(node)) return false;
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.layout());
    return true;
  }

  override ignoreMutation(mutation: ViewMutationRecord) {
    if (
      mutation.type === 'attributes' &&
      mutation.attributeName === 'style' &&
      mutation.target instanceof HTMLTableRowElement
    )
      return true;
    return super.ignoreMutation(mutation);
  }

  stopEvent(event: Event) {
    return event.target instanceof HTMLElement && event.target.matches('.table-grip, .row-grip');
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
  }

  private startDrag(event: PointerEvent, handle: HTMLElement, index?: number) {
    if (!this.view.editable || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    const { table, view, node } = this;
    const rows = Array.from(table.rows);
    const cols = Array.from(this.colgroup.children) as HTMLTableColElement[];
    const heights = rows.map(row => row.offsetHeight);
    const widths = cols.map(col => col.getBoundingClientRect().width);
    const width = table.offsetWidth;
    const height = table.offsetHeight;
    const original = [table, ...cols, ...rows].map(el => el.style.cssText);
    let nextWidths: number[] | undefined;
    let nextHeights: number[] | undefined;
    handle.classList.add('dragging');

    // 拖动期间只预览尺寸，松开时一次性写入文档，取消则恢复。
    const controller = new AbortController();
    const { signal } = controller;
    handle.addEventListener(
      'pointermove',
      move => {
        const dx = move.clientX - event.clientX;
        const dy = move.clientY - event.clientY;
        if (index === undefined) {
          nextWidths = widths.map(w => Math.max(this.cellMinWidth, Math.round((w * (width + dx)) / width)));
          table.style.minWidth = '';
          table.style.width = `${nextWidths.reduce((sum, w) => sum + w, 0)}px`;
          nextWidths.forEach((w, i) => {
            cols[i].style.width = `${w}px`;
          });
        }
        nextHeights = heights.map((h, i) => {
          if (index !== undefined && index !== i) return h;
          const value = Math.max(24, Math.round(index === undefined ? (h * (height + dy)) / height : h + dy));
          rows[i].style.height = `${value}px`;
          return value;
        });
      },
      { signal }
    );

    const finish = (commit: boolean) => {
      controller.abort();
      handle.classList.remove('dragging');
      [table, ...cols, ...rows].forEach((el, i) => {
        el.style.cssText = original[i];
      });
      if (!commit || !nextHeights || node !== this.node || view.isDestroyed) return;
      const start = view.posAtDOM(this.contentDOM, 0);
      const tr = closeHistory(view.state.tr);
      node.forEach((_, offset, i) => {
        if (index === undefined || index === i) tr.setNodeAttribute(start + offset, 'height', nextHeights![i]);
      });
      if (nextWidths) {
        const map = TableMap.get(node);
        for (const offset of new Set(map.map)) {
          const { left, right } = map.findCell(offset);
          tr.setNodeAttribute(start + offset, 'colwidth', nextWidths.slice(left, right));
        }
      }
      view.dispatch(tr);
    };
    handle.addEventListener('pointerup', () => finish(true), { signal });
    handle.addEventListener('lostpointercapture', () => finish(false), { signal });
  }
}
