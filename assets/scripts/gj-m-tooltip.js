/* Native popover handles tap, keyboard activation, light dismiss and Escape. */
(() => {
  const triggers = new Map();
  const position = (popup, trigger) => {
    const anchor = trigger.getBoundingClientRect();
    const body = popup.querySelector('.gj-m-tooltip-body').getBoundingClientRect();
    const arrow = popup.querySelector('.gj-m-tooltip-arrow').getBoundingClientRect();
    const bounds = document.documentElement;
    const gutter = parseFloat(getComputedStyle(bounds).fontSize) * 0.08;
    const width = body.width;
    const center = anchor.left + anchor.width / 2;
    const left = Math.max(gutter, Math.min(center - width / 2, bounds.clientWidth - gutter - width));
    const height = body.height + arrow.height;
    const below = anchor.top < height + gutter && bounds.clientHeight - anchor.bottom > anchor.top;
    popup.style.left = left + 'px';
    popup.style.top = (below ? anchor.bottom : Math.max(gutter, anchor.top - height)) + 'px';
    const arrowInset = Math.min(width / 2, gutter + arrow.width / 2);
    popup.style.setProperty('--gj-m-tooltip-arrow-x', Math.max(arrowInset, Math.min(center - left, width - arrowInset)) + 'px');
    popup.dataset.side = below ? 'below' : 'above';
    popup.dataset.positioned = '';
  };

  document.addEventListener('toggle', event => {
    const popup = event.target;
    if (!popup.matches('.gj-m-tooltip[popover]')) return;
    if (event.newState === 'closed') {
      triggers.delete(popup);
      delete popup.dataset.positioned;
      return;
    }
    const trigger = event.source || document.querySelector('[popovertarget="' + CSS.escape(popup.id) + '"]');
    if (!trigger) return;
    triggers.set(popup, trigger);
    position(popup, trigger);
  }, true);

  const reposition = () => {
    for (const [popup, trigger] of triggers) {
      if (popup.matches(':popover-open')) position(popup, trigger);
    }
  };
  window.addEventListener('resize', reposition);
  window.addEventListener('scroll', reposition, { capture: true, passive: true });
})();
