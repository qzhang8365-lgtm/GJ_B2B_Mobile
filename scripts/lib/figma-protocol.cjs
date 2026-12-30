'use strict';

// This factory runs both in Node (without a DOM or dependencies) and in delivered pages.
// The layer catalog is the only source of keys. Never treat set keys as instances.
function protocol(catalog) {
  const byOwner = new Map();
  for (const defs of Object.values(catalog.components)) for (const d of defs) {
    if (d.kind !== 'component') continue;
    if (!byOwner.has(d.component)) byOwner.set(d.component, []);
    byOwner.get(d.component).push(d);
  }
  const unique = rows => new Map(rows.map(d => [d.key, d]));
  const marker = 'data-gj-h2f';
  const field = name => 'data-figma-' + name;
  const owns = a => (a[marker] || '').split(',').filter(n => ['key','props','overrides','compose'].includes(n));
  const selector = '[data-gj-component-key],[data-gj-component],[data-gj-h2f],button.gj-m-button,.gj-m-text-button,.gj-m-switch,.gj-m-tag,.gj-m-tabs,.gj-m-tab';
  const json = (a, name, list = false) => {
    const v = JSON.parse(a[name] ?? (list ? '[]' : '{}'));
    if (!v || typeof v !== 'object' || Array.isArray(v) !== list) throw Error(name + ' 格式错误');
    return v;
  };
  // Bare template markup can be promoted only when every axis and override is known.
  function simple(a, tag, text) {
    const classes = new Set((a.class || '').split(/\s+/));
    const has = name => classes.has('gj-m-' + name);
    const disabled = 'disabled' in a || a['aria-disabled'] === 'true' || classes.has('is-disabled');
    const bool = v => String(Boolean(v));
    if (has('switch') && a.role === 'switch') {
      const input = tag === 'input' && a.type === 'checkbox';
      if (!input && !['true','false'].includes(a['aria-checked'])) return;
      return ['switch', { Checked: input ? bool('checked' in a) : a['aria-checked'],
        Disabled: bool(disabled), Size: has('switch-sm') ? 'small' : 'Default' }, {}];
    }
    if (!text || classes.has('is-loading')) return;
    const pick = (prefix, values, fallback) => {
      const matches = values.filter(v => has(prefix + '-' + v.toLowerCase()));
      return matches.length === 1 ? matches[0] : matches.length ? null : fallback;
    };
    if (has('tag')) {
      const small = has('tag-small');
      const color = pick('tag', ['blue','orange','red','grey','yellow','cyan','sky','deepblue','purple','pink','green'], 'blue');
      const style = pick('tag', ['line','filled'], 'Default');
      const shape = has('tag-round') ? 'round' : 'rectangle';
      if (!color || !style || has('tag-icon')) return;
      return ['tag', small ? { Size:'small', Color:color, Style:style, shape } : { icon:'false', color, style, shape },
        { [small ? 'tag#899:0' : 'tag#899:67']: text }];
    }
    const state = disabled ? 'disabled' : classes.has('is-pressed') ? 'pressed' : 'default';
    const size = pick(has('text-button') ? 'text-button' : 'button', ['Small','Medium','Large'], 'Medium');
    if (has('text-button')) return ['text-button', {size, state, icon:'None', Style:has('text-button-blue')?'blue':'grey'}, {'Label#1158:1':text}];
    if (tag === 'button' && has('button') && !has('button-icon-only')) {
      return ['button', {Level:pick('button',['Primary','Secondary','Tertiary','Ghost']), Size:size,
        State:state, Icon:'None', Shape:has('button-pill')?'pill':'regular'}, {'Label#2410:0':text}];
    }
  }

  const has = (a,name)=>(a?.class||'').split(/\s+/).includes('gj-m-'+name);
  const tabTree = a=>has(a,'tabs')||has(a,'tab');
  function tabProjection(a,parts,ctx={}) {
    const compose=reason=>({compose:{component:'tabs',mode:'preserve-dom',sources:[],reason}});
    const bind=(id,axes,overrides)=>{
      const matches=unique((byOwner.get('tabs')||[]).filter(d=>d.setNodeId===id &&
        Object.keys(d.properties||{}).length===Object.keys(axes).length &&
        Object.entries(axes).every(([k,v])=>d.properties?.[k]===v)));
      if(matches.size!==1)return compose('页签变体未唯一登记');
      const d=matches.values().next().value;
      return {key:d.key,props:d.properties,overrides};
    };
    const flat=nodes=>nodes.flatMap(n=>typeof n==='string'?[]:[n,...flat(n.parts||[])]);
    const text=nodes=>nodes.map(n=>typeof n==='string'?n:text(n.parts||[])).join('').trim();
    const info=nodes=>{
      const all=flat(nodes), labels=all.filter(n=>has(n.a,'tab-label'));
      const label=labels.length===1?text(labels[0].parts):all.length===0?text(nodes):'';
      const supported=all.every(n=>['span','div'].includes(n.tag) &&
        ['tab-label','tab-face','tab-dot'].some(k=>has(n.a,k)));
      return {label,dot:all.some(n=>has(n.a,'tab-dot')),valid:!!label&&supported&&
        !all.some(n=>has(n.a,'tab-count')||has(n.a,'tab-badge'))};
    };
    const selected=x=>x['aria-selected']==='true';
    const disabled=x=>'disabled' in x||x['aria-disabled']==='true'||(x.class||'').split(/\s+/).includes('is-disabled');
    if(has(a,'tabs')) {
      const kind=a['data-kind'];
      if(kind!=='segment')return compose('保留页签容器与子项业务内容');
      const kids=parts.filter(n=>typeof n!=='string'), entries=kids.map(n=>info(n.parts||[]));
      const active=kids.filter(n=>selected(n.a));
      if(parts.length!==kids.length||![2,3].includes(kids.length)||active.length!==1||
        !kids.every((n,i)=>has(n.a,'tab')&&['true','false'].includes(n.a['aria-selected'])&&!disabled(n.a)&&entries[i].valid&&!entries[i].dot))
        return compose('分段页签内容或状态未核实');
      return bind('179:1417',{count:String(kids.length),Size:a['data-size']==='large'?'Large':a['data-size']||'medium',
        Selected:['first','second','third'][kids.indexOf(active[0])],style:a['data-shape']||'card'},
        Object.fromEntries(entries.map((v,i)=>[['Tab1#911:298','Tab2#911:305','Tab3#911:312'][i],v.label])));
    }
    if(!has(a,'tab')||!has(ctx.parent,'tabs'))return;
    const kind=ctx.parent['data-kind'], level=ctx.parent['data-level'];
    if(['segment','round','rectangle'].includes(kind))return {};
    const item=info(parts);
    if(!item.valid||!['true','false'].includes(a['aria-selected']))return compose('页签文案或附加内容地址未核实');
    const active=selected(a), off=disabled(a);
    if(kind==='text')return bind('2385:11824',{Level:level,State:off?'Disabled':active?'Selected':'Default'},
       {Label:item.label,ShowBadge:item.dot,ShowCount:false});
    if((kind==='secondary'||kind==='indicator'&&level==='L3')&&!off&&!item.dot)
      return bind('161:7863',{state:active?'selected':'default'},{'Tab#911:282':item.label});
    if(kind==='primary'||kind==='indicator'&&level==='L2')
      return bind('58:682',{Badge:String(item.dot),ActiveLineMode:active?'fixed':'none',Status:off?'disabled':active?'active':'default'},
       {'Text#911:285':item.label});
    return compose('未登记页签文字或状态');
  }
  function project(a, tag, text, slots, parts=[],ctx={}) {
    const explicit = a['data-gj-component-key'], owner = a['data-gj-component'], node = a['data-gj-figma-node'];
    const existing = a[field('key')];
    const supplied = json(a,'data-gj-props');
    if (!explicit && !owner && !existing && tabTree(a)) return tabProjection(a,parts,ctx)||{};
    const auto = simple(a, tag, text);
    if (!explicit && !owner && !auto) return {};
    if (explicit && !/^[0-9a-f]{40}$/.test(explicit)) throw Error('无效组件 Key');
    if (node && !/^\d+:\d+$/.test(node)) throw Error('无效组件节点');
    if ('data-gj-content' in a && Object.keys(json(a,'data-gj-content')).length &&
        !a[field('nodes')] && !a[field('children')] && !a[field('overrides')]) {
      return { compose:{component:owner || (catalog.components[explicit] || []).find(d=>d.kind==='component')?.component || 'custom', mode:'preserve-dom', sources:[], reason:'保留未声明母版内容地址的业务图层'} };
    }
    const family = owner || (!explicit && auto?.[0]);
    const automatic = !explicit && !node && auto && auto[0] === family && !Object.keys(supplied).length;
    const axes = automatic ? auto[1] : supplied;
    const candidates = explicit ? (catalog.components[explicit] || []) : (byOwner.get(family) || []);
    const matches = unique(candidates.filter(d => {
      if (d.kind !== 'component' || (family && d.component !== family)) return false;
      if (explicit) return !node || d.nodeId === node || d.setNodeId === node;
      if (node && d.nodeId === node) return true;
      if (node && d.setNodeId !== node) return false;
      const props = Object.entries(d.properties || {});
      return props.length ? props.every(([k,v]) => axes[k] === v) : !node && candidates.length === 1;
    }));
    if (matches.size !== 1) throw Error('请指定唯一登记的变体 Key ' + (explicit || owner || family));
    const d = matches.values().next().value;
    const props = d.properties || {};
    if (existing && existing !== d.key) throw Error('已有 Figma Key 与图层来源冲突');
    const overrides = Object.create(null);
    if (auto && auto[0] === d.component) {
      for (const [k,v] of Object.entries(auto[2])) {
        if (!Object.keys(supplied).some(n => n === k || n === k.split('#')[0])) overrides[k] = v;
      }
    }
    for (const [k,v] of Object.entries(supplied)) {
      if (Object.hasOwn(props,k)) {
        if (v !== props[k]) throw Error('变体属性冲突 ' + k);
      } else {
        if (!['string','boolean','number'].includes(typeof v)) throw Error('无效覆盖 ' + k);
        overrides[k] = v;
      }
    }
    // data-gj-icon-slot carries the exact property address; never guess it by name.
    const seen = new Set();
    for (const slot of slots) {
      const name = slot['data-gj-icon-slot'];
      const binding = d.defaultInstanceSwaps.find(ref => ref.property === name);
      const src = slot['data-gj-src'] || slot.src || slot.style || '';
      const asset = slot['data-gj-icon'] || src.match(/assets\/icons\/([^'")?#\s]+)/)?.[1];
      const icon = catalog.icons[asset]?.figma?.componentKey;
      if (!binding || !icon || seen.has(name)) throw Error('图标槽位未核实 ' + name);
      seen.add(name);
      if (Object.hasOwn(overrides,name) && overrides[name] !== icon) throw Error('图标覆盖冲突 ' + name);
      if (icon !== binding.libraryComponent?.componentKey) overrides[name] = icon;
    }
    return {key:d.key, props, overrides};
  }
  function resolve(attributes, tag, text, report, slots = [], parts=[],ctx={}) {
    const a = Object.assign(Object.create(null),attributes);
    const owned = owns(a);
    for (const key of owned) delete a[field(key)];
    const result = Object.create(null);
    if (field('compose') in a) return result;
    const declared = 'data-gj-component-key' in a || 'data-gj-component' in a;
    if (!declared && field('key') in a) return result;
    try {
      if (declared && (!a['data-gj-component'] && !a['data-gj-component-key'])) throw Error('缺少组件来源');
      const plan = project(a, tag, text, slots,parts,ctx);
      if (!plan.key && !plan.compose) return result;
      for (const n of ['children','nodes']) if (field(n) in a) json(a,field(n),true);
      for (const [k,v] of Object.entries(plan)) {
        if (field(k) in a) {
          if (k === 'props') {
            const manual = json(a,field(k));
            for (const [name,value] of Object.entries(v))
              if (Object.hasOwn(manual,name) && manual[name] !== value) throw Error('已有变体属性冲突 ' + name);
          }
          if (k === 'overrides') json(a,field(k));
          continue;
        }
        result[k] = typeof v === 'string' ? v : JSON.stringify(v);
      }
    } catch (error) {
      report(error.message);
      if (!(field('key') in a)) result.compose = JSON.stringify({component:a['data-gj-component'] || 'custom', mode:'preserve-dom', sources:[], reason:error.message});
    }
    return result;
  }
  return { resolve, selector, marker, owns, field };
}

// Only delivered HTML gets this observer. It never mutates the original data-gj-* sources.
function install(make) {
  const catalog = document.getElementById('gj-m-layer-catalog');
  if (!catalog || !document.body) return;
  const { resolve, selector, marker, owns, field } = make(JSON.parse(catalog.textContent));
  const problems = new Map();
  const read = el => Object.fromEntries(Array.from(el.attributes,x => [x.name,x.value]));
  const owner = '[data-gj-component],[data-gj-component-key]';
  const partsOf=el=>Array.from(el.childNodes).map(n=>n.nodeType===3?n.textContent.trim():n.nodeType===1?{tag:n.localName,a:read(n),parts:partsOf(n)}:null).filter(Boolean);
  function sync(el) {
    const a = read(el);
    if (!el.matches(selector)) return;
    problems.delete(el);
    if (el.localName === 'input' && el.type === 'checkbox') {
      if (el.checked) a.checked = ''; else delete a.checked;
    }
    const plan = resolve(a, el.localName, el.childElementCount ? '' : el.textContent.trim(),
      message => problems.set(el,message), el.matches(owner) ?
        Array.from(el.querySelectorAll('[data-gj-icon-slot]')).filter(n => n.closest(owner) === el).map(read) : [],partsOf(el),{parent:el.parentElement&&read(el.parentElement)});
    for (const n of owns(a)) if (!(n in plan)) el.removeAttribute(field(n));
    for (const [n,v] of Object.entries(plan)) if (el.getAttribute(field(n)) !== v) el.setAttribute(field(n),v);
    const names = Object.keys(plan).join(',');
    if (!names) el.removeAttribute(marker);
    else if (a[marker] !== names) el.setAttribute(marker,names);
  }
  function refresh(root = document.body) {
    if (root.matches(selector)) sync(root);
    root.querySelectorAll(selector).forEach(sync);
    for (const el of problems.keys()) if (!el.isConnected) problems.delete(el);
    return [...problems.values()];
  }
  refresh();
  new MutationObserver(records => {
    const dirty = new Set();
    for (const r of records) {
      const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
      if (el?.matches(selector)) dirty.add(el);
      const parent = el?.closest(owner);
      const tab=el?.closest('.gj-m-tab'), group=el?.closest('.gj-m-tabs');
      if(tab)dirty.add(tab);if(group){dirty.add(group);group.querySelectorAll('.gj-m-tab').forEach(x=>dirty.add(x));}
      if (parent) dirty.add(parent);
      for (const node of r.addedNodes) if (node.nodeType === 1) {
        if (node.matches(selector)) dirty.add(node);
        node.querySelectorAll(selector).forEach(x => dirty.add(x));
      }
    }
    dirty.forEach(sync);
  }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,
    attributeFilter:['class','aria-checked','checked','disabled','aria-disabled','data-gj-component',
      'data-gj-component-key','data-gj-figma-node','data-gj-props','data-gj-content','data-gj-icon-slot','data-gj-icon','data-gj-src','src','aria-selected','data-kind','data-level','data-size','data-shape']});
  document.addEventListener('change',e => { if (e.target.matches?.(selector)) sync(e.target); },true);
  window.GJLayerExport.syncFigma = refresh;
}

// Do not serialize the document through a DOM: whitespace, scripts and the original layer
// declarations must remain byte-identical. Only edit attributes owned by this writer.
const decode = value => value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(_,name) =>
  name.startsWith('#') ? String.fromCodePoint(parseInt(name.slice(/^#x/i.test(name)?2:1),/^#x/i.test(name)?16:10)) :
    ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\xa0'})[name.toLowerCase()]);
const escape = value => value.replace(/&/g,'&amp;').replace(/'/g,'&#39;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function annotate(html,catalog,check) {
  const {resolve,marker,owns,field} = protocol(catalog);
  const errors = new Set();
  // v2.64 treats the literal key followed immediately by '=' as static-only.
  // In mixed pages preserve script execution using legal whitespace before '='.
  const business = html.replace(/<!-- gj-m-(icons|layers):start -->[\s\S]*?<!-- gj-m-\1:end -->/g,'');
  const dynamic = /<script\b(?![^>]*\btype\s*=\s*["']application\/(?:ld\+)?json)/i.test(business);
  const tags = /<!--[\s\S]*?-->|<(script|style|textarea|title|noscript)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<(\/?[a-z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  const attrs = /\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  const stack = [], edits = [];
  let previous=0;
  for (const token of html.matchAll(tags)) {
    const [raw,,name] = token, at = token.index;
    const parent=stack.at(-1);
    if(parent?.parts) {
      const content=decode(html.slice(previous,at)).trim();
      if(content)parent.parts.push(content);
      if(token[1])parent.parts.push({tag:token[1],a:{},parts:[]});
    }
    previous=at+raw.length;
    if (!name) continue;
    const tag = name.toLowerCase();
    if (tag.startsWith('/')) {
      for (let i=stack.length-1;i>=0;i--) if (stack[i].tag === tag.slice(1)) { stack.length = i; break; }
      continue;
    }
    const frame = {tag, owner:stack.at(-1)?.owner};
    if (!/^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/.test(tag) && !raw.endsWith('/>')) stack.push(frame);
    if (!parent?.parts && !/data-gj-(?:component|h2f|icon-slot)|gj-m-(?:button|switch|tag|text-button|tabs?|tab-face|tab-label)\b/i.test(raw)) continue;
    const a = Object.create(null), spans = [];
    for (const m of raw.matchAll(attrs)) {
      const key = m[1].toLowerCase();
      a[key] = decode(m[2] ?? m[3] ?? m[4] ?? '');
      spans.push([key,m.index,m[0].length]);
    }
    frame.a=a;
    const isTab=/(?:^|\s)gj-m-tabs?(?:\s|$)/.test(a.class||'');
    if (parent?.parts || isTab) {
      frame.parts=[];
      parent?.parts?.push({tag,a,parts:frame.parts});
    }
    if(!isTab&&!/data-gj-(?:component|h2f|icon-slot)|gj-m-(?:button|switch|tag|text-button)\b/i.test(raw))continue;
    if ('data-gj-icon-slot' in a) frame.owner?.slots.push(a);
    const edit = {raw, tag, at, a, spans, slots:[],parts:frame.parts||[],ctx:{parent:parent?.a}};
    if ('data-gj-component' in a || 'data-gj-component-key' in a) frame.owner = edit;
    edits.push(edit);
  }
  let output = '', last = 0;
  for (let {raw,tag,at,a,spans,slots,parts,ctx} of edits) {
    output += html.slice(last,at);
    last = at + raw.length;
    const from = at + raw.length;
    const end = html.indexOf('<',from);
    const text = end >= from && html.slice(end,end+tag.length+2).toLowerCase() === '</'+tag.toLowerCase()
      ? decode(html.slice(from,end)).trim() : '';
    const plan = resolve(a,tag.toLowerCase(),text,s => errors.add(s),slots,parts,ctx);
    const owned = new Set(owns(a).map(field));
    for (const [name,start,len] of spans.reverse()) if (owned.has(name) || name === marker)
      raw = raw.slice(0,start) + raw.slice(start+len);
    if (!Object.keys(plan).length) { output += raw; continue; }
    let extra = ' '+marker+'="'+Object.keys(plan).join(',')+'"';
    for (const [k,v] of Object.entries(plan)) extra += ' '+field(k)+(dynamic && k==='key'?' ':'')+"='"+escape(v)+"'";
    output += raw.replace(/\/?>$/,tail => extra+tail);
  }
  output += html.slice(last);
  if (errors.size) {
    const message = 'Figma 映射待核：'+[...errors].join('；');
    if (check) throw Error(message);
    console.warn(message);
  }
  return output;
}
module.exports = { annotate, runtime: '('+install.toString()+')('+protocol.toString()+');' };
