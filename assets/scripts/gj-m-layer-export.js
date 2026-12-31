/* 随 HTML 携带的图层来源。snapshot 仅读取页面，临时级联追踪在 finally 中恢复。 */
(function () {
  'use strict';
  const catalogNode = document.getElementById('gj-m-layer-catalog');
  if (!catalogNode) return;
  const catalog = JSON.parse(catalogNode.textContent);
  const variants = Object.values(catalog.components).flat().filter(definition => definition.kind === 'component');
  const buttonVariants = variants.filter(definition => definition.setNodeId === '161:6274');
  const ids = new WeakMap();
  const allocatedIds = new Set();
  let sequence = 0;
  const OMIT = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE', 'NOSCRIPT', 'TEMPLATE']);
  const INHERITED = new Set(['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height',
    'letter-spacing', 'text-align', 'text-indent', 'text-transform', 'visibility', 'cursor']);
  const STYLE_FIELDS = {
    textStyle: ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing'],
    effectStyle: ['box-shadow', 'filter', 'backdrop-filter'],
    paintStyle: ['background-image'],
    gridStyle: ['grid-template-columns', 'column-gap']
  };
  function iconReference(element) {
    const name = element.getAttribute('data-gj-icon');
    const asset = element.getAttribute('data-gj-src') || element.getAttribute('src') || '';
    const relative = asset.match(/assets\/icons\/([^?#]+)/)?.[1];
    const masked = getComputedStyle(element).getPropertyValue('--gj-icon').match(/iconfont\/([^/]+)\.svg/)?.[1];
    return catalog.icons[name] || catalog.icons[relative] || catalog.icons[masked];
  }

  function buttonMapping(element) {
    const textButton = element.matches('.gj-m-text-button');
    if (!textButton && !element.matches('button.gj-m-button')) return null;
    const classes = element.classList;
    const levels = ['Primary', 'Secondary', 'Tertiary', 'Ghost'].filter(level => classes.contains('gj-m-button-' + level.toLowerCase()));
    const sizes = ['Large', 'Medium', 'Small'].filter(size => classes.contains(
      (textButton ? 'gj-m-text-button-' : 'gj-m-button-') + size.toLowerCase()));
    if ((!textButton && levels.length !== 1) || sizes.length > 1) return null;
    const icons = Array.from(element.children).filter(child => child.matches('.gj-icon, [data-gj-icon]'));
    if (Array.from(element.children).some(child => !icons.includes(child) &&
      (!textButton || child.tagName !== 'SPAN' || child.childElementCount))) return null;
    const nodes = Array.from(element.childNodes);
    const label = nodes.filter(child => child.nodeType !== Node.COMMENT_NODE && !icons.includes(child))
      .map(child => child.textContent).join('').trim();
    const only = classes.contains('gj-m-button-icon-only');
    if (icons.length > 1 || (only && (icons.length !== 1 || label)) || (!only && !label)) return null;
    const icon = icons[0];
    const iconIndex = nodes.indexOf(icon);
    const hasText = child => child.nodeType !== Node.COMMENT_NODE && child.textContent.trim();
    const precedingText = icon && nodes.slice(0, iconIndex).some(hasText);
    if (precedingText && nodes.slice(iconIndex + 1).some(hasText)) return null;
    const names = {
      Level: levels[0], Size: sizes[0] || 'Medium',
      State: element.matches(':disabled, .is-disabled') ? 'disabled'
        : element.matches(':active, .is-pressed') ? 'pressed' : 'default',
      Icon: only ? 'Icon_Only' : icon ? (precedingText ? 'Right_Icon' : 'Left_Icon') : 'None',
      Shape: classes.contains('gj-m-button-pill') ? 'pill' : 'regular'
    };
    if (textButton) return mappedFamily('text-button', {
      size: names.Size, state: names.State, icon: names.Icon,
      Style: classes.contains('gj-m-text-button-blue') ? 'blue' : 'grey'
    }, { properties: { 'Label#1158:1': label }, icons: [{ element: icon, property: 'ButtonIcon#1158:0' }] });
    const matches = buttonVariants.filter(definition =>
      Object.entries(names).every(([name, value]) => definition.properties?.[name] === value));
    if (matches.length !== 1) return null;
    const definition = matches[0];
    return {
      definition, properties: only ? {} : { 'Label#2410:0': label },
      icons: [{ element: icon, property: 'ButtonIcon#87:0' }]
    };
  }
  function mappedVariant(setNodeId, axes, fields = {}) {
    const matches = variants.filter(definition => definition.setNodeId === setNodeId &&
      Object.keys(definition.properties || {}).length === Object.keys(axes).length &&
      Object.entries(axes).every(([name, value]) => definition.properties?.[name] === value));
    return matches.length === 1 ? { ...fields, definition: matches[0] } : null;
  }
  function mappedFamily(component, axes, fields = {}) {
    const matches = variants.filter(definition => definition.component === component &&
      Object.keys(definition.properties || {}).length === Object.keys(axes).length &&
      Object.entries(axes).every(([name, value]) => definition.properties?.[name] === value));
    return matches.length === 1 ? { ...fields, definition: matches[0] } : null;
  }
  function mappedNode(component, nodeId) {
    const matches = variants.filter(definition => definition.component === component && definition.nodeId === nodeId);
    return matches.length === 1 ? { definition: matches[0] } : null;
  }
  function declaredMapping(element, owner, issues) {
    const nodeId = element.getAttribute('data-gj-figma-node');
    const properties = parse(element, 'data-gj-props', issues);
    const candidates = variants.filter(definition => definition.component === owner);
    const matches = candidates.filter(definition => {
      if (nodeId && definition.nodeId === nodeId) return true;
      if (nodeId && definition.setNodeId !== nodeId) return false;
      const axes = Object.entries(definition.properties || {});
      return axes.length ? axes.every(([name, value]) => properties[name] === value)
        : !nodeId && candidates.length === 1;
    });
    if (matches.length !== 1) {
      issues.push({ layerId: idOf(element), code: matches.length ? 'component-mapping-ambiguous' : 'component-mapping-unresolved',
        component: owner, nodeId, candidates: matches.map(match => match.key) });
      return null;
    }
    const definition = matches[0];
    for (const [name, value] of Object.entries(definition.properties || {})) {
      if (Object.hasOwn(properties, name) && properties[name] !== value) {
        issues.push({ layerId: idOf(element), code: 'variant-property-mismatch', key: definition.key,
          property: name, expected: value, actual: properties[name] });
        return null;
      }
    }
    const icons = Array.from(element.querySelectorAll('[data-gj-icon-slot]'))
      .filter(icon => icon.closest('[data-gj-component]') === element)
      .map(icon => ({ element: icon, property: icon.getAttribute('data-gj-icon-slot'), validateProperty: true }));
    return { definition, properties, icons, content: parse(element, 'data-gj-content', issues), declared: true };
  }
  function text(element) {
    return element?.textContent.trim() || '';
  }
  function tabLabel(item) {
    const label = item.querySelector('.gj-m-tab-label') || item;
    return Array.from(label.childNodes).filter(node => !node.matches?.('.gj-m-tab-badge') && node.nodeType !== Node.COMMENT_NODE)
      .map(node => node.textContent).join('').trim();
  }
  function navbarMapping(element) {
    const title = element.querySelector(':scope > .gj-m-navbar-center > .gj-m-navbar-title');
    if (!title) return null;
    const subtitle = element.querySelector(':scope > .gj-m-navbar-center > .gj-m-navbar-subtitle');
    const back = element.querySelector(':scope > .gj-m-navbar-left > .gj-m-navbar-back');
    const arrow = back?.querySelector('.gj-icon');
    const backText = back?.querySelector('.gj-m-navbar-back-text');
    const actions = element.querySelectorAll(':scope > .gj-m-navbar-right > .gj-m-navbar-action');
    if (actions.length > 1 || (actions.length && !actions[0].querySelector('.gj-icon'))) return null;
    return mappedVariant('31:696', { Back: String(Boolean(backText)), BackArrow: String(Boolean(arrow)),
      Children: String(Boolean(subtitle)), Right: String(Boolean(actions.length)) }, {
      content: { title: text(title), ...(subtitle && { subtitle: text(subtitle) }), ...(backText && { back: text(backText) }) },
      icons: [{ element: arrow, property: 'NavBackIcon#111:0' },
        { element: actions[0]?.querySelector('.gj-icon'), property: 'NavMoreIcon#111:34' }]
    });
  }
  function tabsMapping(element) {
    const kind = element.dataset.kind;
    const items = Array.from(element.querySelectorAll(':scope > [role="tab"]'));
    const selected = items.filter(item => item.getAttribute('aria-selected') === 'true');
    const size = element.dataset.size || 'medium';
    if (selected.length !== 1 || !['small', 'medium'].includes(size)) return null;
    const labels = items.map(tabLabel);
    const selectedIndex = items.indexOf(selected[0]);
    const fields = { content: { labels, selectedIndex } };
    const count = String(items.length);
    if (kind === 'secondary') return mappedVariant('161:7882', { count }, fields);
    if (kind === 'round') return mappedVariant('161:7956', { count, Size: size === 'small' ? 'Small' : 'Medium' }, fields);
    if (kind !== 'segment' || ![2,3].includes(items.length)) return null;
    return mappedVariant('179:1417', { count, Size: size, Selected: ['first', 'second', 'third'][selectedIndex],
      style: element.dataset.shape || 'card' }, { ...fields, properties: {
      'Tab1#911:298': labels[0], 'Tab2#911:305': labels[1], 'Tab3#911:312': labels[2]
    } });
  }
  function tagMapping(element) {
    const classes = element.classList;
    const colors = ['blue', 'orange', 'red', 'grey', 'yellow', 'cyan', 'sky', 'deepblue', 'purple', 'pink', 'green']
      .filter(color => classes.contains('gj-m-tag-' + color));
    const filled = classes.contains('gj-m-tag-filled');
    const line = classes.contains('gj-m-tag-line');
    const icon = element.querySelector(':scope > .gj-icon');
    const small = classes.contains('gj-m-tag-small');
    if (colors.length > 1 || (filled && line) || (icon && (small || !filled)) ||
      classes.contains('gj-m-tag-icon') !== Boolean(icon)) return null;
    const color = colors[0] || 'blue';
    const style = filled ? 'filled' : line ? 'line' : 'Default';
    const shape = classes.contains('gj-m-tag-round') ? 'round' : 'rectangle';
    const label = Array.from(element.childNodes).filter(node => node !== icon && node.nodeType !== Node.COMMENT_NODE)
      .map(node => node.textContent).join('').trim();
    return mappedVariant(small ? '948:6308' : '948:6484', small ? { Size: 'small', Color: color, Style: style, shape }
      : { icon: String(Boolean(icon)), color, style, shape }, {
      properties: { [small ? 'tag#899:0' : 'tag#899:67']: label },
      icons: [{ element: icon, property: 'Instance#1595:5' }]
    });
  }
  function metricMapping(element) {
    const classes = element.classList;
    if (classes.contains('gj-m-metric-tile')) {
      const stat = element.querySelector(':scope > .gj-m-metric');
      if (!stat || !classes.contains('gj-m-metric-tile-gray')) return null;
      return mappedVariant('1930:24637', { Background: 'gray' }, {
        composition: { kind: 'gray-metric-tile', childLayerIds: [idOf(stat)] }
      });
    }
    const label = element.querySelector(':scope > .gj-m-metric-label');
    const value = element.querySelector(':scope > .gj-m-metric-value');
    const number = value?.querySelector('.gj-m-metric-num');
    if (!label || !number || (classes.contains('is-rise') && classes.contains('is-decline'))) return null;
    const info = element.querySelector('.gj-m-metric-info');
    const unit = value.querySelector('.gj-m-metric-unit');
    const labelText = Array.from(label.childNodes).filter(node => node !== info && node.nodeType !== Node.COMMENT_NODE)
      .map(node => node.textContent).join('').trim();
    return mappedVariant('210:2732', {
      color: classes.contains('is-rise') ? 'red' : classes.contains('is-decline') ? 'green' : 'Default',
      align: classes.contains('gj-m-metric-left') ? 'left' : 'center',
      label: label.compareDocumentPosition(value) & Node.DOCUMENT_POSITION_FOLLOWING ? 'top' : 'bottom'
    }, {
      properties: { 'infoicon#214:0': Boolean(info), 'unit#1871:20': Boolean(unit) },
      content: { label: labelText, value: text(number), ...(unit && { unit: text(unit) }) },
      icons: [{ element: info?.querySelector('.gj-icon'), fixed: 'icf_system_info', required: Boolean(info) }],
      presentation: { numberSize: ['n3', 'n5', 'n6'].find(size => classes.contains('gj-m-metric-' + size)) || 'default' }
    });
  }
  function projectedMapping(element) {
    if (!element.getAttribute('data-gj-h2f')?.split(',').includes('key')) return null;
    const defs = catalog.components[element.getAttribute('data-figma-key')] || [];
    const matches = defs.filter(d => d.kind === 'component');
    if (matches.length !== 1) return null;
    return {definition:matches[0],content:{text:text(element)},declared:true};
  }
  function automaticMapping(element) {
    if (element.matches('.gj-m-upload-head > .gj-m-button-tertiary') && text(element)==='上传') {
      const icon=element.querySelector('.gj-icon');
      if (icon && iconReference(icon)?.name==='icf_file_upload')
        return mappedVariant('1114:883',{size:element.matches('.gj-m-button-large')?'Large':'Medium'});
    }
    if (element.matches('.gj-m-navbar')) return navbarMapping(element);
    if (element.matches('.gj-m-tabs')) return tabsMapping(element);
    if (element.matches('.gj-m-tag')) return tagMapping(element);
    if (element.matches('.gj-m-metric, .gj-m-metric-tile')) return metricMapping(element);
    if (element.matches('.gj-m-tabs[data-kind="secondary"] > [role="tab"]')) {
      return mappedVariant('161:7863', { state: element.getAttribute('aria-selected') === 'true' ? 'selected' : 'default' },
        { properties: { 'Tab#911:282': tabLabel(element) } });
    }
    return buttonMapping(element) || standardMapping(element);
  }
  function chartMapping(element) {
    const query = selector => element.querySelector(selector);
    const all = selector => Array.from(element.querySelectorAll(selector));
    const type = element.dataset.gjChart;
    const values = {};
    let axis;
    const sequence = (prefix, list) => list.forEach((value, i) => { values[prefix + ' ' + (i + 1)] = value; });
    let mapped;
    if (type === 'curve') {
      const lines = all('.gj-m-chart-line-svg .gj-m-chart-line:not(.is-off):not([hidden])');
      const areas = all('.gj-m-chart-line-svg .gj-m-chart-area:not(.is-off):not([hidden])');
      if (areas.length && areas.length !== lines.length) return null;
      mapped = mappedVariant('2323:1170', { Series: String(lines.length), Style: areas.length ? 'Fill' : 'Default' });
      const labels = all('.gj-m-legend:not(.is-off):not([hidden])').map(text);
      if (labels.length !== lines.length) return null;
      sequence('系列', labels);
      axis = { nodeId: '1892:21688', values: { '单位': text(query('.gj-m-chart-unit')) } };
    } else if (type === 'diverging-bar') {
      const bars = query('.gj-m-chart-bars-h');
      const labels = all('.gj-m-chart-ycat');
      if (!bars || labels.length !== 5 ||
        bars.querySelectorAll(':scope > .gj-m-chart-bar-group > .gj-m-chart-bar').length !== 5 ||
        !bars.style.getPropertyValue('--zero').trim()) return null;
      mapped = mappedVariant('2323:1235', { Color: bars.matches('.is-updown') ? 'UpDown' : 'Series' });
      values['单位'] = text(query('.gj-m-chart-unit'));
      axis = { nodeId: '1892:21687', values: Object.fromEntries(labels.map((label, i) => ['类目 ' + (i + 1), text(label)])) };
    } else if (element.matches('.gj-m-chart-block') && query(':scope > .gj-m-chart-percent')) {
      const bar = query(':scope > .gj-m-chart-percent');
      const tall = bar.matches('.gj-m-chart-percent-lg');
      const count = bar.querySelectorAll(':scope > .gj-m-chart-percent-seg:not([hidden])').length;
      if (count !== (tall ? 5 : 2)) return null;
      mapped = mappedVariant('2323:1263', { Height: tall ? '16' : '8' });
      const head = query(':scope > .gj-m-chart-block-head');
      if (head?.children.length !== 2) return null;
      values['标题'] = text(head.children[0]);
      values['总量'] = text(head.children[1]);
      const labels = all('.gj-m-legend:not(.is-off):not([hidden])').map(legend => {
        const value = legend.nextElementSibling;
        return [text(legend), value?.matches('.gj-m-legend-value') ? text(value) : ''].filter(Boolean).join(' ');
      });
      if (labels.length !== count) return null;
      sequence('图例', labels);
    } else if (element.matches('.gj-m-chart-rings, .gj-m-chart-ring')) {
      if (element.matches('.gj-m-chart-rings > .gj-m-chart-ring')) return null;
      const rings = element.matches('.gj-m-chart-ring') ? [element] : all(':scope > .gj-m-chart-ring');
      if (rings.some(ring => ring.style.getPropertyValue('--gj-m-chart-ring-size').trim())) return null;
      mapped = mappedVariant('2323:1286', { Items: String(rings.length) });
      sequence('进度', rings.map(ring => text(ring.querySelector('.gj-m-chart-ring-value-text'))));
      sequence('指标', rings.map(ring => text(ring.querySelector('.gj-m-chart-ring-name'))));
    } else if (element.matches('.gj-m-chart-cloud')) {
      const words = all(':scope > .gj-m-chart-cloud-item:not([hidden])');
      mapped = mappedVariant('2323:1317', { Words: String(words.length) });
      sequence('关键词', words.map(text));
    }
    if (!mapped) return null;
    const names = Object.keys(mapped.definition.textProperties || {});
    if (!names.length || names.some(name => !Object.hasOwn(values, name.split('#')[0]))) return null;
    const result = { ...mapped, properties: Object.fromEntries(names.map(name => [name, values[name.split('#')[0]]])) };
    if (axis && mapped.definition.axisInstanceNodeId) {
      const source = mappedNode('chart', axis.nodeId)?.definition;
      if (source) {
        const properties = Object.fromEntries(Object.keys(source.textProperties || {}).flatMap(name => {
          const value = axis.values[name.split('#')[0]];
          return value !== undefined ? [[name, value]] : [];
        }));
        result.content = { axis: { instanceNodeId: mapped.definition.axisInstanceNodeId,
          nodeId: axis.nodeId, componentKey: source.key, properties } };
      }
    }
    return result;
  }
  function standardMapping(element) {
    const has = name => element.classList.contains(name);
    const query = selector => element.querySelector(selector);
    const bool = value => String(Boolean(value));
    const readContent = () => ({ text: text(element) });
    if (element.matches('[data-gj-chart], .gj-m-chart-block, .gj-m-chart-rings, .gj-m-chart-ring, .gj-m-chart-cloud')) {
      const chart = chartMapping(element);
      if (chart) return chart;
    }
    if (has('gj-m-tooltip')) {
      const mapped = mappedNode('tooltip', '1936:24766');
      if (mapped) return { ...mapped, content: { text: text(query('.gj-m-tooltip-body')) } };
    }
    if (has('gj-m-keyboard-mock')) return mappedNode('keyboard', '313:8541');
    if (has('gj-m-divider')) {
      const title = query(':scope > .gj-m-divider-title');
      return mappedFamily('divider', { Type: has('gj-m-divider-vertical') ? 'vertical' : 'horizontal',
        Dashed: bool(has('gj-m-divider-dashed')), Title: bool(title),
        Position: has('gj-m-divider-left') ? 'left' : has('gj-m-divider-right') ? 'right' : 'center' },
      { content: { title: text(title) } });
    }
    if (has('gj-m-mask')) return mappedVariant('161:5659', { Opacity: has('gj-m-mask-light') ? '45' : '60' });
    if (has('gj-m-footer')) {
      const type = has('gj-m-footer-end') ? 'label' : query(':scope > .gj-m-footer-links') ? 'chips-link'
        : query(':scope > .gj-m-footer-link') ? 'links' : 'content';
      return mappedFamily('footer', { Class: type }, { content: readContent() });
    }
    if (has('gj-m-avatar')) return mappedVariant('58:779', {
      Fill: has('is-default') ? 'default' : has('gj-m-avatar-contain') ? 'logo' : 'image',
      Circle: bool(has('gj-m-avatar-circle')), Size: has('gj-m-avatar-md') ? '36' : has('gj-m-avatar-sm') ? '32' : '44'
    }, { content: { image: query(':scope > img')?.getAttribute('data-gj-src') || query(':scope > img')?.getAttribute('src') } });
    if (has('gj-m-badge')) {
      const content = readContent();
      const dot = has('gj-m-badge-dot');
      if (!dot && !/^\d+$|^99\+$/.test(content.text)) return null;
      return mappedVariant('158:1331', {
        Type: dot ? 'Dot' : 'Number', Size: has('gj-m-badge-lg') ? 'Large' : 'Default',
        Stroke: has('gj-m-badge-stroke') ? 'True' : 'False', width: content.text.length > 1 ? 'Hug' : 'Fixed',
        Max: content.text === '99+' ? 'True' : 'False'
      }, { content });
    }
    if (has('gj-m-switch') && element.matches('[role="switch"]')) {
      const checked = element.matches('input[type="checkbox"]') ? element.checked : element.getAttribute('aria-checked') === 'true';
      return mappedVariant('58:3154', { Checked: bool(checked),
        Disabled: bool(element.matches(':disabled, [aria-disabled="true"]')), Size: has('gj-m-switch-sm') ? 'small' : 'Default' });
    }
    if (has('gj-m-checkbox') || has('gj-m-radio')) {
      const checkbox = has('gj-m-checkbox');
      const input = query(checkbox ? ':scope > input[type="checkbox"]' : ':scope > input[type="radio"]');
      if (!input) return null;
      const label = query(checkbox ? ':scope > .gj-m-checkbox-label' : ':scope > .gj-m-radio-label');
      const axes = { Checked: bool(input.checked || has('is-checked')), Disabled: bool(input.matches(':disabled') || has('is-disabled')) };
      if (checkbox) axes.Indeterminate = bool(input.indeterminate || has('is-indeterminate'));
      return mappedVariant(checkbox ? (label ? '58:11128' : '58:11096') : (label ? '216:5194' : '216:5181'),
        axes, { content: { label: text(label) || input.getAttribute('aria-label'), value: input.value } });
    }
    if (has('gj-m-checkbox-group') || has('gj-m-radio-group')) {
      const checkbox = has('gj-m-checkbox-group');
      const count = element.querySelectorAll(checkbox ? ':scope > .gj-m-checkbox' : ':scope > .gj-m-radio').length;
      return mappedVariant(checkbox ? '58:11264' : '216:5339', { Number: String(count) });
    }
    if (element.matches('input.gj-m-slider[type="range"]')) return mappedVariant('1832:49', {
      Type: element.closest('.gj-m-slider-step') ? 'Step' : 'Continuous', State: element.matches(':disabled') ? 'Disabled' : 'Default'
    }, { content: { value: element.value, min: element.min, max: element.max, step: element.step } });
    if (has('gj-m-loading')) {
      const state = { pull: ['Default', 'icf_Arrow_down'], release: ['Variant4', 'icf_Arrow_up'],
        loading: ['Variant2', 'icf_system_loading'] }[element.dataset.state];
      if (!state) return null;
      return mappedVariant('229:3484', { 'Property 1': state[0] }, { content: readContent(),
        icons: [{ element: query(':scope > .gj-icon'), fixed: state[1] }] });
    }
    if (has('gj-m-skeleton')) {
      const type = query('.gj-m-skeleton-avatar') ? 'avatar' : query('.gj-m-skeleton-image') ? 'Image'
        : query('.gj-m-skeleton-text') ? 'Text' : null;
      return type ? mappedVariant('161:7826', { 'Property 1': type }) : null;
    }
    if (has('gj-m-empty')) {
      const image = query('.gj-m-empty-image');
      const asset = image?.getAttribute('data-gj-src') || image?.getAttribute('src') || '';
      const type = !image ? 'text' : /\/(empty|search|network|permission|error)\.[^/?#]+(?:[?#].*)?$/.exec(asset)?.[1];
      if (!type || !query('.gj-m-empty-copy')) return null;
      return mappedVariant('161:5439', { Type: type, Text: 'true', button: bool(query('.gj-m-button')) }, {
        content: { title: text(query('.gj-m-empty-title')), description: text(query('.gj-m-empty-description')) }
      });
    }
    if (has('gj-m-fab')) {
      const icon = query(':scope > .gj-icon');
      const direction = { icf_Arrow_up: 'to_top', icf_Arrow_down: 'to_bottom' }[icon && iconReference(icon)?.name];
      return direction ? mappedFamily('floating-button', { direction, color: has('gj-m-fab-blue') ? 'blue' : 'default' }) : null;
    }
    if (has('gj-m-notice') && !has('gj-m-notice-small')) {
      const style = { default: 'Default', alert: 'Alert', message: 'Message', warning: 'Warning', success: 'success' }[element.dataset.tone || 'default'];
      const icon = query(':scope > .gj-icon');
      const mapped = style && mappedVariant('170:8272', { Style: style, Icon: icon ? 'True' : 'False' },
        { content: { text: text(query('.gj-m-notice-text')) } });
      const fixed = mapped?.definition.fixedIconBindings[0]?.layer;
      return fixed ? { ...mapped, icons: [{ element: icon, fixed }] } : mapped;
    }
    if (has('gj-m-sidebar')) return mappedNode('sidebar', '1124:8626');
    if (has('gj-m-info-list')) return mappedNode('info-list', has('gj-m-info-grid') ? '209:1647' : '210:2333');
    if (has('gj-m-upload-item')) return mappedVariant('1114:890', {
      State: has('is-error') ? 'Error' : has('is-uploading') ? 'Uploading' : 'Default',
      filesize: bool(query('.gj-m-upload-item-size'))
    }, { content: { name: text(query('.gj-m-upload-item-name')), size: text(query('.gj-m-upload-item-size')) } });
    if (has('gj-m-file-list-item')) return mappedVariant('1807:15986', {
      Icon: bool(query('.gj-m-file-list-icon > img')), FileInfo: bool(query('.gj-m-file-list-info > span')),
      Actions: bool(query('.gj-m-file-list-action'))
    }, { content: { name: text(query('.gj-m-file-list-name')), info: text(query('.gj-m-file-list-info')) } });
    if (has('gj-m-image')) {
      const ratio = has('gj-m-image-16x9') ? '16:9' : has('gj-m-image-1x1') ? '1:1' : '4:3';
      return mappedVariant('58:1904', { Ratio: ratio, State: has('is-error') ? 'Error' : has('is-loading') ? 'Loading' : 'Default' });
    }
    if (has('gj-m-image-viewer')) return mappedVariant('58:1942', { Multiple: bool(query('.gj-m-image-viewer-count')) });
    if (has('gj-m-search')) {
      const input = query('input[type="search"]');
      const mode = query('.gj-m-search-action') ? 'Inside' : element.closest('.gj-m-search-row') ? 'outside' : null;
      if (!input || !mode) return null;
      return mappedVariant('158:2572', { SearchButton: mode, style: has('gj-m-search-line') ? 'lined' : 'Default',
        state: element.matches(':focus-within, .is-focused') ? 'active' : 'Default', Size: has('gj-m-search-m') ? 'M' : 'L' },
      { content: { value: input.value, placeholder: input.placeholder } });
    }
    if (has('gj-m-gridnav')) {
      const columns = Number(element.dataset.columns);
      const count = element.querySelectorAll(':scope > .gj-m-gridnav-item').length;
      if (columns && count % columns === 0) return mappedFamily('gridnav', { grid: columns + '*' + count / columns });
      return null;
    }
    if (has('gj-m-gridnav-item')) {
      const columns = element.closest('.gj-m-gridnav')?.dataset.columns;
      const State = element.matches('[aria-busy="true"]') ? 'Loading'
        : element.matches(':disabled,[aria-disabled="true"]') ? 'Disabled'
          : element.matches(':active,[data-state="pressed"]') ? 'Pressed' : 'Default';
      return columns && mappedVariant('1680:6397', { Size: columns === '5' ? 'Small' : 'Medium', State }, {
        content: readContent(), icons: [{ element: query('img'), property: 'icon#1680:6' }]
      });
    }
    if (has('gj-m-index-bar')) return mappedNode('index-bar', '58:9974');
    if (has('gj-m-index-bar-item')) return mappedVariant('58:9967', { State: has('is-active') ? 'active' : 'default' }, { content: readContent() });
    if (has('gj-m-swiper')) return mappedVariant('58:4247', { 'serial indicator': bool(query(':scope > .gj-m-swiper-fraction')) });
    if (has('gj-m-swiper-indicator')) return mappedVariant('1680:5056', { Style: has('gj-m-swiper-indicator-dark') ? 'Dark' : 'Light' });
    if (has('gj-m-swiper-dot') && element.parentElement?.matches('.gj-m-swiper-indicator')) return mappedVariant('1680:5067', {
      active: bool(has('is-active')), style: element.parentElement.matches('.gj-m-swiper-indicator-dark') ? 'dark' : 'light'
    });
    if (has('gj-m-card')) {
      const card = mappedNode('card', '58:1740');
      if (!card) return null;
      const subtitle = query(':scope > .gj-m-card-head .gj-m-card-subtitle');
      return { ...card, properties: { 'Subtitle#1892:41': Boolean(subtitle), 'Subtitletext#1892:42': text(subtitle) } };
    }
    if (has('gj-m-card-header')) {
      const h2 = has('gj-m-card-header-h2');
      const icon = query(':scope > .gj-m-card-icon');
      const arrow = query(':scope > .gj-m-card-arrow');
      const action = arrow ? 'arrow' : query(':scope > .gj-m-text-button') ? 'more' : query(':scope > .gj-m-tag') ? 'tag' : 'none';
      return mappedVariant(h2 ? '1862:18534' : '58:1722',
        h2 ? { Bar: bool(query(':scope > .gj-m-card-bar')), Action: action } : { Icon: bool(icon), Action: action }, {
          content: { title: text(query(':scope > .gj-m-card-title')) },
          icons: [{ element: icon, property: 'CardHeaderIcon#102:0' },
            { element: arrow?.matches('.gj-icon') ? arrow : arrow?.querySelector('.gj-icon'), property: 'CardHeaderArrow#102:5' }]
        });
    }
    if (has('gj-m-tabbar')) return mappedVariant('58:611', { Content: element.dataset.content || 'icon+text' });
    if (has('gj-m-tabbar-item')) return mappedVariant('58:564', {
      Active: bool(has('is-active') || element.getAttribute('aria-current') === 'page'),
      Icon: bool(query('.gj-m-tabbar-icon')), Badge: bool(query('.gj-m-tabbar-dot')),
      Title: bool(query('.gj-m-tabbar-label'))
    }, { content: readContent() });
    if (has('gj-m-chip-group')) return mappedVariant('158:2018', { Layout: has('gj-m-chip-group-list') ? 'list' : 'grid' });
    if (has('gj-m-chip')) return mappedVariant('158:1520', {
      State: element.matches(':disabled, [aria-disabled="true"], .is-disabled') ? 'disabled'
        : element.matches('[aria-pressed="true"], .is-selected') ? 'selected' : 'default'
    }, { content: readContent() });
    if (has('gj-m-selection')) return mappedVariant('158:1890', { Type: 'plain', Align: has('gj-m-selection-center') ? 'center' : 'left' });
    if (has('gj-m-selection-item')) return mappedVariant('58:4766', {
      Type: 'plain',
      Align: element.closest('.gj-m-selection-center') ? 'center' : 'left',
      State: element.matches(':disabled, [aria-disabled="true"], .is-disabled') ? 'disabled'
        : element.matches('[aria-checked="true"], [aria-selected="true"], .is-selected') ? 'selected' : 'default'
    }, { content: readContent() });
    if (has('gj-m-input') || has('gj-m-textarea')) {
      const multi = has('gj-m-textarea');
      const control = query(multi ? 'textarea' : 'input');
      if (!control) return null;
      const state = control.matches(':disabled') || element.matches('.is-disabled,[aria-disabled="true"]') ? 'disabled'
        : has('is-over') ? 'over-limit' : has('is-error') || element.matches('[aria-invalid="true"]') || control.matches('[aria-invalid="true"]') ? 'error'
          : element.matches(':focus-within, .is-focused') ? 'typing' : control.value ? 'filled' : 'default';
      const mode = multi ? 'textarea' : 'input';
      const style = has('gj-m-' + mode + '-line') ? 'stroke' : 'default';
      const Size = has('gj-m-' + mode + '-m') ? 'M' : 'L';
      return mappedVariant(multi ? '161:4842' : '155:2373',
        multi ? { state, textlimited: bool(query(':scope > .gj-m-textarea-count')), style, Size } : { State: state, Style: style, Size },
        { content: { placeholder: control.placeholder, ...(control.type !== 'password' && { value: control.value }) } });
    }
    if (has('gj-m-stepper')) {
      const input = query('.gj-m-stepper-input');
      if (!input) return null;
      const state = element.matches('.is-disabled, [aria-disabled="true"]') || input.disabled ? 'disabled'
        : element.matches('.is-error') || input.matches('[aria-invalid="true"]') ? 'error'
          : has('is-limited') ? 'limited' : input.matches(':focus') ? 'active' : 'default';
      const boundary = state !== 'limited' ? 'none' : query('[data-dir="1"]:disabled') ? 'max'
        : query('[data-dir="-1"]:disabled') ? 'min' : 'none';
      return mappedVariant('158:2968', { State: state, Style: has('gj-m-stepper-line') ? 'stroke' : 'default',
        Boundary: boundary }, { content: { value: input.value, message: text(query('.gj-m-stepper-message')) } });
    }
    if (has('gj-m-select')) {
      const value = query('.gj-m-select-value');
      if (!value) return null;
      const State = element.matches(':disabled, .is-disabled') ? 'disabled'
        : element.matches('[aria-invalid="true"], .is-error') ? 'error'
          : element.matches('[aria-expanded="true"], .is-active') ? 'active'
            : value.matches('.is-placeholder') ? 'default' : 'filled';
      const Size = has('gj-m-select-m') ? 'M' : 'L';
      const Style = has('gj-m-select-line') ? 'stroke' : 'default';
      return mappedVariant(has('gj-m-datepicker') ? '173:10050' : '907:3644', has('gj-m-datepicker')
        ? { State: State === 'filled' ? 'default' : State, Size, Style, Type: value.matches('.gj-m-datepicker-range') ? 'range' : 'single',
          Filled: bool(!value.matches('.is-placeholder')) } : { State, Size, Style }, { content: { value: text(value) } });
    }
    if (has('gj-m-form-label') && query('.gj-m-form-label-text')) return mappedVariant('158:1010', {
      Asterisk: bool(query('.gj-m-form-required')), description: bool(query('.gj-m-form-desc')), Tooltip: bool(query('.gj-m-form-tip'))
    }, { content: { title: text(query('.gj-m-form-label-text')), description: text(query('.gj-m-form-desc')) } });
    if (has('gj-m-dialog-header')) {
      const icon = query('.gj-m-dialog-icon');
      const title = query('.gj-m-dialog-title');
      const message = query('.gj-m-dialog-message');
      const tone = ['success', 'error', 'warning'].find(name => icon?.classList.contains('is-' + name));
      const capitalized = value => value ? value[0].toUpperCase() + value.slice(1) : 'Default';
      const presence = value => value ? 'True' : 'False';
      return mappedVariant('161:4104', {
        Icon: presence(icon), Title: presence(title), Message: presence(message), Status: capitalized(tone)
      }, { content: { title: text(title), message: text(message) } });
    }
    if (has('gj-m-dialog-footer')) return mappedVariant('161:4250',
      { Buttons: String(element.querySelectorAll(':scope > .gj-m-button').length) });
    if (has('gj-m-cascader-tab') || has('gj-m-cascader-option')) return mappedVariant('58:4532', {
      Level: has('gj-m-cascader-tab') ? 'tab' : 'option',
      State: element.getAttribute('aria-selected') === 'true' ? 'selected' : 'default'
    }, { content: readContent() });
    if (has('gj-m-cascader') && query('.gj-m-selection')) return mappedNode('cascader', '1037:11552');
    if (has('gj-m-markdown-article') && has('gj-m-markdown')) return mappedNode('markdown', '1098:8027');
    if (has('gj-m-ai-think')) return mappedNode('ai-chat', '1135:10918');
    if (has('gj-m-client-labels')) return mappedNode('biz-220', '173:9488');
    if (has('gj-m-legend')) {
      const mark = query('.gj-m-legend-mark, .dot');
      if (!mark) return null;
      const style = ['line', 'dotline', 'dot', 'stack'].find(type => mark.classList.contains('is-' + type));
      return mappedVariant('1892:21392', { Style: style || 'dot' }, { content: readContent() });
    }
    if (has('gj-m-chart-indicator')) {
      const dots = [...element.querySelectorAll(':scope > .gj-m-chart-indicator-dot')]
        .filter(dot => dot.getClientRects().length && getComputedStyle(dot).visibility !== 'hidden');
      return dots.length ? mappedFamily('chart', { Series: dots.length === 1 ? 'Single' : 'Multiple' },
        { presentation: { visibleSeries: dots.length } }) : null;
    }
    if (has('gj-m-filter-item')) return mappedVariant('170:8300', {
      Type: has('gj-m-filter-item-icon') ? 'icon' : 'arrow',
      State: element.matches('[aria-expanded="true"]') ? 'open' : has('is-active') ? 'selected' : 'default',
      more: bool(has('gj-m-filter-more'))
    }, { content: { text: text(query('.gj-m-filter-item-text')) } });
    if (has('gj-m-filter-bar')) return mappedVariant('170:8344', {
      Count: String(element.querySelectorAll(':scope > .gj-m-filter-item:not(.gj-m-filter-more)').length),
      Align: has('gj-m-filter-bar-left') ? 'left' : 'fill', More: bool(query(':scope > .gj-m-filter-more'))
    });
    if (has('gj-m-steps') && element.dataset.direction === 'horizontal') return mappedVariant('218:6510', {
      'Property 1': String(element.querySelectorAll(':scope > .gj-m-step').length)
    });
    if (has('gj-m-step') && element.parentElement?.matches('.gj-m-steps')) {
      const list = element.parentElement;
      const items = Array.from(list.querySelectorAll(':scope > .gj-m-step'));
      const index = items.indexOf(element);
      if (items.length < 2) return null;
      const description = query('.gj-m-step-description');
      const set = list.dataset.direction === 'horizontal' ? '58:3236'
        : list.dataset.time === 'true' ? '58:3459' : '170:7971';
      return mappedVariant(set, { Status: element.dataset.state,
        Description: bool(text(description)), Section: index === 0 ? 'start' : index === items.length - 1 ? 'end' : 'middle' },
      { content: { title: text(query('.gj-m-step-title')), description: text(description), time: text(query('.gj-m-step-time:not(.is-placeholder)')) } });
    }
    if (has('gj-m-list-item') && !query('.gj-m-list-item-action')) return mappedVariant('58:2006', {
      Title: bool(query('.gj-m-list-item-label')), Description: bool(query('.gj-m-list-item-desc')),
      Prefix: bool(query('.gj-m-list-item-prefix')), Extra: bool(query('.gj-m-list-item-extra')),
      Arrow: bool(query('.gj-m-list-item-arrow')), Disabled: bool(element.matches(':disabled, [aria-disabled="true"], .is-disabled'))
    }, { content: { title: text(query('.gj-m-list-item-label')), text: text(query('.gj-m-list-item-text')),
      description: text(query('.gj-m-list-item-desc')), extra: text(query('.gj-m-list-item-extra')) } });
    if (element.matches('table.gj-m-table')) return mappedNode('table',
      element.closest('.gj-m-table-popover') ? '161:4723' : '161:4532');
    if (element.matches('th,td') && element.closest('table.gj-m-table')) {
      if (element.matches('th')) return mappedVariant('161:4405', {
        Select: bool(query('.gj-m-checkbox')), Sort: bool(query('.gj-m-table-sort')), Icon: bool(query('.gj-m-table-tip'))
      }, { content: readContent() });
      return mappedVariant('161:4459', { Type: has('gj-m-table-check') ? 'checkbox' : query('.gj-m-table-lines') ? 'double'
        : query('.gj-m-text-button') ? 'action' : 'single' }, { content: readContent() });
    }
    return null;
  }
  const COMPOSITION_SELECTORS = {
      'file-list': ':scope > .gj-m-file-list-item',
      gridnav: ':scope > .gj-m-gridnav-item',
      filter: ':scope > .gj-m-filter-bar',
      cascader: ':scope > .gj-m-cascader-head .gj-m-cascader-tab, :scope > .gj-m-cascader-options > .gj-m-cascader-option',
      steps: ':scope > .gj-m-step'
  };
  function compositionChildren(element) {
    const kind = Object.keys(COMPOSITION_SELECTORS).find(name => element.classList.contains('gj-m-' + name));
    if (!kind) return undefined;
    const children = Array.from(element.querySelectorAll(COMPOSITION_SELECTORS[kind]));
    return children.length ? { kind, childLayerIds: children.map(idOf) } : undefined;
  }
  const SIDES = ['top', 'right', 'bottom', 'left'];
  const SHORTHANDS = {
    padding: SIDES.map(s => 'padding-' + s), margin: SIDES.map(s => 'margin-' + s),
    inset: SIDES, gap: ['row-gap', 'column-gap'], overflow: ['overflow-x', 'overflow-y'],
    'border-radius': ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius'],
    background: ['background-color', 'background-image'],
    font: ['font-family', 'font-size', 'font-weight', 'font-style', 'line-height'],
    flex: ['flex-grow', 'flex-shrink', 'flex-basis'],
    border: SIDES.flatMap(s => ['width', 'style', 'color'].map(k => 'border-' + s + '-' + k))
  };
  for (const side of SIDES) SHORTHANDS['border-' + side] = ['width', 'style', 'color'].map(k => 'border-' + side + '-' + k);
  for (const kind of ['color', 'width', 'style']) SHORTHANDS['border-' + kind] = SIDES.map(s => 'border-' + s + '-' + kind);

  function idOf(node) {
    if (!ids.has(node)) {
      let id = node.nodeType === Node.ELEMENT_NODE ? node.getAttribute('data-gj-layer-id') : null;
      if (!id || allocatedIds.has(id)) {
        do { id = 'layer-' + (++sequence); } while (allocatedIds.has(id));
      }
      ids.set(node, id);
      allocatedIds.add(id);
      if (node.nodeType === Node.ELEMENT_NODE) node.setAttribute('data-gj-layer-id', id);
    }
    return ids.get(node);
  }
  function prepare(root = document.body) {
    if (!root) return;
    if (!OMIT.has(root.tagName)) idOf(root);
    for (const element of root.querySelectorAll('*')) if (!OMIT.has(element.tagName)) idOf(element);
  }
  function bounds(rect) {
    return Object.fromEntries(['x', 'y', 'width', 'height'].map(k => [k, Number(rect[k].toFixed(3))]));
  }
  function computed(style) {
    return Object.fromEntries(Array.from(style).filter(k => !k.startsWith('--')).map(k => [k, style.getPropertyValue(k)]));
  }
  function parentPosition(rect, parentRect) {
    if (!rect || !parentRect) return null;
    return { x: Number((rect.x - parentRect.x).toFixed(3)), y: Number((rect.y - parentRect.y).toFixed(3)) };
  }
  function layoutDeclaration(element, style, parentLayout, issues) {
    const declared = parse(element, 'data-gj-layout', issues);
    const sizing = {};
    for (const axis of ['width', 'height']) {
      const strategy = declared[axis];
      const valid = ['fixed', 'hug', 'fill'].includes(strategy);
      if (strategy !== undefined && !valid) {
        issues.push({ layerId: idOf(element), code: 'invalid-layout-sizing', axis, value: strategy });
      }
      sizing[axis] = { strategy: valid ? strategy : 'unspecified', min: style['min-' + axis], max: style['max-' + axis] };
    }
    const kind = ['flex', 'inline-flex'].includes(style.display) ? 'flex'
      : ['grid', 'inline-grid'].includes(style.display) ? 'grid' : 'other';
    const layout = {
      kind, display: style.display, writingMode: style.writingMode, textDirection: style.direction,
      direction: kind === 'flex' ? style.flexDirection : null,
      wrap: kind === 'flex' ? style.flexWrap : null,
      gap: { row: style.rowGap, column: style.columnGap },
      padding: { top: style.paddingTop, right: style.paddingRight, bottom: style.paddingBottom, left: style.paddingLeft },
      alignment: { justifyContent: style.justifyContent, alignItems: style.alignItems, alignContent: style.alignContent,
        justifyItems: style.justifyItems, alignSelf: style.alignSelf, justifySelf: style.justifySelf },
      sizing,
      position: style.position,
      scroll: { x: element.scrollLeft, y: element.scrollTop, viewportWidth: element.clientWidth, viewportHeight: element.clientHeight,
        contentWidth: element.scrollWidth, contentHeight: element.scrollHeight, overflowX: style.overflowX, overflowY: style.overflowY,
        clipPath: style.clipPath }
    };
    if (kind === 'grid') {
      layout.grid = { autoFlow: style.gridAutoFlow, columns: style.gridTemplateColumns, rows: style.gridTemplateRows };
    }
    if (parentLayout?.kind === 'flex') {
      layout.flexItem = { grow: style.flexGrow, shrink: style.flexShrink, basis: style.flexBasis, order: style.order };
    }
    return layout;
  }
  function parse(element, name, issues) {
    const raw = element.getAttribute(name);
    if (!raw) return {};
    try {
      const value = JSON.parse(raw);
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('需要 JSON 对象');
      return value;
    } catch (error) {
      issues.push({ layerId: idOf(element), code: 'invalid-annotation', attribute: name, message: error.message });
      return {};
    }
  }

  // 在原规则内写入自定义追踪属性，让浏览器处理优先级、!important、媒体查询和 cascade layer。
  function traceCascade(root, issues) {
    const records = [];
    const names = new Map();
    const undo = [];
    const visited = new Set();
    const suffix = Math.random().toString(36).slice(2);
    function traceName(property) {
      if (!names.has(property)) names.set(property, '--gj-layer-trace-' + suffix + '-' + names.size);
      return names.get(property);
    }
    function annotate(style, source) {
      // 含 var() 的 shorthand 在 CSSOM 中可能展开为空 longhand，先保留原 shorthand。
      const properties = [...Object.keys(SHORTHANDS).filter(p => style.getPropertyValue(p)), ...Array.from(style)];
      const declarations = properties.map(property => [property, style.getPropertyValue(property), style.getPropertyPriority(property)]);
      for (const [property, declaration, priority] of declarations) {
        if (!declaration || property.startsWith('--gj-layer-trace-')) continue;
        for (const target of SHORTHANDS[property] || [property]) {
          const name = traceName(target);
          const oldValue = style.getPropertyValue(name);
          const oldPriority = style.getPropertyPriority(name);
          const index = records.length;
          records.push({ ...source, property: target, authoredProperty: property, declaration });
          undo.push(() => oldValue ? style.setProperty(name, oldValue, oldPriority) : style.removeProperty(name));
          style.setProperty(name, String(index), priority);
        }
      }
    }
    function sheet(value) {
      if (!value || visited.has(value)) return;
      visited.add(value);
      try { rules(value.cssRules, value.href || 'inline-stylesheet'); }
      catch (error) { issues.push({ code: 'stylesheet-unreadable', source: value.href || 'inline-stylesheet', message: error.message }); }
    }
    function rules(list, href) {
      for (const rule of list) {
        if (rule.type === CSSRule.IMPORT_RULE) sheet(rule.styleSheet);
        else if (rule.type === CSSRule.STYLE_RULE) {
          annotate(rule.style, { selector: rule.selectorText, stylesheet: href });
          if (rule.cssRules) rules(rule.cssRules, href);
        } else if (rule.cssRules && rule.type !== CSSRule.KEYFRAMES_RULE) rules(rule.cssRules, href);
      }
    }
    try {
      for (const value of document.styleSheets) sheet(value);
      for (const value of document.adoptedStyleSheets || []) sheet(value);
      for (const element of [root, ...root.querySelectorAll('*')]) {
        if (!element.style?.length) continue;
        const original = element.getAttribute('style');
        undo.push(() => original === null ? element.removeAttribute('style') : element.setAttribute('style', original));
        annotate(element.style, { element });
      }
    } catch (error) {
      for (const restore of undo.reverse()) restore();
      throw error;
    }
    function selected(element, style, property, pseudo) {
      const name = names.get(property);
      if (!name) return null;
      const raw = style.getPropertyValue(name).trim();
      const record = /^\d+$/.test(raw) ? records[Number(raw)] : null;
      if (!record) return null;
      if (record.element) {
        if ((record.element !== element || pseudo) && !INHERITED.has(property) && !property.startsWith('--')) return null;
      } else if (!INHERITED.has(property) && !property.startsWith('--')) {
        const selector = record.selector;
        if (pseudo && !selector.includes(pseudo)) return null;
        try { if (!element.matches(selector.replace(/::(?:before|after)\b/g, ''))) return null; }
        catch (_) { return null; }
      }
      return record;
    }
    function tokens(element, style, record, pseudo, seen = new Set()) {
      const result = new Set();
      for (const match of record.declaration.matchAll(/var\(\s*(--[\w-]+)/g)) {
        const variable = match[1];
        if (seen.has(variable)) continue;
        const nextSeen = new Set(seen).add(variable);
        if (catalog.cssVariables[variable]) result.add(catalog.cssVariables[variable]);
        else {
          const source = selected(element, style, variable, pseudo);
          if (source) for (const token of tokens(element, style, source, pseudo, nextSeen)) result.add(token);
        }
      }
      return [...result];
    }
    function direct(element, style, record, pseudo, seen = new Set()) {
      const match = /^var\(\s*(--[\w-]+)\s*\)$/.exec(record.declaration.trim());
      if (!match || seen.has(match[1])) return false;
      if (catalog.cssVariables[match[1]]) return true;
      const next = selected(element, style, match[1], pseudo);
      return Boolean(next && direct(element, style, next, pseudo, new Set(seen).add(match[1])));
    }
    return { names, selected, tokens, direct, restore() { for (const restore of undo.reverse()) restore(); } };
  }

  function snapshot(options = {}) {
    const root = options.root || document.body;
    if (!root || root.ownerDocument !== document) throw new Error('导出根节点必须属于当前文档');
    const issues = [];
    const layers = [];
    const usedTokens = {};
    const usedComponents = {};
    const declaredIds = new Set();
    const cascade = traceCascade(root, issues);
    function keepToken(id) {
      const token = catalog.tokens[id];
      if (!token || usedTokens[id]) return token;
      usedTokens[id] = token;
      if (token.aliasOf) {
        for (const name of typeof token.aliasOf === 'string' ? [token.aliasOf] : Object.values(token.aliasOf)) {
          if (name) keepToken((id.startsWith('color:') ? 'color:' : 'dimension:') + name);
        }
      }
      return token;
    }
    function bindings(element, style, pseudo) {
      const result = {};
      for (const property of cascade.names.keys()) {
        if (property.startsWith('--')) continue;
        const source = cascade.selected(element, style, property, pseudo);
        if (!source) continue;
        const refs = cascade.tokens(element, style, source, pseudo);
        if (!refs.length) continue;
        refs.forEach(keepToken);
        result[property] = { status: 'css-source', tokens: refs, declaration: source.declaration,
          authoredProperty: source.authoredProperty, selector: source.selector || 'style attribute',
          bindingPolicy: refs.length === 1 && cascade.direct(element, style, source, pseudo) ? 'direct-token' : 'review-expression',
          computed: style.getPropertyValue(property) };
      }
      if (!pseudo) {
        for (const [property, id] of Object.entries(parse(element, 'data-gj-bindings', issues))) {
          const token = typeof id === 'string' && keepToken(id);
          if (!token) {
            issues.push({ layerId: idOf(element), code: 'unknown-token', property, token: id });
            continue;
          }
          const expected = { textStyle: 'typography', effectStyle: 'effect', paintStyle: 'gradient', gridStyle: 'grid' }[property];
          if (!expected && !Array.from(style).includes(property)) {
            issues.push({ layerId: idOf(element), code: 'unknown-binding-property', property, token: id });
            continue;
          }
          if (expected && token.kind !== expected) {
            issues.push({ layerId: idOf(element), code: 'token-kind-mismatch', property, token: id });
            continue;
          }
          const fields = STYLE_FIELDS[property] || [property];
          const actualSources = Object.fromEntries(fields.filter(k => result[k]).map(k => [k, result[k]]));
          const conflict = Object.values(actualSources).some(source => source.tokens.some(ref => catalog.tokens[ref]?.kind === token.kind && ref !== id));
          if (conflict) issues.push({ layerId: idOf(element), code: 'declared-binding-source-mismatch', property, token: id });
          result[property] = { status: 'declared', tokens: [id], actualSources,
            bindingPolicy: 'review-declaration',
            computed: Object.fromEntries(fields.map(k => [k, style.getPropertyValue(k)])) };
        }
      }
      if (element.getAnimations?.().length) {
        for (const value of Object.values(result)) {
          value.activeAnimation = true;
          value.bindingPolicy = 'review-animation';
        }
      }
      return result;
    }
    const mappedIconOwners = new Map();
    function component(element, composition) {
      const owner = element.getAttribute('data-gj-component');
      const key = element.getAttribute('data-gj-component-key');
      const attributes = () => Object.fromEntries(Array.from(element.attributes)
        .filter(a => a.name.startsWith('data-') || a.name.startsWith('aria-')).map(a => [a.name, a.value]));
      if (!key) {
        const rootClass = Array.from(element.classList).find(name => catalog.componentRoots[name]);
        const automatic = owner ? declaredMapping(element, owner, issues) : automaticMapping(element) || projectedMapping(element);
        if (automatic) {
          const { definition, properties, icons = [], content, composition, presentation, declared } = automatic;
          const instanceSwaps = [];
          const iconBindings = [];
          for (const slot of icons) {
            if (!slot.element && !slot.required) continue;
            const ref = slot.element && iconReference(slot.element);
            const source = ref?.figma || null;
            const layerId = slot.element ? idOf(slot.element) : null;
            const defaultBinding = slot.fixed ? definition.fixedIconBindings.find(binding => binding.layer === slot.fixed)
              : definition.defaultInstanceSwaps.find(binding => binding.property === slot.property);
            const inherits = source && defaultBinding?.libraryComponent?.componentKey === source.componentKey;
            const invalidSlot = slot.validateProperty && (!defaultBinding ||
              icons.filter(icon => icon.property === slot.property).length > 1);
            const bindingPolicy = invalidSlot ? 'review' : inherits ? 'inherit-parent'
              : (slot.fixed || !source?.componentKey) ? 'review' : 'explicit-swap';
            if (layerId) mappedIconOwners.set(layerId, { owner: idOf(element), bindingPolicy });
            if (bindingPolicy === 'review') {
              issues.push({ layerId: idOf(element), code: invalidSlot ? 'component-icon-slot-unverified'
                : slot.fixed ? 'component-fixed-icon-mismatch' : 'component-icon-swap-unresolved',
                property: slot.property, expected: slot.fixed, actual: ref?.name });
            }
            const record = { property: slot.property, layer: slot.fixed, layerId, source, bindingPolicy,
              boundComponent: inherits ? defaultBinding.boundComponent : undefined };
            iconBindings.push(record);
            if (slot.property) instanceSwaps.push(record);
          }
          usedComponents[definition.key] = [definition];
          return { ...definition, properties: { ...definition.properties, ...properties },
            attributes: attributes(), content, composition, presentation, instanceSwaps, iconBindings,
            mappingSource: declared ? definition.source : 'references/components/' + definition.component + '/mapping.json', status: 'registered' };
        }
        if (owner) return { component: owner, key: null, attributes: attributes(), status: 'unresolved' };
        if (element.hasAttribute('data-gj-chart')) {
          issues.push({ layerId: idOf(element), code: 'chart-variant-unmatched', chart: element.dataset.gjChart });
        }
        if (composition) return null;
        if (rootClass || element.matches('.gj-m-metric-tile, .gj-m-tabs[data-kind="secondary"] > [role="tab"]')) {
          issues.push({ layerId: idOf(element), code: 'component-unannotated',
            component: catalog.componentRoots[rootClass] || (element.matches('.gj-m-metric-tile') ? 'metric' : 'tabs') });
        }
        return null;
      }
      const definitions = catalog.components[key] || [];
      const matches = definitions.filter(r => !owner || r.component === owner);
      const properties = parse(element, 'data-gj-props', issues);
      if (!key || !matches.length) {
        issues.push({ layerId: idOf(element), code: 'component-key-unresolved', component: owner, key });
        return { component: owner, key: key || null, properties, attributes: attributes(), status: 'unresolved' };
      }
      const definition = matches[0];
      usedComponents[key] = matches;
      if (definition.kind === 'componentSet') issues.push({ layerId: idOf(element), code: 'variant-key-required', key });
      const variant = definition.properties || {};
      for (const [name, value] of Object.entries(variant)) {
        if (properties[name] !== undefined && properties[name] !== value) {
          issues.push({ layerId: idOf(element), code: 'variant-property-mismatch', key, property: name, expected: value, actual: properties[name] });
        }
      }
      return { ...definition, properties: { ...variant, ...properties }, attributes: attributes(), status: definition.kind === 'componentSet' ? 'set-only' : 'registered' };
    }
    function visit(element, parent, hiddenParent) {
      if (OMIT.has(element.tagName)) return;
      const style = getComputedStyle(element);
      const hidden = hiddenParent || style.display === 'none' || style.visibility === 'hidden' || element.hidden;
      if (hidden && options.includeHidden === false) return;
      const id = idOf(element);
      const declaredId = element.getAttribute('data-gj-layer');
      if (declaredId) {
        if (declaredIds.has(declaredId)) issues.push({ layerId: id, code: 'duplicate-layer-name', name: declaredId });
        declaredIds.add(declaredId);
      }
      const attributes = Object.fromEntries(Array.from(element.attributes).filter(a => a.name !== 'style' && !a.name.startsWith('on')).map(a => [a.name, a.value]));
      if (element instanceof HTMLInputElement && element.type === 'password') delete attributes.value;
      const hasBox = element.getClientRects().length > 0;
      const rect = element.getBoundingClientRect();
      const composition = compositionChildren(element);
      const row = { id, parentId: parent?.id ?? null, type: 'element', tag: element.tagName.toLowerCase(), name: declaredId || element.id || null,
        attributes, rect: bounds(rect), hidden: Boolean(hidden),
        parentPosition: parentPosition(hasBox ? rect : null, parent?.rect),
        layout: layoutDeclaration(element, style, parent?.layout, issues),
        computedStyle: computed(style), bindings: bindings(element, style), component: component(element, composition) };
      if (!row.component && composition) row.composition = composition;
      row.styleReferences = Array.from(element.classList).filter(name => catalog.styles[name]).map(name => {
        const token = keepToken(catalog.styles[name]);
        const properties = token.styleProperties || [];
        return { className: name, token: token.id, figma: token.figma,
          overriddenProperties: properties.filter(p => !row.bindings[p]?.tokens.includes(token.id)) };
      });
      if (element.matches('input,textarea,select')) {
        row.control = { value: element.type === 'password' || element.type === 'file' ? null : element.value,
          checked: element.checked, disabled: element.disabled, readOnly: element.readOnly, selectedIndex: element.selectedIndex };
      }
      const icon = iconReference(element);
      if (icon) {
        const owner = element.closest('[data-gj-component-key]');
        const mappedOwner = mappedIconOwners.get(id);
        row.icon = { ...icon, ownerLayerId: mappedOwner?.owner || (owner ? idOf(owner) : null),
          bindingPolicy: mappedOwner?.bindingPolicy || (owner ? 'inherit-parent-unless-explicit-swap' : 'standalone-source') };
        if (!icon.figma) issues.push({ layerId: id, code: 'icon-key-unresolved', icon: icon.name });
      }
      if (element.shadowRoot) issues.push({ layerId: id, code: 'shadow-root-not-exported' });
      if (element.tagName === 'CANVAS') issues.push({ layerId: id, code: 'canvas-internal-layers-unavailable' });
      if (element.tagName === 'IFRAME') issues.push({ layerId: id, code: 'iframe-export-separately', src: element.getAttribute('src') });
      layers.push(row);
      for (const pseudo of ['::before', '::after']) {
        const ps = getComputedStyle(element, pseudo);
        if (ps.content === 'none' || ps.content === 'normal' || ps.display === 'none') continue;
        layers.push({ id: id + pseudo, parentId: id, type: 'pseudo', pseudo, content: ps.content,
          computedStyle: computed(ps), bindings: bindings(element, ps, pseudo), rect: null });
      }
      for (const child of element.childNodes) {
        if (child.nodeType === Node.ELEMENT_NODE) visit(child, { id, rect: hasBox ? rect : null, layout: row.layout }, hidden);
        else if (child.nodeType === Node.TEXT_NODE && child.textContent.trim()) {
          const range = document.createRange();
          range.selectNodeContents(child);
          const rects = Array.from(range.getClientRects());
          layers.push({ id: idOf(child), parentId: id, type: 'text', text: child.textContent,
            rects: rects.map(bounds), parentPositions: rects.map(fragment => parentPosition(fragment, hasBox ? rect : null)),
            styleOwnerId: id, hidden: Boolean(hidden) });
        }
      }
    }
    try { visit(root, null, false); }
    finally { cascade.restore(); }
    return { $schema: 'gj-design-skill/layer-export/v1', source: { url: location.href, title: document.title, skillVersion: catalog.skillVersion,
      catalogFingerprint: catalog.fingerprint, sourceHashes: catalog.sources }, state: options.state || 'current',
      viewport: { width: innerWidth, height: innerHeight, devicePixelRatio, rootFontSize: getComputedStyle(document.documentElement).fontSize,
        scrollX, scrollY }, layers, tokens: usedTokens, components: usedComponents, issues,
      limitations: ['伪元素没有独立 DOM 边界矩形', '事件监听函数及运行协议需由原项目保留', '闭合 Shadow DOM、iframe 内容和 canvas 内部需另行导出',
        'CSS 来源记录与显式声明都需要回写器核对实际值、组件归属及授权后执行绑定'] };
  }
  function download(options) {
    const data = snapshot(options);
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'page.layers.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return data;
  }
  function start() {
    prepare();
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) prepare(node);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
  window.GJLayerExport = { prepare, snapshot, download, catalogFingerprint: catalog.fingerprint };
})();
