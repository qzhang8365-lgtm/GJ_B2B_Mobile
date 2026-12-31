'use strict';
const {markVariableKeys} = require('./variable-key.cjs');

// Explicit roles from the mobile pattern kit. Never infer a style from size,
// content or a parent's computed font. Native tags own their own typography.
const titles = new Map([
  ['pk-entry-title', ['H4-CN-S', '--ds-text-primary']],
  ['pk-entry-desc', ['P3_CN-R', '--ds-text-secondary']],
  ['pk-entry-time', ['P5_CN-R', '--ds-text-tiatery']]
]);
const source = 'data-gj-variable-tokens', keys = 'data-figma-variables';
const scan = /<!--[\s\S]*?-->|<(script|style|textarea|title|noscript)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<(\/?[a-z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const attr = /\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
function attrs(tag) {
  return Object.fromEntries([...tag.matchAll(attr)].map(m=>[m[1].toLowerCase(),m[2]??m[3]??m[4]??'']));
}
function leaf(tag,a,style,color) {
  let add = '';
  if (!('data-gj-text-style' in a || 'data-figma-text-style-key' in a))
    add += ' data-gj-text-style="'+style+'"';
  if (color && !(source in a || keys in a)) add += " "+source+"='"+JSON.stringify({color})+"'";
  return tag.slice(0,-1)+add+'>';
}
function markEntries(html,registry) {
  if (!html.includes('pk-entry-')) return html;
  const tokens = [...html.matchAll(scan)], edits = new Map();
  for (let i=0;i<tokens.length;i++) {
    const [raw,,name] = tokens[i];
    if (!name || !raw.includes('pk-entry-')) continue;
    const a = attrs(raw), classes = (a.class||'').split(/\s+/);
    if ('data-figma-key' in a) continue;
    const role = classes.find(c=>titles.has(c));
    if (role && tokens[i+1]?.[2]==='/'+name) {
      edits.set(i,leaf(raw,a,...titles.get(role)));
      continue;
    }
    if (!classes.includes('pk-entry-meta') || name!=='div') continue;
    // Only move a container binding when every non-badge child is a plain
    // text span. Keep unknown/nested structures and explicit overrides intact.
    let j=i+1, end=tokens[i].index+raw.length;
    const pending = [];
    while (tokens[j]?.[2]==='span' && tokens[j+1]?.[2]==='/span') {
      if (html.slice(end,tokens[j].index).trim()) break;
      const span=tokens[j][0], b=attrs(span), cls=(b.class||'').trim();
      if (!cls.split(/\s+/).includes('gj-m-tag')) {
        if ('data-figma-key' in b || !['','is-alert','pk-entry-time'].includes(cls)) break;
        const color=cls==='is-alert'?'--ds-feedback-error-rise':'--ds-text-tiatery';
        pending.push([j,leaf(span,b,'P5_CN-R',color)]);
      }
      end=tokens[j+1].index+tokens[j+1][0].length;
      j+=2;
    }
    if (!pending.length || tokens[j]?.[2]!=='/div' || html.slice(end,tokens[j].index).trim()) continue;
    if (markVariableKeys(raw,registry).issues.length) continue; // report in normal validation
    if (source in a) {
      const vars=JSON.parse(a[source].replace(/&(?:quot|#34);/g,'"'));
      if (vars.color && vars.color!=='--ds-text-tiatery') continue;
      if (vars.color) {
        delete vars.color;
        const rest=Object.keys(vars).length?" "+source+"='"+JSON.stringify(vars)+"'":"";
        edits.set(i,raw.replace(attr,(s,k)=>k===source?rest:k===keys?'':s));
      }
    } else if (keys in a) continue;
    for (const [index,tag] of pending) edits.set(index,tag);
  }
  let out='',start=0;
  for (const [i,tag] of [...edits].sort((a,b)=>a[0]-b[0])) {
    out+=html.slice(start,tokens[i].index)+tag;
    start=tokens[i].index+tokens[i][0].length;
  }
  return out+html.slice(start);
}
// Horizontal progress uses regular Chinese labels and semibold counts.
// Stacked progress uses a different numeric family. Do not remap its values.
function markProgress(html,glyphs) {
  if (!html.includes('gj-m-chart-progress-list-inline')) return html;
  const lists=[];
  let toggle=null, detail=false;
  const prefix='gj-m-chart-progress-';
  return html.replace(scan,(tag,raw,name,at)=>{
    if (!name) return tag;
    if (name==='ul') {
      const classes=(attrs(tag).class||'').split(/\s+/);
      lists.push(classes.includes(prefix+'list-inline')?'inline':
        classes.includes(prefix+'detail') && lists.at(-1)==='inline'?'detail':null);
    } else if (name==='/ul') lists.pop();
    const mode=lists.at(-1);
    if (!mode) return tag;
    if (name==='button' || name==='/button') {
      const a=attrs(tag);
      toggle=name==='button' && (a.class||'').split(/\s+/).includes(prefix+'toggle') && !('disabled' in a)
        ? (a['aria-expanded']==='true'?'icf_Arrow_up':'icf_Arrow_down') : null;
    }
    if (name==='a' || name==='/a') {
      detail=name==='a' && (attrs(tag).class||'').split(/\s+/).includes(prefix+'detail-item');
    }
    if (name!=='span') return tag;
    const a=attrs(tag), cls=(a.class||'').split(/\s+/);
    const caret=mode==='inline' && toggle && cls.includes(prefix+'caret');
    const arrow=mode==='detail' && detail && cls.includes('gj-icon') && /icf_Arrow_right\.svg/.test(a.style||'');
    if (caret || arrow) {
      const icon=caret?toggle:'icf_Arrow_right', key=glyphs[icon].key;
      const owned=a['data-gj-progress-icon'];
      if (!owned && !('data-gj-static-icon' in a) && !/^\s*<\/span>/i.test(html.slice(at+tag.length,at+tag.length+64))) return tag;
      if (owned && a['data-figma-key']!==glyphs[owned]?.key) throw Error('进度图标 Key 与原始图标不符');
      if (!owned && 'data-figma-key' in a) return tag;
      if (owned) return tag.replace(attr,(s,k)=>k==='data-gj-progress-icon'?' '+k+'="'+icon+'"':
        k==='data-figma-key'?' '+k+'="'+key+'"':s);
      const ink=source in a || keys in a?'':" data-gj-variable-tokens='{\"color\":\"--ds-text-tiatery\"}'";
      // Remove only the previous generated SVG metadata, not a custom icon.
      if ('data-gj-static-icon' in a) tag=tag.replace(attr,(s,k)=>['data-gj-static-icon','data-gj-icon'].includes(k)?'':s);
      return tag.slice(0,-1)+' data-gj-progress-icon="'+icon+'" data-figma-key="'+key+'"'+ink+'>';
    }
    if ('data-figma-key' in a || !/^[^<]*<\/span\s*>/i.test(html.slice(at+tag.length,at+tag.length+2048))) return tag;
    if (mode==='inline' && cls.includes(prefix+'value')) return leaf(tag,a,'H5-CN-S','--ds-text-primary');
    if ((mode==='inline' && cls.includes(prefix+'name')) || (mode==='detail' && detail && !a.class))
      return leaf(tag,a,'P3_CN-R','--ds-text-primary');
    return tag;
  });
}
// A vertical timeline can contain native badges and arbitrary extra content.
// Bind only its plain text slots. State-dependent colours stay on the row.
function markTimeline(html) {
  if (!html.includes('gj-m-step-time')) return html;
  const lists=[];
  return html.replace(scan,(tag,raw,name,at)=>{
    if (!name) return tag;
    if (name==='ol' || name==='ul') {
      const a=attrs(tag);
      lists.push((a.class||'').split(/\s+/).includes('gj-m-steps') &&
        a['data-direction']==='vertical' && a['data-time']==='true' ? a : null);
    } else if (name==='/ol' || name==='/ul') lists.pop();
    const list=lists.at(-1);
    if (!list || (name!=='time' && name!=='p')) return tag;
    const a=attrs(tag), cls=(a.class||'').split(/\s+/);
    const end=html.indexOf('<',at+tag.length);
    if (!html.startsWith('</'+name+'>',end) || cls.includes('is-placeholder') || 'data-figma-key' in a) return tag;
    if (cls.includes('gj-m-step-time')) return leaf(tag,a,'H6-CN-S');
    if (cls.includes('gj-m-step-title')) return leaf(tag,a,list['data-size']==='large'?'H4-CN-S':'H5-CN-S');
    if (cls.includes('gj-m-step-description')) return leaf(tag,a,'P5_CN-R','--ds-text-tiatery');
    return tag;
  });
}
// The calendar and the batch toolbar have icon-only buttons. Use the library
// member facing the right direction, including after re-exporting legacy SVGs.
const navIcons={'-12':'icf_Arrow_tarrows-left-regular','-1':'icf_Arrow_left',
  '1':'icf_Arrow_right','12':'icf_Arrow_arrows-right-regular'};
function markControls(html,glyphs,registry) {
  if (!/bt-sort-ic|gj-m-calendar|gj-m-legend/.test(html)) return html;
  const stack=[];
  const tokenOf=(a,prop)=>{
    const value=(a.style||'').split(';').map(s=>s.trim()).find(s=>s.split(':')[0].trim()===prop);
    const name=value?.match(/:\s*var\(\s*(--[\w-]+)\s*\)\s*$/)?.[1];
    return registry.tokens[name]?.type==='COLOR'?name:null;
  };
  function paint(tag,a,token) {
    if (!token || source in a || keys in a) return tag;
    return tag.slice(0,-1)+" data-gj-variable-tokens='"+JSON.stringify({'background-color':token})+"'>";
  }
  return html.replace(scan,(tag,raw,name,at)=>{
    if (!name) return tag;
    if (name[0]==='/') {
      for(let i=stack.length-1;i>=0;i--) if(stack[i].name===name.slice(1)){stack.length=i;break}
      return tag;
    }
    const parent=stack.at(-1), a=attrs(tag), cls=(a.class||'').split(/\s+/);
    const has=c=>cls.includes(c), inParent=c=>parent?.cls.includes(c);
    const calendar=has('gj-m-calendar') || parent?.calendar;
    const frame={name,cls,a,calendar};
    if(!/^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/.test(name) && !tag.endsWith('/>')) stack.push(frame);
    if(has('gj-m-legend')) {
      const token=tokenOf(a,'--gj-m-legend-color');
      if(token && token!=='--ds-chart-ch01' && !has('is-off')) {
        frame.legend=token;
        if(name==='span') return leaf(tag,a,'P5_CN-R','--ds-text-secondary');
      }
    }
    if(parent?.legend && has('gj-m-legend-mark') && !has('is-line') && !has('is-dotline'))
      return paint(tag,a,parent.legend);
    if(name==='span' && has('gj-icon')) {
      const sort=has('bt-sort-ic') && inParent('bt-sort') && /icf_Arrow_transfer(?:1|3)\.svg/.test(a.style||'');
      const icon=sort?'icf_Arrow_transfer3':calendar && inParent('gj-m-calendar-nav') && navIcons[parent.a['data-nav']];
      if ('data-gj-line-icon' in a) {
        const previous=a['data-gj-line-icon'];
        if(!Object.hasOwn(glyphs,previous) || a['data-figma-key']!==glyphs[previous].key || a['data-gj-icon']!==previous)
          throw Error('线性图标与登记 Key 不匹配：'+previous);
        if(!icon || !Object.hasOwn(glyphs,icon)) throw Error('无法确认线性图标的方向：'+previous);
        if(icon===previous) return tag;
        return tag.replace(attr,(s,k)=>k==='data-figma-key'?' '+k+'="'+glyphs[icon].key+'"':
          ['data-gj-line-icon','data-gj-icon'].includes(k)?' '+k+'="'+icon+'"':s);
      }
      if(icon && Object.hasOwn(glyphs,icon) && !('data-figma-key' in a) &&
         ('data-gj-static-icon' in a || /^\s*<\/span>/i.test(html.slice(at+tag.length,at+tag.length+64)))) {
        if(!sort && (a['data-gj-icon'] || a.style?.includes('--gj-icon'))) return tag;
        tag=tag.replace(attr,(s,k)=>['data-gj-static-icon','data-gj-icon'].includes(k)?'':k==='style'?s.replace('icf_Arrow_transfer1.svg',icon+'.svg'):s);
        const ink=source in a || keys in a?'':" data-gj-variable-tokens='{\"color\":\"--ds-text-tiatery\"}'";
        return tag.slice(0,-1)+' data-gj-line-icon="'+icon+'" data-gj-icon="'+icon+'" data-figma-key="'+glyphs[icon].key+'"'+ink+'>';
      }
    }
    if (!calendar) return tag;
    if (name==='i' && inParent('gj-m-calendar-dots')) return paint(tag,a,tokenOf(a,'--gj-m-dot'));
    if(!html.startsWith('</'+name+'>',html.indexOf('<',at+tag.length))) return tag;
    if(has('gj-m-calendar-title')) return leaf(tag,a,'H3-CN-S','--ds-text-primary');
    if(name==='span' && inParent('gj-m-calendar-week')) return leaf(tag,a,'P3_CN-R','--ds-text-primary');
    const cell=has('gj-m-calendar-cell');
    if(cell || (name==='span' && inParent('gj-m-calendar-day') && !has('gj-m-calendar-dots'))) {
      const day=cell?frame:parent;
      const color=day.cls.some(c=>['is-selected','is-range-start','is-range-end'].includes(c))?'--ds-text-reversal':
        !cell && 'disabled' in day.a?'--ds-text-disable':day.cls.includes('is-today')?'--ds-text-blue':'--ds-text-primary';
      return leaf(tag,a,cell?'P2_CN-R':'H4-CN-S',color);
    }
    return tag;
  });
}
module.exports={markEntries,markProgress,markTimeline,markControls};
