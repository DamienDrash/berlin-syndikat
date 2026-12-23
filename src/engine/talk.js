// Ablauf eines Gesprächs: Zeilen, Bedingungen, Wirkungen und Antworten (Aufbau: data/story/dsl.js).
// Ohne Oberfläche, damit Tests jeden Zweig durchspielen können.
export class Talk {
  // book: { test(cond), apply(fx), canPay(cost) }
  constructor(lines, book) {
    this.book = book;
    this.stack = [{ list: lines, i: 0 }];
    this.cur = null;         // { who, t } oder { ask: [Antworten], loop }
    this.done = false;
    this.next();
  }

  _push(list) { if (list && list.length) this.stack.push({ list, i: 0 }); }

  // Weiter zur nächsten sichtbaren Zeile oder Frage. Fragen brauchen choose().
  next() {
    if (this.cur && this.cur.ask) return this.cur;
    for (;;) {
      const top = this.stack[this.stack.length - 1];
      if (!top) { this.cur = null; this.done = true; return null; }
      if (top.i >= top.list.length) { this.stack.pop(); continue; }
      const it = top.list[top.i++];
      if (it.lines && !it.t && !it.ask) { this._push(!it.if || this.book.test(it.if) ? it.lines : it.else); continue; }
      if (it.if && !this.book.test(it.if)) continue;
      if (it.fx) this.book.apply(it.fx);
      if (it.ask) {
        if (this._ask(it.ask, it.loop)) return this.cur;
        continue;
      }
      if (it.t) { this.cur = it; return it; }
    }
  }

  _ask(options, loop) {
    const open = options.filter((o) => !o.if || this.book.test(o.if));
    if (!open.length) return false;
    this.cur = { ask: open, all: options, loop: Boolean(loop) };
    return true;
  }

  usable(i) {
    const o = this.cur && this.cur.ask && this.cur.ask[i];
    return Boolean(o) && (!o.cost || this.book.canPay(o.cost));
  }

  choose(i) {
    if (!this.usable(i)) return false;
    const { ask, all, loop } = this.cur;
    const o = ask[i];
    this.cur = null;
    if (o.cost) this.book.apply({ dirty: -o.cost });
    if (o.fx) this.book.apply(o.fx);
    if (loop && !o.exit) this._push([{ ask: all.filter((x) => x !== o), loop: true }]);
    this._push(o.lines);
    this.next();
    return true;
  }

  // Zeilen bis zur nächsten Frage oder zum Ende überspringen
  skip() {
    while (!this.done && this.cur && !this.cur.ask) this.next();
  }
}
