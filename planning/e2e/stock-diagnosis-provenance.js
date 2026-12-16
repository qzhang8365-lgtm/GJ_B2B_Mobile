/* 个股诊断页的 Figma 来源补录，Key 取组件 schema；2026-11-11。 */
(function () {
  const sources = {
  "navbar": {
    "component": "navbar",
    "key": "e39baa97ee87d3e6014e778922d6815962c46073",
    "props": {
      "NavBackIcon#111:0": "21:23",
      "NavMoreIcon#111:34": "1595:6939",
      "Back": "false",
      "BackArrow": "true",
      "Children": "false",
      "Right": "false"
    }
  },
  "metric-Default": {
    "component": "metric",
    "key": "23673626ed07e024974b4a3c21effbc97c61c2de",
    "props": {
      "infoicon#214:0": false,
      "unit#1871:20": false,
      "color": "Default",
      "align": "left",
      "label": "top"
    }
  },
  "metric-red": {
    "component": "metric",
    "key": "1ac96ff7b53007bea70424b5ac60a489e4ade1f1",
    "props": {
      "infoicon#214:0": false,
      "unit#1871:20": false,
      "color": "red",
      "align": "left",
      "label": "top"
    }
  },
  "metric-green": {
    "component": "metric",
    "key": "b58a08c30015154ddb5bfcf99da93c203171bf81",
    "props": {
      "infoicon#214:0": false,
      "unit#1871:20": false,
      "color": "green",
      "align": "left",
      "label": "top"
    }
  },
  "metric-tile": {
    "component": "metric",
    "key": "dd254e8bed3a90d095479fc88449a1fd2a10fe49",
    "props": {
      "Background": "gray"
    }
  },
  "tag-small-grey": {
    "component": "tag",
    "key": "8a3727cd482d69dddd3b49ef0d6c27a1652afa48",
    "props": {
      "tag#899:0": "基础标签",
      "Size": "small",
      "Color": "grey",
      "Style": "Default",
      "shape": "rectangle"
    }
  },
  "tag-medium-grey": {
    "component": "tag",
    "key": "4c9dc9f119e5b6e584401c63aa9598c001ab58f9",
    "props": {
      "tag#899:67": "基础标签",
      "Instance#1595:5": "1592:11424",
      "icon": "false",
      "color": "grey",
      "style": "Default",
      "shape": "rectangle"
    }
  },
  "tag-small-red": {
    "component": "tag",
    "key": "3489886abd38de897672c8280d03a0d95ddd1bba",
    "props": {
      "tag#899:0": "基础标签",
      "Size": "small",
      "Color": "red",
      "Style": "Default",
      "shape": "rectangle"
    }
  },
  "tag-medium-red": {
    "component": "tag",
    "key": "ea256e4457bf0130429a3ee05db29b4bc2b3f443",
    "props": {
      "tag#899:67": "基础标签",
      "Instance#1595:5": "1592:11424",
      "icon": "false",
      "color": "red",
      "style": "Default",
      "shape": "rectangle"
    }
  },
  "tag-small-blue": {
    "component": "tag",
    "key": "c32fab88375e33e56e9c0c2fd2b1178d8a69e12b",
    "props": {
      "tag#899:0": "基础标签",
      "Size": "small",
      "Color": "blue",
      "Style": "Default",
      "shape": "rectangle"
    }
  },
  "tag-medium-blue": {
    "component": "tag",
    "key": "1144fa4b9851184f0d46683048fdff60c2db0e4d",
    "props": {
      "tag#899:67": "基础标签",
      "Instance#1595:5": "1592:11424",
      "icon": "false",
      "color": "blue",
      "style": "Default",
      "shape": "rectangle"
    }
  },
  "tabs-secondary": {
    "component": "tabs",
    "key": "71d83fa80a836cea1edcbcca834781cbc0ca4511",
    "props": {
      "count": "3"
    }
  },
  "tabs-round": {
    "component": "tabs",
    "key": "3ad301ff41809af312f40c064e228e553cce3397",
    "props": {
      "count": "3",
      "Size": "Medium"
    }
  },
  "tabs-segment-first": {
    "component": "tabs",
    "key": "eb84e4eb6ea6d5254ccf7a0ad191b1de035a8857",
    "props": {
      "Tab1#911:298": "Tab1",
      "Tab2#911:305": "Tab2",
      "Tab3#911:312": "Tab3",
      "Size": "small",
      "count": "3",
      "Selected": "first",
      "style": "card"
    }
  },
  "tabs-segment-second": {
    "component": "tabs",
    "key": "95a13d2d521bb6ff2fc28c1d44279701f410f6b8",
    "props": {
      "Tab1#911:298": "Tab1",
      "Tab2#911:305": "Tab2",
      "Tab3#911:312": "Tab3",
      "Size": "small",
      "count": "3",
      "Selected": "second",
      "style": "card"
    }
  },
  "tabs-segment-third": {
    "component": "tabs",
    "key": "272dd9c5a38879973275894200a72c3729705e26",
    "props": {
      "Tab1#911:298": "Tab1",
      "Tab2#911:305": "Tab2",
      "Tab3#911:312": "Tab3",
      "Size": "small",
      "count": "3",
      "Selected": "third",
      "style": "card"
    }
  },
  "tab-secondary-selected": {
    "component": "tabs",
    "key": "a383ecf83b70de55e1b9df8285c0233779c5f533",
    "props": {
      "state": "selected"
    }
  },
  "tab-secondary-default": {
    "component": "tabs",
    "key": "3985f38efe47ce0cb7da7fcf88a442fe2d8754bf",
    "props": {
      "state": "default"
    }
  },
  "card": {
    "component": "card",
    "key": "b5b0b75f0717a79f3c547f326ba7258c0cd40f2e",
    "props": {
      "Subtitle#1892:41": false,
      "Subtitletext#1892:42": ""
    }
  },
  "card-header": {
    "component": "card",
    "key": "8c3c5e8eccfb5fd9df94808a3768c1cd72953c11",
    "props": {
      "Icon": "false",
      "Action": "none"
    }
  },
  "table": {
    "component": "table",
    "key": "0bad462b6f0d5cb7b594222fbe83ca2340388126",
    "props": {}
  },
  "table-header": {
    "component": "table",
    "key": "dbfcc967bcc632da0efc49ef8de52b1ed5c476fd",
    "props": {
      "Select": "false",
      "Sort": "false",
      "Icon": "false"
    }
  },
  "table-cell": {
    "component": "table",
    "key": "55151af7935ec8a664b406ec23d399ca0322d3b4",
    "props": {
      "Type": "single"
    }
  },
  "button-Secondary-Small-default": {
    "component": "button",
    "key": "8c95eb15940ab63972fc1961074110d1c0533bfa",
    "props": {
      "Level": "Secondary",
      "Size": "Small",
      "State": "default",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Secondary-Small-pressed": {
    "component": "button",
    "key": "e4b0276cb427d48f810ffd21e0e0fdb7d11c5af1",
    "props": {
      "Level": "Secondary",
      "Size": "Small",
      "State": "pressed",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Secondary-Small-disabled": {
    "component": "button",
    "key": "eaeb941faf91af2f00e8a874f03992c9317953db",
    "props": {
      "Level": "Secondary",
      "Size": "Small",
      "State": "disabled",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Secondary-Medium-default": {
    "component": "button",
    "key": "fdfb866d0ce0886ce261826f925fe7085a98bc7d",
    "props": {
      "Level": "Secondary",
      "Size": "Medium",
      "State": "default",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Secondary-Medium-pressed": {
    "component": "button",
    "key": "bf1f84a5fca003cf3c8bed9540eb3be95923892e",
    "props": {
      "Level": "Secondary",
      "Size": "Medium",
      "State": "pressed",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Secondary-Medium-disabled": {
    "component": "button",
    "key": "27b5eb8b3639d00b5c933dcfec2088cfb800617e",
    "props": {
      "Level": "Secondary",
      "Size": "Medium",
      "State": "disabled",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Tertiary-Small-default": {
    "component": "button",
    "key": "cb9225b08d3892746ae866d2c6bae051d2eac845",
    "props": {
      "Level": "Tertiary",
      "Size": "Small",
      "State": "default",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Tertiary-Small-pressed": {
    "component": "button",
    "key": "a3552c9470d02f93b3b1d88ebc1779a1dd8dd11f",
    "props": {
      "Level": "Tertiary",
      "Size": "Small",
      "State": "pressed",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Tertiary-Small-disabled": {
    "component": "button",
    "key": "0251c8b57afe2067e52cab9db24c9b3a499d0027",
    "props": {
      "Level": "Tertiary",
      "Size": "Small",
      "State": "disabled",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Tertiary-Medium-default": {
    "component": "button",
    "key": "e358f163cf5d3310ad0629cbc9991702c8fa8da2",
    "props": {
      "Level": "Tertiary",
      "Size": "Medium",
      "State": "default",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Tertiary-Medium-pressed": {
    "component": "button",
    "key": "9c57a32b47f79f251efc5adf71cc2cab6f3fd3fb",
    "props": {
      "Level": "Tertiary",
      "Size": "Medium",
      "State": "pressed",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "button-Tertiary-Medium-disabled": {
    "component": "button",
    "key": "af63d7f26f11a2bad272a2d69e30956579f82e5d",
    "props": {
      "Level": "Tertiary",
      "Size": "Medium",
      "State": "disabled",
      "Icon": "None",
      "Shape": "regular"
    }
  },
  "text-Small-default": {
    "component": "text-button",
    "key": "77808ed5349baef862a270151e715bb83faa0596",
    "props": {
      "size": "Small",
      "state": "default",
      "icon": "None",
      "Style": "blue"
    }
  },
  "text-Small-pressed": {
    "component": "text-button",
    "key": "5c45cae579093db537f145fab7c1087ad603e2a9",
    "props": {
      "size": "Small",
      "state": "pressed",
      "icon": "None",
      "Style": "blue"
    }
  },
  "text-Small-disabled": {
    "component": "text-button",
    "key": "c71e9d69083b64a93bf1e78977978d9c02b65caa",
    "props": {
      "size": "Small",
      "state": "disabled",
      "icon": "None",
      "Style": "blue"
    }
  },
  "text-Medium-default": {
    "component": "text-button",
    "key": "a2bd215eff2fedba7dcb39dc3f94ff9f824d894d",
    "props": {
      "size": "Medium",
      "state": "default",
      "icon": "None",
      "Style": "blue"
    }
  },
  "text-Medium-pressed": {
    "component": "text-button",
    "key": "596d9e71be4f9a0fe230a2492b2fbc7456984b44",
    "props": {
      "size": "Medium",
      "state": "pressed",
      "icon": "None",
      "Style": "blue"
    }
  },
  "text-Medium-disabled": {
    "component": "text-button",
    "key": "a9a550ca6b5d17441fbb885143fa6f12c666b0ec",
    "props": {
      "size": "Medium",
      "state": "disabled",
      "icon": "None",
      "Style": "blue"
    }
  },
  "ai-bubble": {
    "component": "ai-chat",
    "key": "1936ee89a8d24b424ca3cbec3ec30446dd1aa29f",
    "props": {
      "Avatar": "false",
      "Time": "false"
    }
  },
  "ai-status": {
    "component": "ai-chat",
    "key": "1b0b4ffbf2716b30c96480c74d34d6f60e8539cc",
    "props": {
      "Property 1": "finished"
    }
  },
  "skeleton": {
    "component": "skeleton",
    "key": "c1ea37262e468493af5141ca5809f81dd979f337",
    "props": {
      "Property 1": "Text"
    }
  },
  "k-chart": {
    "component": "chart",
    "key": "fa3e8cd181dd55391ed3a8f1b1236ec9855ab2a0",
    "props": {}
  },
  "fund-chart": {
    "component": "chart",
    "key": "359a30207c0a3ae411435f9ad196c208380a4427",
    "props": {}
  },
  "legend-line": {
    "component": "chart",
    "key": "4b706ca912daa9bf30770a31710774c153ec9a8b",
    "props": {
      "Style": "line"
    }
  },
  "legend-dot": {
    "component": "chart",
    "key": "102906afa39e6cc7987f31754056f0a0bb5db4c9",
    "props": {
      "Style": "dot"
    }
  }
};
  function set(element, attribute, value) {
    if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
  }
  function annotate(element, source, extra = {}, note = '') {
    const ref = sources[source];
    if (!ref) throw new Error('未登记页面来源：' + source);
    set(element, 'data-gj-component', ref.component);
    set(element, 'data-gj-component-key', ref.key);
    set(element, 'data-gj-props', JSON.stringify({ ...ref.props, ...extra }));
    if (note) set(element, 'data-gj-source-note', note);
  }
  function name(element, value) {
    if (!element.hasAttribute('data-gj-layer')) set(element, 'data-gj-layer', value);
  }
  function markContent(element, value) {
    set(element, 'data-gj-content', JSON.stringify(value));
  }
  function buttonState(element) {
    return element.disabled || element.classList.contains('is-disabled') ? 'disabled'
      : element.classList.contains('is-pressed') || element.matches(':active') ? 'pressed' : 'default';
  }
  function refresh() {
    const navbar = document.querySelector('.gj-m-navbar');
    if (navbar) {
      name(navbar, 'diagnosis-navbar');
      annotate(navbar, 'navbar');
      markContent(navbar, { title: navbar.querySelector('.gj-m-navbar-title').textContent });
    }
    document.querySelectorAll('.gj-m-card').forEach((element, index) => {
      name(element, element.id || 'diagnosis-card-' + index);
      const subtitle = element.querySelector(':scope > .gj-m-card-head .gj-m-card-subtitle');
      annotate(element, 'card', { 'Subtitle#1892:41': Boolean(subtitle), 'Subtitletext#1892:42': subtitle?.textContent || '' },
        element.classList.contains('sticky-tabs') ? 'Card 基座作为吸顶导航承载，主体内容为页签组合'
          : '按 Card mapping 的 level0 通栏变体实现，源母版为 Card；画幅和圆角由已确认的网页组合规则决定');
    });
    document.querySelectorAll('.gj-m-card-header').forEach((element, index) => {
      name(element, 'diagnosis-card-header-' + index);
      annotate(element, 'card-header');
      markContent(element, { title: element.textContent.trim() });
    });
    document.querySelectorAll('.gj-m-metric').forEach((element, index) => {
      name(element, 'diagnosis-metric-' + index);
      const color = element.classList.contains('is-rise') ? 'red' : element.classList.contains('is-decline') ? 'green' : 'Default';
      annotate(element, 'metric-' + color, {}, 'Metric_Stat 的 label=top、align=left；数字字号按正式网页 n6 变体，采用 schema / mapping 规定的 16px');
      const label = element.querySelector('.gj-m-metric-label');
      const value = element.querySelector('.gj-m-metric-num');
      markContent(element, { label: label.textContent, value: value.textContent });
      name(label, element.dataset.gjLayer + '-label');
      name(value, element.dataset.gjLayer + '-value');
    });
    document.querySelectorAll('.gj-m-metric-tile').forEach((element, index) => {
      name(element, 'diagnosis-valuation-tile-' + index);
      annotate(element, 'metric-tile', {}, '正式网页灰色指标组合，内部复用 Metric_Stat；保留原页的标签在上与数字 n6');
    });
    document.querySelectorAll('.gj-m-tag').forEach((element, index) => {
      const small = element.classList.contains('gj-m-tag-small');
      const color = element.classList.contains('gj-m-tag-red') ? 'red' : element.classList.contains('gj-m-tag-grey') ? 'grey' : 'blue';
      name(element, 'diagnosis-tag-' + index);
      annotate(element, 'tag-' + (small ? 'small-' : 'medium-') + color,
        { [small ? 'tag#899:0' : 'tag#899:67']: element.textContent.trim() });
    });
    document.querySelectorAll('.gj-m-tabs').forEach(element => {
      const items = [...element.querySelectorAll('[role="tab"]')];
      const texts = items.map(item => item.textContent.trim());
      const selected = items.findIndex(item => item.getAttribute('aria-selected') === 'true');
      name(element, element.id || element.closest('[id]')?.id + '-tablist');
      if (element.dataset.kind === 'segment') {
        annotate(element, 'tabs-segment-' + ['first', 'second', 'third'][selected], {
          'Tab1#911:298': texts[0], 'Tab2#911:305': texts[1], 'Tab3#911:312': texts[2]
        });
      } else {
        annotate(element, element.dataset.kind === 'round' ? 'tabs-round' : 'tabs-secondary');
        if (element.dataset.kind === 'secondary') items.forEach((item, index) => {
          name(item, 'diagnosis-main-tab-' + index);
          annotate(item, 'tab-secondary-' + (index === selected ? 'selected' : 'default'), { 'Tab#911:282': texts[index] });
        });
      }
      markContent(element, { labels: texts, selectedIndex: selected });
    });
    document.querySelectorAll('.gj-m-button').forEach((element, index) => {
      const level = element.classList.contains('gj-m-button-secondary') ? 'Secondary' : 'Tertiary';
      const size = element.classList.contains('gj-m-button-small') ? 'Small' : 'Medium';
      name(element, element.dataset.signal !== undefined ? 'diagnosis-signal-' + element.dataset.signal
        : 'diagnosis-generate-' + (element.dataset.generate || index));
      annotate(element, 'button-' + level + '-' + size + '-' + buttonState(element),
        { 'Label#2410:0': element.textContent.trim() });
    });
    document.querySelectorAll('.gj-m-text-button').forEach((element, index) => {
      const size = element.classList.contains('gj-m-text-button-small') ? 'Small' : 'Medium';
      name(element, element.id || 'diagnosis-regenerate-' + (element.dataset.generate || index));
      annotate(element, 'text-' + size + '-' + buttonState(element), { 'Label#1158:1': element.textContent.trim() });
    });
    document.querySelectorAll('.gj-m-table').forEach((element, index) => {
      name(element, 'diagnosis-table-' + index);
      annotate(element, 'table', {}, 'Table_Regular 的动态数据实例，表头和单元格沿用正式网页 46px 行高');
      element.querySelectorAll('th,td').forEach((cell, cellIndex) => {
        name(cell, element.dataset.gjLayer + '-cell-' + cellIndex);
        annotate(cell, cell.tagName === 'TH' ? 'table-header' : 'table-cell');
        markContent(cell, { text: cell.textContent });
      });
    });
    document.querySelectorAll('.gj-m-legend').forEach((element, index) => {
      name(element, 'diagnosis-chart-legend-' + index);
      annotate(element, element.querySelector('.is-line') ? 'legend-line' : 'legend-dot');
      markContent(element, { label: element.textContent.trim() });
    });
    const kChart = document.getElementById('kChart');
    if (kChart) {
      name(kChart, 'diagnosis-k-chart');
      annotate(kChart, 'k-chart', {}, '图表 mapping 的 plotViewport 承载业务日K；数据、MA5、历史信号及高度按本页脚本与已确认规则生成');
    }
    const fundChart = document.getElementById('fundChart');
    if (fundChart) {
      name(fundChart, 'diagnosis-fund-chart');
      annotate(fundChart, 'fund-chart', {}, '图表 mapping 的坐标轴与业务柱图组合，五日主力资金使用涨跌语义色；源母版仅作为图表类型来源');
    }
    document.querySelectorAll('.gj-m-skeleton').forEach((element, index) => {
      name(element, 'diagnosis-loading-' + (element.closest('.generated')?.id || index));
      annotate(element, 'skeleton', {}, 'Text 骨架的三行业务组合，宽度80/100/65%，动画使用正式基座；与母版默认四行分别记录');
    });
    document.querySelectorAll('.gj-m-ai-bubble').forEach((element, index) => {
      name(element, 'diagnosis-ai-result-' + (element.closest('.generated')?.id || index));
      annotate(element, 'ai-bubble');
    });
    document.querySelectorAll('.gj-m-ai-status').forEach((element, index) => {
      name(element, 'diagnosis-ai-status-' + (element.closest('.generated')?.id || index));
      annotate(element, 'ai-status');
      markContent(element, { text: element.textContent.trim() });
    });
  }
  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    queueMicrotask(() => { queued = false; refresh(); });
  }
  refresh();
  new MutationObserver(schedule).observe(document.body, { subtree: true, childList: true,
    attributes: true, attributeFilter: ['class', 'aria-selected', 'aria-pressed', 'disabled', 'hidden'] });
  for (const event of ['pointerdown', 'pointerup', 'pointercancel', 'keydown', 'keyup', 'click', 'change', 'input']) {
    document.addEventListener(event, schedule, true);
  }
  window.StockDiagnosisLayers = { refresh };
})();
