/* H5 原型。change 是百分数（6 表示 +6%），缺失传 null。 */
(function (root) {
  function model(items, {selectable = true, selected = null} = {}) {
    const known = item => Number.isFinite(item.change);
    const regular = items.filter(x => !x.summary);
    const largest = regular.reduce((m,x) => known(x) ? Math.max(m, Math.abs(x.change)) : m, 0);
    regular.sort((a,b) => known(a) && known(b) ? b.change - a.change : Number(known(b)) - Number(known(a)));
    // Rank distinct changes within each direction. Magnitude only controls width.
    const scale = [15, 10, 5];
    function ranks(sign) {
      const values = regular.filter(x => known(x) && sign * x.change > 0).map(x => x.change);
      const sorted = [...new Set(values)].sort((a,b) => sign * (b - a));
      return new Map(sorted.map((v,i) => [v, scale[Math.floor(i * scale.length / sorted.length)]]));
    }
    const rises = ranks(1), declines = ranks(-1);
    return {selectable, cells: regular.concat(items.filter(x => x.summary)).map(item => {
      const {id, name, count, change, summary} = item;
      const direction = summary ? 'summary' : !known(item) ? 'missing' : change > 0 ? 'rise' : change < 0 ? 'decline' : 'flat';
      const amplitude = !summary && known(item) ? Math.abs(change) : 0;
      const weight = largest ? amplitude / largest * regular.length : 0;
      const tint = direction === 'rise' ? 'r' + rises.get(change)
        : direction === 'decline' ? 'g' + declines.get(change) : '';
      const rate = summary ? '' : !known(item) ? '--' : (change > 0 ? '+' : '') + change + '%';
      return {id, name, count: count ?? '--', rate, direction, weight, tint, pressed: selected === id};
    })};
  }

  function mount(host, items, options = {}) {
    const data = model(items, options);
    host.innerHTML = root.GJMarkup.render('stock-concept', 'group', data);
    const group = host.firstElementChild;
    if (data.selectable) group.addEventListener('click', event => {
      const cell = event.target.closest('button[data-id]');
      if (!cell) return;
      const select = cell.getAttribute('aria-pressed') !== 'true';
      for (const other of group.children) other.setAttribute('aria-pressed', String(select && other === cell));
      options.onChange?.(select ? cell.dataset.id : null);
    });
    return group;
  }
  root.GJStockConcept = {model, mount};
})(window);
