// Runs in Chromium. Counts describe the currently rendered state only.
function verifyComponentContracts({ inventory, panelId }) {
  const B = [], W = [], checks = {};
  const css = getComputedStyle;
  const rootSize = parseFloat(css(document.documentElement).fontSize);
  const visible = el => el.getClientRects().length && css(el).visibility === 'visible' && !el.closest('[inert], [hidden]');
  const scope = panelId ? document.getElementById(panelId) : document;
  const elements = selector => [...(scope?.querySelectorAll(selector) || [])].filter(visible);
  const label = el => el.id || el.classList[0] || el.localName;
  const check = (id, selector, inspect, issues = B) => {
    const matches = elements(selector);
    checks[id] = { inspected: matches.length, findings: 0 };
    for (const el of matches) {
      const issue = inspect(el);
      if (!issue) continue;
      checks[id].findings++;
      issues.push(`[${id}] ${label(el)} · ${issue}`);
    }
  };
  const numericMatch = (actual, expected) => Math.abs(actual - expected) <= 1;
  const token = (element, name, property) => {
    const probe = document.createElement('span');
    probe.hidden = true;
    probe.style.setProperty(property, `var(${name})`);
    element.append(probe);
    try { return css(probe).getPropertyValue(property); }
    finally { probe.remove(); }
  };
  check('navbar-subtitle', '.gj-m-navbar-subtitle', el => {
    if (!el.closest('.gj-m-navbar')) return '标准副标题位于 Navbar 外';
    const style = css(el);
    const size = Math.max(12, parseFloat(token(el, '--ds-type-p5-cn-r-font-size', 'font-size')));
    const line = token(el, '--ds-type-p5-cn-r-line-height', 'line-height');
    const weight = token(el, '--ds-type-p5-cn-r-font-weight', 'font-weight');
    const color = token(el, '--ds-text-secondary', 'color');
    if (!numericMatch(parseFloat(style.fontSize), size) || style.lineHeight !== line ||
        style.fontWeight !== weight || style.color !== color) {
      return `实际字号、行高、字重、颜色为 ${style.fontSize} / ${style.lineHeight} / ${style.fontWeight} / ${style.color}，规范为 ${size}px / ${line} / ${weight} / ${color}`;
    }
  });
  check('table-cell-scope', 'table.gj-m-table th', el => {
    const expected = el.closest('thead') ? 'col' : el.closest('tbody') ? 'row' : null;
    if (expected && el.scope !== expected) return `表头单元格应声明 scope="${expected}"`;
  });
  check('table-row-height', 'table.gj-m-table :is(thead,tbody) tr', el => {
    if (!el.cells.length || [...el.cells].some(cell => cell.rowSpan !== 1)) return;
    const height = el.getBoundingClientRect().height;
    if (!numericMatch(height, rootSize * .46) && !numericMatch(height, rootSize * .68)) {
      return `实测 ${height.toFixed(1)}px，单行／双行基准为 46／68`;
    }
  }, W);
  check('listbar-last-divider', '.gj-m-list-item:last-child .gj-m-list-item-content', el => {
    const style = css(el);
    if (style.boxShadow !== 'none' || parseFloat(style.borderBottomWidth) > 0) return '末行内容仍有边框或阴影，请核对分割线';
  }, W);
  check('info-list-final-divider', '.gj-m-card .gj-m-info-list > .gj-m-info-item:last-child', el => {
    const style = css(el);
    if (style.boxShadow !== 'none' || parseFloat(style.borderBottomWidth) > 0) return '卡片内信息列表末行仍有边框或阴影';
  }, W);
  check('steps-current', '.gj-m-steps', el => {
    const current = el.querySelectorAll(':scope > .gj-m-step:is([data-state="process"],[aria-current="step"])');
    if (current.length > 1) return '步骤条有多个当前步骤';
  });
  check('steps-empty-description', '.gj-m-steps[data-direction="vertical"] .gj-m-step-description', el => {
    if (!el.textContent.trim()) return '空描述仍生成占位节点';
  });
  const tabList = '.gj-m-tabs[role="tablist"]';
  const tabSpec = el => {
    const {kind, size, level} = el.dataset;
    if (kind === 'primary' || kind === 'secondary')
      return {type:'indicator', n:kind === 'primary' ? 2 : 3};
    if (kind === 'round' || kind === 'rectangle')
      return {type:'button', n:size === 'medium' ? 4 : 5};
    if (kind === 'segment') return {type:'segment', n:size === 'Large' ? 3 : size === 'small' ? 5 : 4};
    return {type:kind, n:Number(level?.slice(1))};
  };
  const local = '.gj-m-card,dialog,[role="dialog"],[role="alertdialog"],.gj-m-popup,.gj-m-popup-panel,.gj-m-sheet';
  check('tabs-spec', tabList, el => {
    const {type,n} = tabSpec(el);
    const {level,line,size} = el.dataset;
    if (type === 'text' && !/^L[1-5]$/.test(level)) return '纯文字页签需指定 L1–L5';
    if (type === 'indicator' && (![2,3].includes(n) || (level && level !== 'L'+n)))
      return '光标规格仅 L2、L3，需与组件类型一致';
    if (n === 1 && el.closest(local)) return 'L1 仅用于整个页面头部';
    if (type === 'indicator' && n === 2 && line && !['fixed','none'].includes(line))
      return 'L2 光标仅支持 fixed、none';
    if (type === 'button' || type === 'segment') {
      if (size && !['small','medium'].includes(size) && !(type === 'segment' && size === 'Large'))
        return '请核对页签 size 及大小写';
      if (level && level !== 'L'+n) return 'Level 与实际尺寸不一致';
    }
  });
  check('tabs-notice', tabList, el => {
    if (el.querySelector('.gj-m-tab-badge')) return '通知请用 dot 红点，业务数量跟随支持数量的标签';
    if (tabSpec(el).type === 'button' && el.querySelector('.gj-m-tab-dot'))
      return '按钮母版没有独立红点变体，请核对';
  }, W);
  // Only compare rows within a declared continuous region. Never infer depth from siblings across cards.
  const continuous = '[data-tabs-continuous]';
  const rows = group => [...group.querySelectorAll(tabList)].filter(el =>
    visible(el) && (el.closest(continuous) || el.closest('.gj-m-tabs-stack')) === group &&
    el.closest(local) === group.closest(local));
  const groups = '.gj-m-tabs-stack,[data-tabs-continuous]';
  check('tabs-depth', groups, group => {
    if (rows(group).slice(1).some(el => tabSpec(el).n === 1)) return 'L1 不能作为下层页签';
  });
  check('tabs-emphasis', groups, group => {
    const items = rows(group);
    const issues = new Set();
    let filled = 0;
    items.forEach((el,i) => {
      const {type,n} = tabSpec(el);
      const divider = el.closest('.gj-m-tabs-region[data-divider="true"]');
      if (divider && !divider.contains(items.at(-1))) issues.add('仅末层按需画分割线');
      if (type === 'button' && n === 4 && ++filled > 1) issues.add('连续区域仅保留一组实心按钮');
      if (!i || type === 'segment') return;
      const prev = tabSpec(items[i-1]);
      if (prev.type === 'segment') return;
      if (prev.n > n) issues.add('核对规格倒置与业务从属');
      if (prev.type === type && type === 'indicator') issues.add('避免光标连续使用');
      if (prev.type === type && type === 'text' && Math.abs(prev.n-n) <= 1) issues.add('相邻纯文字规格接近');
      if (prev.n === n && (prev.type === 'text' || prev.type === type)) issues.add('同级建议上强下弱');
    });
    return [...issues].join('，');
  }, W);
  check('tabs-selection', tabList, el => {
    const tabs = [...el.querySelectorAll('[role="tab"]')].filter(tab => tab.closest('[role="tablist"]') === el && visible(tab));
    if (!tabs.length) return;
    const selected = tabs.filter(tab => tab.getAttribute('aria-selected') === 'true');
    if (selected.length !== 1 || tabs.some(tab => !['true', 'false'].includes(tab.getAttribute('aria-selected')))) {
      return '单选页签组应声明各项选中状态，且恰有一项选中';
    }
    if (tabs.filter(tab => tab.tabIndex === 0).length !== 1) return '页签组应只有一个 Tab 键入口';
  });
  check('badge-dot', '.gj-m-badge-dot', el => {
    const rect = el.getBoundingClientRect();
    if (el.textContent.trim()) return '点状徽标应使用可访问名称表达状态，视觉上不承载数字或文案';
    if (!numericMatch(rect.width, rootSize * .08) || !numericMatch(rect.height, rootSize * .08)) {
      return `点状徽标实测 ${rect.width.toFixed(1)} × ${rect.height.toFixed(1)}px，基准为 8 × 8`;
    }
  });
  check('switch-state', '.gj-m-switch[role="switch"]', el => {
    if (!['true', 'false'].includes(el.getAttribute('aria-checked'))) return '开关缺少明确的二元状态';
  });
  check('calendar-week', '.gj-m-calendar-week', el => {
    if ([...el.children].filter(visible).length !== 7) return '日历星期行应显示 7 列';
  });
  check('image-rendering', 'img', el => {
    if (el.complete && !el.naturalWidth && el.currentSrc) return '图像完成加载后仍无可显示内容';
  });
  check('notice-copy', '.gj-m-notice-text', el => {
    if (!el.textContent.trim()) return '通知条正文为空';
  });
  check('checkbox-native', 'label.gj-m-checkbox', el => {
    if (!el.querySelector('input[type="checkbox"]')) return '标准复选标签内缺原生复选框';
  });
  check('input-control', 'label.gj-m-input, label.gj-m-textarea', el => {
    if (!el.control?.matches(el.matches('.gj-m-textarea') ? 'textarea' : 'input:not([type="hidden"])')) {
      return '标准输入外壳未关联实际可编辑控件';
    }
  });
  check('tabbar-current', '.gj-m-tabbar', el => {
    if (el.querySelectorAll('.gj-m-tabbar-item[aria-current]:not([aria-current="false"])').length > 1) {
      return '底部导航有多个当前入口';
    }
  });
  check('radio-group', '.gj-m-radio-group[role="radiogroup"]', el => {
    if (el.querySelectorAll('input[type="radio"]:checked,[role="radio"][aria-checked="true"]').length > 1) {
      return '单选组同时选中多个选项';
    }
  });
  check('range-bounds', 'input[type="range"],[role="slider"][aria-valuenow]', el => {
    const native = el.matches('input');
    const min = Number((native ? el.min : el.getAttribute('aria-valuemin')) || 0);
    const max = Number((native ? el.max : el.getAttribute('aria-valuemax')) || 100);
    const value = Number(native ? el.value : el.getAttribute('aria-valuenow'));
    if (![min, max, value].every(Number.isFinite) || min > value || value > max) {
      return `当前值与声明的可选范围冲突 ${min} / ${value} / ${max}`;
    }
  });
  check('icon-rendering', '.gj-inline-icon[data-gj-icon]', el => {
    const box = el.querySelector(':scope > svg')?.getBBox();
    if (!box?.width || !box?.height) return `内嵌图标缺少可绘制图形 ${el.dataset.gjIcon}`;
  });
  check('metric-content', '.gj-m-metric-num', el => {
    const metric = el.closest('.gj-m-metric,.gj-m-metric-tile');
    if (metric && visible(metric) && !el.textContent.trim()) return '可见指标缺少数值';
  });
  const present = inventory.filter(([, selector]) => elements(selector).length).map(([id]) => id);
  return { B, W, checks, present };
}

module.exports = { verifyComponentContracts };
