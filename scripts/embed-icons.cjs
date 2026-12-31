#!/usr/bin/env node
/*
 * 图标内嵌：把页面用到的图标 SVG 和转换脚本（assets/scripts/gj-m-inline-icons.js 的内容）写进页面本身，
 * 页面打开后图标由 CSS 遮罩改为真正的 SVG（Figma「网页导入」等工具才能识别为矢量图层；双击打开也可用）。
 *
 * 设计画幅：可选 --design-width=宽度，--check 同时校验根标签的平台与设计宽度。
 * 用法：node scripts/embed-icons.cjs <页面.html> [更多页面...]        直接改写页面（同一份文件，不另存）
 *       node scripts/embed-icons.cjs <页面.html> --check              只检查：画幅缺失、未内嵌或图标数据过期时退出码 1
 *       node scripts/embed-icons.cjs <页面.html> --no-statusbar       不加手机状态栏（交付真实 H5 代码时；验证页、原型默认加）
 * 收集范围：页面与它引用的本地脚本中出现的图标名（icf_*，以及 business/<目录>/<名称> 业务图标），加上基座 CSS 与组件模板里用到的全部图标。
 * 可重复运行：页面里 <!-- gj-m-icons:start --> … <!-- gj-m-icons:end --> 之间的内容整体替换。
 */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const { embed: embedLayers } = require('./lib/layer-catalog.cjs');
const general = require('./lib/general-icons.cjs');
const { normalizeHTML } = require('./lib/color-source.cjs');
const { readStyles, markTextStyles } = require('./lib/text-style-key.cjs');
const {markEntries,markProgress,markTimeline,markControls} = require('./lib/entry-handoff.cjs');
const manifest = JSON.parse(require('./lib/references.cjs').readFileSync(path.join(ROOT,'references/icons/manifest.json'),'utf8'));
const fontRoot = path.join(ROOT, 'assets/icons/iconfont/font');
const fontMap = fs.readFileSync(path.join(fontRoot,'iconfont-map.js'),'utf8');
const lineGlyphs = Object.fromEntries([
  'icf_Arrow_transfer3','icf_Arrow_left','icf_Arrow_tarrows-left-regular','icf_Arrow_arrows-right-regular',
  'icf_Arrow_up','icf_Arrow_down','icf_Arrow_right'].map(name=>{
  const key=manifest.icons.find(i=>i.name===name && i.style==='line')?.figma?.componentKey;
  const glyph=[...fontMap.matchAll(/"(icf_[\w.-]+)"\s*:\s*\{\s*"codepoint"\s*:\s*"([EF][0-9A-F]{3})"\s*,\s*"cssClass"\s*:\s*"gj-line-/g)].find(m=>m[1]===name);
  if (!/^[a-f0-9]{40}$/.test(key) || !glyph) throw Error('缺少已登记的线性图标：'+name);
  return [name,{key,code:glyph[2]}];
}));
function lineFont() {
  const tokens=JSON.parse(require('./lib/references.cjs').readFileSync(path.join(ROOT,'references/tokens/gj-b2b-mobile.tokens.json'),'utf8'));
  const ink=Object.values(tokens.color.semantic).find(t=>t.cssVariable==='--ds-text-tiatery').value;
  const font=fs.readFileSync(path.join(fontRoot,'line/GJB2B_general_line.woff2')).toString('base64');
  return '@font-face{font-family:GJProgressIcons;src:url(data:font/woff2;base64,'+font+') format("woff2")}'+
    '@font-palette-values --gj-progress{font-family:GJProgressIcons;override-colors:0 '+ink+',1 '+ink+'}'+
    'span[data-gj-line-icon]{display:block;font:normal 400 var(--gj-m-tbtn-icon,.24rem)/1 GJProgressIcons;font-palette:--gj-progress;text-align:center;letter-spacing:0;color:var(--ds-text-tiatery);background:none!important;mask:none!important;-webkit-mask:none!important}'+
    '.bt-sort>span[data-gj-line-icon="icf_Arrow_transfer3"]{transform:none}'+
    'span[data-gj-progress-icon]{display:block;font:normal 400 .16rem/1 GJProgressIcons;font-palette:--gj-progress;letter-spacing:0;text-align:center;width:.16rem;height:.16rem;color:var(--ds-text-tiatery);background:none!important;mask:none!important;-webkit-mask:none!important}';
}
const textStyles = readStyles();
const {readRegistry, markVariableKeys} = require('./lib/variable-key.cjs');
const variableRegistry = readRegistry();
const ICON_DIR = path.join(ROOT, 'assets/icons/iconfont');
/* 图标名：图标库 icf_*；或图标库没有、取自 Figma 的业务图标 business/<目录>/<名称>（assets/icons/business/ 下，如 AI 输入框发送 icon_send） */
const NAME = /(?:icf_[A-Za-z0-9_.-]+?|business\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+?)(?=\.svg|['"`\s),;}\]])/g;
const fileOf = n => n.startsWith('business/') ? path.join(ROOT, 'assets/icons', n + '.svg') : path.join(ICON_DIR, n + '.svg');
const START = '<!-- gj-m-icons:start -->', END = '<!-- gj-m-icons:end -->';
const check = process.argv.includes('--check');
const noBar = process.argv.includes('--no-statusbar');
/* 手机状态栏示意（9:41、信号、电池，透明底；背景由页面顶部导航决定） */
const STATUSBAR = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(ROOT, 'assets/images/status-bar-transparent.svg')).toString('base64');
/* 运行脚本一起写进页面：页面移动到别处或单独发送也能用 */
const RUNTIME = fs.readFileSync(path.join(ROOT, 'assets/scripts/gj-m-inline-icons.js'), 'utf8').replace(/<\/script/gi, '<\\/script').trim();
const pages = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (!pages.length) { console.error('用法：node scripts/embed-icons.cjs <页面.html> [--check]'); process.exit(2); }

const exists = n => general.exists(fileOf(n));
const namesIn = text => (text.match(NAME) || []).map(n => n.replace(/\.$/, '')).filter(exists);
/* 基座与模板里的图标：任何页面都可能通过组件用到 */
const common = new Set([
  ...namesIn(fs.readFileSync(path.join(ROOT, 'assets/styles/gj-b2b-mobile-components.css'), 'utf8')),
  ...namesIn(fs.readFileSync(path.join(ROOT, 'assets/scripts/gj-m-templates.js'), 'utf8')),
]);
/* SVG 精简：颜色改为 currentColor（跟随文字色），尺寸交给容器 */
const clean = n => general.read(fileOf(n), 'utf8')
  .replace(/<\?xml[^>]*>/, '').replace(/\s+/g, ' ').trim()
  .replace(/^<svg\b([^>]*)>/, (m, a) => '<svg' + a.replace(/\s(width|height)="[^"]*"/g, '') + ' aria-hidden="true" focusable="false">')
  .replace(/(fill|stroke)="#(?:101828|10161F)"/gi, '$1="currentColor"');

/* 页面里 <img> 引用的 Skill 图片（文件图标、空状态、头像、Logo、毛玻璃图标等）：导入工具读不到本地文件，改为页面内的 data URL。
 * 路径里的模板变量（${x} / {{x}}）按同目录文件展开。 */
const ASSET = /assets\/((?:icons|images)\/[^'"`)\s<>]+?\.(?:svg|png|jpe?g))/g;
const MIME = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' };
/* hint：判断模板展开项是否用到的文本（页面与它的脚本）。目录文件多（如毛玻璃图标）时只保留文件名在页面里出现过的，避免把整套图片写进页面 */
const assetsIn = (text, hint = text) => {
  const out = new Set();
  for (const m of text.matchAll(ASSET)) {
    const rel = m[1];
    if (rel.startsWith('icons/iconfont/') && !/<img\b[^>]*\bsrc\s*=\s*["'][^"']*$/i.test(text.slice(0, m.index))) continue;
    if (/\$\{|\{\{/.test(rel)) {
      const dir = path.join(ROOT, 'assets', path.dirname(rel));
      const re = new RegExp('^' + path.basename(rel).replace(/[.*+?^()|[\]\\]/g, '\\$&').replace(/\\\$\\\{[^}]*\}|\$\{[^}]*\}|\{\{[^}]*\}\}/g, '.+') + '$');
      const hits = general.list(dir).filter(f => re.test(f));
      const used = hits.length > 12 ? hits.filter(f => new RegExp(`['"\`/]${f.replace(/\.[^.]+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`.]`).test(hint)) : hits;
      used.forEach(f => out.add(path.posix.join(path.dirname(rel), f)));
    } else if (general.exists(path.join(ROOT, 'assets', rel))) out.add(rel);
  }
  return out;
};
const dataUrl = rel => `data:${MIME[path.extname(rel).slice(1).toLowerCase()]};base64,${general.read(path.join(ROOT, 'assets', rel)).toString('base64')}`;
// Legacy self-contained exports lost the source path. Recover a glass icon
// only on a unique byte-for-byte match, never by its title or grid position.
let glassImages;
function recoverGridImages(html) {
  if (!html.includes('gj-m-gridnav-item')) return html;
  return html.replace(/<!--[\s\S]*?-->|<(script|style|textarea|title)\b[^>]*>[\s\S]*?<\/\1\s*>|<img\b[^>]*>/gi, tag => {
    if (!/^<img\s/i.test(tag) || /\sdata-gj-(src|icon)\s*=/i.test(tag)) return tag;
    const src=tag.match(/\ssrc\s*=\s*["'](data:image\/png;base64,[a-zA-Z0-9+/=]+)["']/i)?.[1];
    if (!src) return tag;
    if (!glassImages) {
      glassImages = new Map();
      for (const file of general.list(path.join(ROOT,'assets/icons/glassicon/png'))) {
        if (!/^[\w.-]+\.png$/.test(file)) continue;
        const rel='icons/glassicon/png/'+file, url=dataUrl(rel);
        glassImages.set(url,glassImages.has(url)?null:rel);
      }
    }
    const rel=glassImages.get(src);
    return rel ? tag.replace(/^<img/i, m=>m+' data-gj-src="assets/'+rel+'"') : tag;
  });
}
const TEMPLATES = fs.readFileSync(path.join(ROOT, 'assets/scripts/gj-m-templates.js'), 'utf8');

// Static imports and script-disabled previews must not depend on the runtime
// replacing an empty mask. Only regenerate SVGs owned by this step.
function inlineStaticIcons(html, icons) {
  const tags = /<!--[\s\S]*?-->|<(script|style|textarea|title|noscript)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|(<span\b(?:[^>"']|"[^"]*"|'[^']*')*>)(\s*(?:<svg\b[^>]*>(?:(?!<\/svg>)[\s\S])*<\/svg>|&#x[ef][\da-f]{3};|[\ue000-\uf8ff])?\s*)<\/span\s*>|<[a-z][\w:-]*(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  return html.replace(tags, (all, raw, tag, content) => {
    if (!tag || !(tag.includes('--gj-icon') || tag.includes('data-gj-progress-icon') || tag.includes('data-gj-line-icon'))) return all;
    const attrs = new Map();
    for (const m of tag.matchAll(/\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      attrs.set(m[1].toLowerCase(), m[2] ?? m[3]);
    }
    const cls = (attrs.get('class') || '').split(/\s+/);
    // Keep the native instance key and a line glyph carrying its colour token.
    const lineIcon=attrs.get('data-gj-progress-icon') || attrs.get('data-gj-line-icon');
    if (lineIcon && Object.hasOwn(lineGlyphs,lineIcon)) return tag+'&#x'+lineGlyphs[lineIcon].code+';</span>';
    if (!cls.includes('gj-icon')) return all;
    const generated = attrs.has('data-gj-static-icon');
    if (!generated && content.trim()) return all;
    const match = (attrs.get('style') || '').match(/(?:^|;)\s*--gj-icon\s*:\s*url\(\s*['"]?[^)]*?(icf_[\w.-]+|business\/[\w-]+\/[\w.-]+)\.svg(?:['"]|[?#;][^)]*)?\s*\)/);
    if (!match) return all;
    const name = match[1];
    if (!icons[name]) throw Error('静态图标缺少资源：' + name);
    if (!generated && attrs.has('data-gj-icon') && attrs.get('data-gj-icon') !== name) {
      throw Error('图标来源与 data-gj-icon 不一致：' + name);
    }
    if (!cls.includes('gj-inline-icon')) tag = tag.replace(/(\sclass\s*=\s*["'])/i, '$1gj-inline-icon ');
    if (attrs.has('data-gj-icon')) tag = tag.replace(/\sdata-gj-icon\s*=\s*("[^"]*"|'[^']*')/i, ' data-gj-icon="'+name+'"');
    else tag = tag.slice(0,-1)+' data-gj-icon="'+name+'">';
    if (!generated) tag = tag.slice(0,-1)+' data-gj-static-icon="">';
    return tag + icons[name] + '</span>';
  });
}

// A CSS mask on ::before has no path in static HTML. Export a single real
// glyph before the label. Rebuilding must never consume the business text.
const trendIcons = {
  'is-rise':'icf_Arrow_arrow-up-large',
  'is-decline':'icf_Arrow_arrow-down-large',
  'is-flat':'icf_Arrow_flat'
};
function inlineTrends(html, icons) {
  const tags = /<!--[\s\S]*?-->|<(script|style|textarea|title|noscript)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|(<span\b(?:[^>"']|"[^"]*"|'[^']*')*>)(<svg data-gj-trend-icon=""[^>]*>[\s\S]*?<\/svg>)?|<[a-z][\w:-]*(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  return html.replace(tags, (all,skip,tag,generated,offset,source) => {
    if (!tag || (!generated && !tag.includes('gj-m-trend'))) return all;
    const attrs = new Map();
    for (const m of tag.matchAll(/\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs.set(m[1].toLowerCase(),m[2]??m[3]);
    const classes = (attrs.get('class') || '').split(/\s+/);
    if (!classes.includes('gj-m-trend') || classes.includes('is-empty')) return tag;
    if (!generated && /^\s*<(?:svg|img)\b/i.test(source.slice(offset+all.length,offset+all.length+128))) return tag;
    const name = trendIcons[classes.find(c=>Object.hasOwn(trendIcons,c))];
    if (!name) return tag;
    if (!icons[name]) throw Error('趋势图标缺少资源：'+name);
    return tag + icons[name].replace('<svg ', '<svg data-gj-trend-icon="" data-gj-icon="'+name+'" ');
  });
}

// Share the time track across composed dot rows. A top margin on bare text
// used to push the importer into free positioning. Keep the offset inside a frame.
function timelineRules() {
  const dots='.gj-m-steps[data-direction=vertical][data-time=true]'+
    ':has(>.gj-m-step[data-figma-compose]>.gj-m-step-mark>.gj-m-step-dot)'+
    ':has(>.gj-m-step>.gj-m-step-time):not(:has(.gj-m-step-check)):not(:has(>.gj-m-step:not([data-figma-compose])))';
  const row=dots+'>.gj-m-step';
  return [
    '@supports (grid-template-columns:subgrid){',
    dots+'{display:grid;grid-template-columns:.08rem max-content minmax(0,1fr);column-gap:var(--space-8)}',
    row+'{display:grid;grid-column:1/-1;grid-template-columns:subgrid;column-gap:var(--space-8)}',
    row+'>.gj-m-step-mark{margin-right:0}',
    row+'>.gj-m-step-time{display:flex;align-items:flex-start;margin:0;padding-top:.02rem;white-space:nowrap;width:stretch}',
    dots+'[data-size=large]>.gj-m-step>.gj-m-step-time{padding-top:.04rem}',
    row+'>.gj-m-step-copy{width:stretch}',
    '}',
    '.gj-m-step[data-figma-compose] :is(.gj-m-step-time[data-gj-text-style="H6-CN-S"],.gj-m-step-description[data-gj-text-style="P5_CN-R"],.gj-m-step-title[data-gj-text-style="H4-CN-S"]){font-family:"PingFang SC",var(--ds-font-family-ui,system-ui,sans-serif)}'
  ];
}
// The importer's sandbox has no scripting. Keep the live page's sticky/fixed
// behaviour, responsive viewport and touch targets outside this media query.
function importLayoutRules() {
  const kind=':is([data-kind=segment],[data-kind=round],[data-kind=rectangle])';
  const tabs='.gj-m-tabs'+kind+'[data-gj-h2f][data-figma-key]';
  const layout='.gj-m-tabs-layout:not(.gj-m-tabs-stack>*,.gj-m-tabs-series>*):has(>'+tabs+')';
  return [
    '@media (scripting:none){',
    // The prefix and its gap belong to the master. A CSS ellipsis would
    // make the importer copy that offset into the instance padding as well.
    '.gj-m-card-header[data-figma-key]>:is(.gj-m-card-bar,.gj-m-card-icon)+.gj-m-card-title{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow-wrap:anywhere;white-space:normal;text-overflow:clip}',
    // ±1px is treated as stretch by the importer. Give the text a real
    // symmetric inset without changing P5 line height or untagged rows.
    '.pk-entry-meta:has(>.gj-m-tag-small)>span[data-gj-text-style="P5_CN-R"]:not(.gj-m-tag){padding-block:max(0px,calc((var(--control-XXS) - var(--ds-type-p5-cn-r-line-height)) / 2))}',
    '.pk-page,.lf-page{min-height:0}',
    '.lg-page{min-height:min(100vh,8.12rem)}',
    '.pk-page>.pk-top,.lf-page>.lf-sticky,.pk-page>.pk-bar,.lf-page.has-tab>.gj-m-tabbar{position:relative;inset:auto;flex:none}',
    '.pk-page.has-bar>.pk-body{padding-bottom:var(--space-24)}',
    '.lf-page.has-tab{padding-bottom:0}',
    // The card supplies the inset. Negative margins become clamped padding
    // in Figma, so remove the cancelling pair without moving the date grid.
    '.gj-m-card-body>.gj-m-calendar{margin:0;padding:0}',
    layout+'{display:flex;align-items:center;padding-block:var(--t-top) var(--t-bottom)}',
    layout+':has(>.gj-m-tabs[data-inset=page]){padding-inline:var(--space-page-margin-x)}',
    layout+'>'+tabs+'{position:relative;inset:auto;--t-hit:var(--t-face);--t-offset:0px;min-width:0}',
    '}',
    '.gj-m-calendar-week{position:relative;box-shadow:none}',
    '.gj-m-calendar-week::after{content:"";position:absolute;bottom:0;left:0;right:0;height:1px;background-color:var(--ds-border-default);pointer-events:none}',
    '.gj-m-calendar [data-gj-text-style]:is(.gj-m-calendar-title,.gj-m-calendar-cell,.gj-m-calendar-day>span,.gj-m-calendar-week>span),.gj-m-legend[data-gj-text-style="P5_CN-R"]{font-family:"PingFang SC",var(--ds-font-family-ui,system-ui,sans-serif)}'
  ];
}
// Keep the original icon name for the inline SVG converter and layer exporter.
// Resolve component masks before the browser can request a standalone SVG.
function maskPreflight(css) {
  const rules = [
    '.gj-m-trend:has(>svg[data-gj-trend-icon])::before{content:none!important;display:none!important}',
    '.gj-m-trend>svg[data-gj-trend-icon]{display:block;flex:none;width:.16rem;height:.16rem;pointer-events:none}',
    '.gj-inline-icon{background:none!important;-webkit-mask:none!important;mask:none!important}',
    '.gj-inline-icon>svg{display:block;width:100%;height:100%;pointer-events:none}',
    '.gj-icon[style*="--gj-icon"][style*="business/"],.gj-icon[style*="--gj-icon"][style*="icf_"]{mask-image:none!important}'];
  const cleanCSS = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, selector, body] of cleanCSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const declarations = [];
    for (const part of body.split(';')) {
      if (!part.includes('icons/')) continue;
      const updated = part.replace(/url\(['"]?\.\.\/icons\/((?:iconfont\/icf_[\w.-]+|business\/[\w-]+\/[\w.-]+)\.svg)['"]?\)/g, (url, file) => {
        const svg = general.read(path.join(ROOT,'assets/icons',file));
        file = file.replace(/^iconfont\//,'');
        return 'url("data:image/svg+xml;name=' + file + ';base64,' + svg.toString('base64') + '")';
      });
      if (updated !== part) declarations.push(updated.trim());
    }
    if (declarations.length) rules.push(selector.trim() + '{' + declarations.join(';') + '}');
  }
  // Keep native filter icons out of the importer's one-line ellipsis padding calculation.
  // Draw list separators independently of the transparent flex row's shadow.
  rules.push(
    ...timelineRules(),
    ...importLayoutRules(),
    // The native tab group owns the pills, while the page owns the gutter.
    // Offset the absolute child within the existing layout wrapper instead of
    // passing horizontal padding to a master that replaces its entire subtree.
    '.gj-m-tabs-layout>.gj-m-tabs:is([data-kind=round],[data-kind=rectangle])[data-inset=page][data-gj-h2f][data-figma-key]{left:var(--space-page-margin-x);right:var(--space-page-margin-x);width:auto;padding-inline:0}',
    '.gj-m-info-item[data-figma-compose] > :is(.gj-m-info-label,.gj-m-info-value)[data-gj-text-style="P3_CN-R"],.gj-m-step[data-figma-compose] .gj-m-step-title[data-gj-text-style="H5-CN-S"]{font-family:"PingFang SC",var(--ds-font-family-ui)}',
    '.gj-m-filter-item[data-figma-key]>.gj-m-filter-item-text{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow-wrap:anywhere;white-space:normal;text-overflow:clip}',
    ':is(.pk-entry-title[data-gj-text-style="H4-CN-S"],.pk-entry-desc[data-gj-text-style="P3_CN-R"],.pk-entry-time[data-gj-text-style="P5_CN-R"],.pk-entry-meta>span[data-gj-text-style="P5_CN-R"]){font-family:"PingFang SC",var(--ds-font-family-ui,system-ui,sans-serif)}',
    '.gj-m-chart-progress-list-inline :is(.gj-m-chart-progress-name[data-gj-text-style="P3_CN-R"],.gj-m-chart-progress-value[data-gj-text-style="H5-CN-S"],.gj-m-chart-progress-detail-item>span[data-gj-text-style="P3_CN-R"]){font-family:"PingFang SC",var(--ds-font-family-ui,system-ui,sans-serif)}',
    '.gj-m-chart-progress-detail>li:not(:last-child)>.gj-m-chart-progress-detail-item{position:relative;box-shadow:none}',
    '.gj-m-chart-progress-detail>li:not(:last-child)>.gj-m-chart-progress-detail-item::after{content:"";position:absolute;bottom:0;left:0;right:0;height:1px;background-color:var(--ds-border-default);pointer-events:none}',
    '.pk-entry:not(:last-child){position:relative;box-shadow:none}',
    '.pk-entry:not(:last-child)::after{content:"";position:absolute;bottom:0;left:0;right:0;height:1px;background-color:var(--ds-border-default);pointer-events:none}',
    '.gj-m-list-item:not(:last-child)>.gj-m-list-item-content{position:relative;box-shadow:none}',
    '.gj-m-list-item:not(:last-child)>.gj-m-list-item-content::after{content:"";position:absolute;bottom:0;left:0;right:0;height:1px;background-color:var(--ds-border-default);pointer-events:none}',
    '.gj-m-list-item-main>.gj-m-list-item-text,.gj-m-list-item-main>.gj-m-list-item-desc{font-family:"PingFang SC",var(--ds-font-family-ui)}'
  );
  return '<style data-gj-m-icon-preflight>' + rules.join('\n') + '</style>';
}
const preflight = maskPreflight(fs.readFileSync(path.join(ROOT, 'assets/styles/gj-b2b-mobile-components.css'), 'utf8'));

const {withClassStyles,closeStyles}=require('./lib/class-styles.cjs');
async function generate() {
let bad = 0;
for (const page of pages) {
  const file = path.resolve(page);
  const original = fs.readFileSync(file, 'utf8');
  let marked;
  try { marked = markDesignWidth(original, 'mobile', 375); }
  catch (error) { console.error(page, error.message); bad++; continue; }
  if (check && marked !== original) {
    console.error('设计画幅标记缺失或与指定值不符：', file);
    bad++;
    continue;
  }
  let lists;
  try {
    lists = markTimeline(markProgress(markEntries(marked,variableRegistry),lineGlyphs));
    lists = markControls(lists,lineGlyphs,variableRegistry);
  }
  catch (error) { console.error(file,error.message); bad++; continue; }
  const textMetadata = markTextStyles(lists, textStyles);
  if (textMetadata.issues.length || (check && textMetadata.html !== marked)) {
    console.error('文字样式 Key 检查失败：', file, textMetadata.issues.join('; ') || '需要重新执行 embed-icons.cjs');
    bad++; continue;
  }
  marked = textMetadata.html;
  const withColors = normalizeHTML(marked);
  if (check && withColors !== marked) {
    console.error('颜色变量缺少独立声明，请重新执行 embed-icons.cjs：', file);
    bad++;
    continue;
  }
  marked = withColors;
  try { marked = require('./lib/fill-icon.cjs').fillIcons(marked, variableRegistry); }
  catch (error) { console.error(file, error.message); bad++; continue; }
  const variableMetadata = markVariableKeys(marked, variableRegistry);
  if (variableMetadata.issues.length || (check && variableMetadata.html !== marked)) {
    console.error('变量 Key 检查失败：', file, variableMetadata.issues.join('; ') || '需要重新执行 embed-icons.cjs');
    bad++; continue;
  }
  marked = variableMetadata.html;
  let html = recoverGridImages(marked);
  const headBlock = /<style data-gj-m-icon-preflight>[\s\S]*?<\/style>/;
  const useProgress=/<span\b[^>]*\sdata-gj-progress-icon=/.test(html);
  const sheet=useProgress || /<span\b[^>]*\sdata-gj-line-icon=/.test(html) ? preflight.replace('</style>',lineFont()+'</style>') : preflight;
  if (headBlock.test(html)) html = html.replace(headBlock, () => sheet);
  else html = html.replace(/<\/head>|<body\b/i, tag => sheet + tag);
  const dir = path.dirname(file);
  /* 页面引用的本地脚本（不含 assets 下的公共脚本）里写到的图标名 */
  const body = html.replace(new RegExp(START + '[\\s\\S]*?' + END), '')
    .replace(/<!-- gj-m-layers:start -->[\s\S]*?<!-- gj-m-layers:end -->/, '');
  const own = new Set(namesIn(body));
  let pageText = body;
  const imgs = new Set(assetsIn(body));
  for (const m of html.matchAll(/<script[^>]+src="([^"?#]+)/g)) {
    const src = path.resolve(dir, m[1]);
    if (!src.startsWith(path.join(ROOT, 'assets')) && fs.existsSync(src)) { const t = fs.readFileSync(src, 'utf8'); pageText += t; namesIn(t).forEach(n => own.add(n)); assetsIn(t).forEach(a => imgs.add(a)); }
  }
  assetsIn(TEMPLATES, pageText).forEach(a => imgs.add(a)); // 组件模板里的图片（空状态、文件图标、毛玻璃宫格等），按页面实际用到的名称筛选
  const names = [...new Set([...common, ...own])].sort();
  const data = {}; names.forEach(n => { data[n] = clean(n); });
  const pics = {}; [...imgs].sort().forEach(r => { pics[r] = dataUrl(r); });
  const block = `${START}\n<script>/* 由 scripts/embed-icons.cjs 生成：页面用到的图标 SVG（${names.length} 个）与图片（${imgs.size} 个），供 gj-m-inline-icons.js 把遮罩图标换成内嵌 SVG。请勿手改，改页面后重新运行。 */\nwindow.GJ_M_ICONS=${JSON.stringify(data)};window.GJ_M_PROGRESS_GLYPHS=${JSON.stringify(useProgress?lineGlyphs:null)};window.GJ_M_TREND_ICONS=${JSON.stringify(trendIcons)};\nwindow.GJ_M_ASSETS=${JSON.stringify(pics)};${noBar ? '' : `\nwindow.GJ_M_STATUSBAR=${JSON.stringify(STATUSBAR)};`}</script>\n<script>${RUNTIME}</script>\n${END}`;
  try { html = inlineTrends(inlineStaticIcons(html, data), data); }
  catch (error) { console.error(page, error.message); bad++; continue; }
  html = general.inlineImages(html, pics);
  const has = html.includes(START) && html.includes(END);
  const withIcons = has ? html.replace(new RegExp(START + '[\\s\\S]*?' + END), () => block) : html.replace(/<\/body>/i, () => block + '\n</body>');
  let next;
  try { next = await withClassStyles(embedLayers(withIcons, { check }), 'mobile', file); }
  catch (error) { console.error(`${page}：${error.message}`); bad++; continue; }
  if (check) {
    if (next !== original) { bad++; console.log(`未内嵌或已过期：${page}（运行 node scripts/embed-icons.cjs ${page}）`); }
    else console.log(`已内嵌：${page}（${names.length} 个图标）`);
  } else {
    if (!/<\/body>/i.test(html) && !has) { console.error(`缺少 </body>：${page}`); bad++; continue; }
    fs.writeFileSync(file, next);
    console.log(`${has ? '已更新' : '已内嵌'}：${page}（${names.length} 个图标、${imgs.size} 张图片，约 ${(Buffer.byteLength(block) / 1024).toFixed(0)} KB）`);
  }
}
process.exitCode=bad ? 1 : 0;
}
generate().finally(closeStyles).catch(e=>{console.error(e.message);process.exitCode=1;});

// HTML2Figma reads this metadata independently of the browser viewport.
function markDesignWidth(html, platform, fallback) {
  const root = /^(?:\s|<!doctype\b[^>]*>|<!--[\s\S]*?-->)*(<html\b(?:[^>"']|"[^"]*"|'[^']*')*>)/i.exec(html);
  if (!root) throw Error('请提供含 <html> 根标签的完整页面');
  const tag = root[1];
  function attr(node, name) {
    const attrs = [...node.matchAll(/\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)]
      .filter(m => m[1].toLowerCase() === name);
    if (attrs.length > 1) throw Error(name + ' 重复');
    const m = attrs[0];
    return m && { raw: m[0], value: m[2] ?? m[3] ?? m[4] ?? '' };
  }
  const type = attr(tag, 'data-gj-platform');
  const width = attr(tag, 'data-gj-width');
  if (type && type.value !== platform) throw Error('data-gj-platform 与当前 Skill 不一致');
  const options = process.argv.slice(2).filter(a => /^--design-width(?:=|$)/.test(a));
  if (options.length > 1) throw Error('只能指定一个 --design-width');
  let value = options.length ? options[0].slice('--design-width='.length) : width?.value;
  if (value == null) {
    const manifest = html.match(/<script\b[^>]*\btype=["']application\/canvas-manifest["'][^>]*>([\s\S]*?)<\/script>/i);
    if (manifest) value = JSON.parse(manifest[1])?.page?.viewport?.width;
    const head = html.split(/<\/head\s*>/i, 1)[0].replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const meta = (head.match(/<meta\b[^>]*>/gi) || []).find(n => attr(n, 'name')?.value.toLowerCase() === 'viewport');
    value ??= meta && attr(meta, 'content')?.value.match(/(?:^|[,;\s])width\s*=\s*(\d+)(?=[,;\s]|$)/i)?.[1];
    value ??= fallback;
  }
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) throw Error('设计宽度必须为正整数，例如 --design-width=1280');
  let updated = tag;
  if (!type) updated = updated.slice(0,-1) + ' data-gj-platform="' + platform + '">';
  if (!width) updated = updated.slice(0,-1) + ' data-gj-width="' + value + '">';
  else if (width.value !== String(value)) updated = updated.replace(width.raw, ' data-gj-width="' + value + '"');
  return root[0].slice(0, -tag.length) + updated + html.slice(root[0].length);
}
