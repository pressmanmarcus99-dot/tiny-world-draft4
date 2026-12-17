// The phone's Bag app: what you bought and have not used yet. Eat or use the consumables, admire the keepsakes, throw things away.
export interface BagRow {
  key: string;
  name: string;
  qty: number;
  kind: 'use' | 'keep';
  effect: string;
  shop: string;
}
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
export class BagApp {
  readonly root = el('div', 'p-page');
  onUse: (key: string) => string = () => '';
  onDrop: (key: string) => void = () => undefined;
  private msg = '';
  private rows: BagRow[] = [];
  private key = '';

  setRows(rows: BagRow[], capacity: number): void {
    this.rows = rows;
    const key = JSON.stringify([rows, this.msg, capacity]);
    if (key === this.key) return;
    this.key = key;
    const r = this.root;
    r.replaceChildren();
    const n = rows.reduce((s, x) => s + x.qty, 0);
    r.append(el('div', 'p-empty', n ? `${n} of ${capacity} items` : 'Your bag is empty. Things you buy in shops end up here.'));
    if (this.msg) r.append(el('div', 'p-empty', this.msg));
    for (const group of [['use', 'Use or eat'], ['keep', 'Keepsakes']] as const) {
      const list = rows.filter((x) => x.kind === group[0]);
      if (!list.length) continue;
      r.append(el('b', '', group[1]));
      for (const it of list) {
        const row = el('div', 'row');
        row.append(el('span', '', `${it.name}${it.qty > 1 ? ` ×${it.qty}` : ''}  ·  ${it.effect}  ·  from ${it.shop}`));
        if (it.kind === 'use') {
          const b = el('button', '', 'Use');
          b.dataset.bag = `use:${it.key}`;
          b.onclick = () => {
            this.msg = this.onUse(it.key);
            this.key = '';
            this.setRows(this.rows, capacity);
          };
          row.append(b);
        }
        const d = el('button', '', 'Drop');
        d.dataset.bag = `drop:${it.key}`;
        d.onclick = () => {
          this.onDrop(it.key);
          this.msg = `Dropped ${it.name}.`;
        };
        row.append(d);
        r.append(row);
      }
    }
  }
}
