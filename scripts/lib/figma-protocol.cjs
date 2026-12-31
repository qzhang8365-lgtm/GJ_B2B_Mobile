'use strict';

// This factory runs both in Node (without a DOM or dependencies) and in delivered pages.
// The layer catalog is the only source of keys. Never treat set keys as instances.
function protocol(catalog) {
  const byOwner = new Map(), byNode = new Map();
  for (const defs of Object.values(catalog.components)) for (const d of defs) {
    byNode.set(d.component+'/'+d.nodeId,d);
    if (d.kind !== 'component') continue;
    if (!byOwner.has(d.component)) byOwner.set(d.component, []);
    byOwner.get(d.component).push(d);
  }
  const unique = rows => new Map(rows.map(d => [d.key, d]));
  const marker = 'data-gj-h2f';
  const field = name => 'data-figma-' + name;
  const owns = a => (a[marker] || '').split(',').filter(n => ['key','props','overrides','nodes','compose'].includes(n));
  // Only promote complete, known leaf structures. A native instance replaces its
  // entire subtree. Never flatten links, badges or other nested business content.
  // Root and part ownership is shared by the file writer and the live observer.
  // Composite roots stay editable. Their individual children can still be instances.
  const roots = {...catalog.componentRoots};
  const partsByOwner = {
    input:'input textarea', notice:'notice toast-layer', select:'select picker', datepicker:'datepicker calendar',
    form:'form-item form-label form-card', tag:'corner-tag circle-tag',
    tabs:'tab', 'selection-list':'selection selection-item chip-group chip', filter:'filter-bar filter-item',
    dialog:'dialog dialog-header dialog-footer popup popup-header', card:'card-header card-l2 block-l3', metric:'metric-card metric-tile trend',
    'info-list':'info-item', steps:'step', gridnav:'gridnav-item', 'index-bar':'index-bar-item',
    'file-list':'file-list-item', sidebar:'sidebar-item', swiper:'swiper-indicator swiper-dot',
    listbar:'list list-item', tabbar:'tabbar-item', cascader:'cascader-tab cascader-option',
    checkbox:'checkbox-group', radio:'radio-group', upload:'upload-item', image:'image-viewer image-upload',
    chart:'chart-progress-list chart-radar chart-gauge chart-block chart-legend legend chart-indicator chart-ring chart-cloud chart-rings',
    'ai-chat':'ai-message ai-identity ai-status ai-think ai-input ai-actions ai-preset ai-bubble ai-markdown',
    'stock-concept':'stock-concept-cell', 'biz-220':'todo-item todo-summary todo-summary-item client-labels dynamic-card reach-card task-steps section-title share-sheet share-grid share-channels'
  };
  for (const [owner, names] of Object.entries(partsByOwner))
    for (const name of names.split(' ')) roots['gj-m-'+name] = owner;
  const contextual = ['th','td','h1','h2','h3','p','hr','blockquote','pre','li'];
  const selector = ['[data-gj-component-key]','[data-gj-component]','[data-gj-h2f]','[data-gj-chart]',
    ...Object.keys(roots).map(n => '.' + n), ...contextual.map(n => (['th','td'].includes(n) ? 'table.gj-m-table ' : '.gj-m-markdown ') + n)].join(',');
  const hasClass = (a, name) => (a?.class || '').split(/\s+/).includes(name);
  function familyOf(a,tag,ctx={}) {
    if (hasClass(a,'gj-m-datepicker')) return 'datepicker';
    if (a['data-gj-chart']) return 'chart';
    if (hasClass(ctx.parent,'gj-m-upload-head') && hasClass(a,'gj-m-button-tertiary')) return 'upload';
    for (const name of (a.class || '').split(/\s+/)) if (Object.hasOwn(roots,name)) return roots[name];
    if (['th','td'].includes(tag)) return ctx.table ? 'table' : null;
    if (ctx.markdown && contextual.includes(tag)) return 'markdown';
  }
  const needsTree = (a,tag,ctx) => !!familyOf(a,tag,ctx);
  const bySet = new Map();
  for (const defs of byOwner.values()) for (const d of defs) {
    const id = d.setNodeId || d.nodeId;
    if (!bySet.has(id)) bySet.set(id,[]);
    bySet.get(id).push(d);
  }
  // These addresses describe composition provenance only, never native instances.
  const compositionIds = {
    card:'58:1740','metric-tile':'1930:24637',trend:'210:2923','index-bar':'58:9974',gridnav:'1680:5729',
    tabbar:'58:611',sidebar:'1124:8626',swiper:'58:4247','swiper-indicator':'1680:5056',markdown:'1098:8027',
    'filter-bar':'170:8344','radio-group':'216:5339','checkbox-group':'58:11264',selection:'158:1890',
    'chip-group':'158:2018','dialog-footer':'161:4250','text-button':'1158:2359','form-label':'158:1010',
    'list-item':'58:2006',datepicker:'173:10050',select:'907:3644',input:'155:2373',textarea:'161:4842'
  };
  // A native row brings its own padding, marker and text sizing. Decide once
  // for the whole list so a missing variant cannot shift the next row.
  function rowGroup(parent,parts) {
    const steps=hasClass(parent,'gj-m-steps');
    const row=steps?'gj-m-step':'gj-m-info-item';
    const items=parts.filter(n=>hasClass(n.a,row));
    const count=items.length;
    if (!steps && hasClass(parent,'gj-m-info-list-plain'))
      return {count,reason:'无分隔线信息行使用页面的上下留白与换行规则'};
    const complete=items.every((n,index)=>{
      const a=n.a;
      if (['data-gj-component','data-gj-component-key','data-figma-key','data-figma-compose']
          .some(k=>k in a && !owns(a).includes(k.replace('data-figma-','')))) return false;
      return !!extension(a,n.tag,n.parts,{parent,index,count})?.key;
    });
    return {count,reason:complete?'':steps?'同组步骤缺少完整变体或含复合内容，统一保留标记与时间列':
      '同组包含自定义内容，统一保留标签列、内容宽度和换行'};
  }
  function extension(a,tag,parts,ctx) {
    const owner = familyOf(a,tag,ctx);
    if (!owner) return;
    const has = n => hasClass(a,'gj-m-'+n);
    const flag = n => hasClass(a,'is-'+n);
    const is = (el,n) => hasClass(el?.a,'gj-m-'+n);
    const parent = n => hasClass(ctx.parent,'gj-m-'+n);
    const bool = v => String(!!v);
    const tf = v => v ? 'True' : 'False';
    const disabled = 'disabled' in a || a['aria-disabled']==='true' || flag('disabled');
    const selected = flag('selected') || a['aria-selected']==='true' || a['aria-checked']==='true' || a['aria-pressed']==='true';
    const state = disabled ? 'disabled' : selected ? 'selected' : 'default';
    const [x,y] = parts;
    const label = n => typeof n==='string' ? n : (n?.parts||[]).map(label).join('').trim();

    const plain = parts.length===1 && typeof x==='string';
    const compose = (reason,id) => {
      if (!id && has('tabs')) id=({primary:'58:722',secondary:'161:7882',round:'161:7956',
        rectangle:'161:8141',segment:'179:1417',text:'2385:12137'})[a['data-kind']];
      if (!id && has('info-list')) id=has('info-grid')?'209:1647':'210:2333';
      if (!id && has('steps') && a['data-direction']==='horizontal') id='218:6510';
      if (!id) id=compositionIds[Object.keys(compositionIds).find(has)];
      const source=byNode.get(owner+'/'+id);
      const sources=source?[{component:owner,name:source.name||owner,nodeId:source.nodeId,
        [source.kind==='componentSet'?'componentSetKey':'componentKey']:source.key,role:'composition'}]:[];
      return {compose:{component:owner,mode:'preserve-dom',sources,reason}};
    };
    // Only accept an exact and unique member. An absent override field enables
    // the importer's normal text/image matching. An empty override disables it.
    function bind(id,axes={},overrides) {
      const matches = unique((bySet.get(id)||[]).filter(d => d.component===owner &&
        Object.keys(d.properties||{}).length===Object.keys(axes).length &&
        Object.entries(axes).every(([k,v])=>v!=null && d.properties?.[k]===v)));
      if (matches.size!==1) return compose('未登记唯一变体 '+id,id);
      const d = matches.values().next().value;
      return {key:d.key,props:d.properties||{},...(overrides && {overrides})};
    }
    if (ctx.group?.reason) {
      const id=has('step') ? (ctx.parent['data-direction']==='horizontal'?'58:3236':ctx.parent['data-time']==='true'?'58:3459':'170:7971')
        : parent('info-grid')||parent('info-list-vertical')?'209:1564':'209:1376';
      return compose(ctx.group.reason,id);
    }
    const all = [];
    function visit(nodes) {
      for (const n of nodes) if (n.a) {
        all.push(n);
        if (n.tag!=='svg') visit(n.parts);
      }
    }
    // Never promote wrappers around arbitrary business data or a keyed child.
    if (['card','form-item','steps','table','info-list','sidebar','gridnav','index-bar','file-list','list','upload',
      'tabbar','filter','filter-bar','dialog','dialog-footer','ai-message','ai-bubble','ai-markdown','stock-concept',
      'swiper','swiper-indicator','markdown','checkbox-group','radio-group','selection','chip-group','chart-legend',
      'metric-tile','cascader','todo-summary'].some(has) || a['data-gj-chart'])
      return compose('保留组合布局和业务内容，逐项匹配子组件');
    visit(parts);
    const find = name => all.find(n=>is(n,name));
    const text = parts.map(label).join('').trim();
    if (all.some(n=>['data-gj-component','data-gj-component-key','data-figma-key','data-figma-compose','data-figma-children','data-figma-nodes']
      .some(k=>k in n.a && !owns(n.a).includes(k.replace('data-figma-',''))) ||
      familyOf(n.a,n.tag) && !(has('tabs') && is(n,'tab'))))
      return compose('保留内嵌组件和手写映射');
    if (owner==='upload' && has('button') && parts.length===2 && y==='上传' && !disabled &&
        (x.a?.['data-gj-icon']==='icf_file_upload' || x.a?.style?.includes('/icf_file_upload.svg')))
      return bind('1114:883',{size:has('button-large')?'Large':'Medium'});
    if (has('divider') && (!parts.length || (parts.length===1 && is(x,'divider-title'))))
      return bind('423:3707',{Type:has('divider-vertical')?'vertical':'horizontal',Dashed:bool(has('divider-dashed')),
        Title:bool(x),Position:has('divider-left')?'left':has('divider-right')?'right':'center'});
    if (has('mask') && !parts.length) return bind('161:5659',{Opacity:has('mask-light')?'45':'60'});
    if (has('keyboard-mock') && !parts.length) return bind('313:8541');
    if (has('footer') && (plain || parts.every(n=>is(n,'footer-link')||is(n,'footer-links')||is(n,'footer-text')||is(n,'footer-end-text'))))
      return bind('138:1363',{Class:has('footer-end')?'label':find('footer-links')?'chips-link':find('footer-link')?'links':'content'});
    if (has('corner-tag') && plain) return bind('948:6683',{Size:has('corner-tag-small')?'Small':'Regular',
      color:['red','purple','gold','black'].find(c=>has('corner-tag-'+c))||'blue',Icon:'false'});
    if (has('circle-tag') && plain) return bind('948:6441',{text,state:flag('active')?'active':'Default'});
    if (has('navbar') && parts.length===3 && !x.parts?.length && !parts[2].parts?.length && is(x,'navbar-left') &&
        is(parts[2],'navbar-right') && is(y,'navbar-center') && y.parts.length===1 && is(y.parts[0],'navbar-title') && text)
      return bind('31:696',{Back:'false',BackArrow:'false',Children:'false',Right:'false'},{'text:title':text});
    if (has('form-label') && find('form-label-text') && find('form-desc') &&
        parts.every(n=>is(n,'form-label-text')||is(n,'form-required')||is(n,'form-desc')))
      return bind('158:1010',{Asterisk:bool(find('form-required')),description:'true',Tooltip:'false'});
    if (has('badge') && (has('badge-dot')?!parts.length:plain && /^(\d{1,2}|99\+)$/.test(text)))
      return bind('158:1331',{Type:has('badge-dot')?'Dot':'Number',Size:has('badge-lg')?'Large':'Default',
        Stroke:tf(has('badge-stroke')),width:text.length>1?'Hug':'Fixed',Max:tf(text==='99+')});
    if (has('avatar') && (!parts.length || (parts.length===1 && x.tag==='img')))
      return bind('58:779',{Fill:flag('default')?'default':has('avatar-contain')?'logo':'image',Circle:bool(has('avatar-circle')),
        Size:has('avatar-md')?'36':has('avatar-sm')?'32':'44'});
    if (has('image') && (x?.tag==='img' || flag('error') || flag('loading')) && !text)
      return bind('58:1904',{Ratio:has('image-16x9')?'16:9':has('image-1x1')?'1:1':'4:3',State:flag('error')?'Error':flag('loading')?'Loading':'Default'});
    if (has('fab') && parts.length===1) return bind('1157:5100',{color:has('fab-blue')?'blue':'default',
      direction:{icf_Arrow_up:'to_top',icf_Arrow_down:'to_bottom'}[x.a?.['data-gj-icon'] || x.a?.style?.match(/(icf_[\w-]+)\.svg/)?.[1]]});
    if (has('index-bar-item') && text) return bind('58:9967',{State:flag('active')?'active':'default'});
    if (has('gridnav-item') && parent('gridnav') && ctx.parent['data-columns'] && x?.tag==='img' && parts.length===2) {
      const asset = x.a['data-gj-icon'] || (x.a['data-gj-src']||x.a.src||'').match(/assets\/icons\/([^?#]+)/)?.[1];
      const key = catalog.icons[asset]?.figma?.componentKey;
      const plan = bind('1680:6397',{Size:ctx.parent['data-columns']==='5'?'Small':'Medium',
        State:a['aria-busy']==='true'?'Loading':disabled?'Disabled':a['data-state']==='pressed'?'Pressed':'Default'});
      const d = catalog.components[plan.key]?.find(d=>d.component===owner);
      const slot = d?.defaultInstanceSwaps.find(s=>s.property==='icon#1680:6');
      if (!slot || !key || !label(y)) return compose('宫格图标未登记或标题为空，保留原图');
      plan.overrides = {'text:宫格标题':label(y)};
      if (key!==slot.libraryComponent?.componentKey) plan.overrides[slot.property]=key;
      return plan;
    }
    if (has('sidebar-item') && find('sidebar-item-title')) return bind('196:9221',{active:bool(flag('active')||a['aria-current']==='page'),
      badge:bool(find('sidebar-dot')||find('sidebar-count')),count:bool(find('sidebar-count')),state:flag('pressed')?'pressed':'Default'});
    if (has('list-item') && !all.some(n=>['a','button','input'].includes(n.tag)) && !find('list-item-action') && !find('list-item-prefix') && find('list-item-text'))
      return bind('58:2006',{Title:bool(find('list-item-label')),Description:bool(find('list-item-desc')),Prefix:'false',
        Extra:bool(find('list-item-extra')),Arrow:bool(find('list-item-arrow')),Disabled:bool(disabled)});
    if (has('swiper-dot') && parent('swiper-indicator') && !parts.length)
      return bind('1680:5067',{active:bool(flag('active')),style:parent('swiper-indicator-dark')?'dark':'light'});
    // Keep the released tab guard for both whole groups and individual items.
    if (has('tabs') || (has('tab') && parent('tabs'))) {
      const item=has('tab'), kind=item?ctx.parent['data-kind']:a['data-kind'];
      const valid=(attrs,children)=>{
        if(!['true','false'].includes(attrs['aria-selected']))return false;
        let titles=0;
        const validPart=n=>typeof n==='string' || (['span','div'].includes(n.tag) &&
          (is(n,'tab-face') || is(n,'tab-dot') || (is(n,'tab-label') && ++titles===1 && label(n))) &&
          !is(n,'tab-count') && !is(n,'tab-badge') && n.parts.every(validPart));
        return children.every(validPart) && (titles===1 || children.every(n=>typeof n==='string'));
      };
      if(item && (!valid(a,parts) || (find('tab-dot') &&
          (kind==='secondary'||kind==='indicator'&&ctx.parent['data-level']==='L3'))))
        return compose('页签文案或附加内容地址未核实');
      if(!item && ['round','rectangle','segment'].includes(kind) &&
          (find('tab-dot') || !parts.every(n=>is(n,'tab') && !hasClass(n.a,'is-disabled') && valid(n.a,n.parts))))
        return compose('分组页签内容或状态未核实');
    }
    // The round/rectangle masters have no selected-index axis. Only the
    // first selected state is present in the two/three-item source layouts.
    if (has('tabs') && ['round','rectangle'].includes(a['data-kind'])) {
      const size=a['data-size']||'medium';
      if (![2,3].includes(parts.length) || !['small','medium'].includes(size) ||
          !parts.every((n,i)=>is(n,'tab') && n.a['aria-selected']===bool(i===0) && !('disabled' in n.a) &&
            n.a['aria-disabled']!=='true' && label(n)) || find('tab-dot') || find('tab-badge') || find('tab-count'))
        return compose('按钮式页签无法覆盖当前选中位置、数量或附加内容');
      return bind(a['data-kind']==='round'?'161:7956':'161:8141',{count:String(parts.length),Size:size==='small'?'Small':'Medium'});
    }
    if (has('tabs') && a['data-kind']==='segment' && [2,3].includes(parts.length) && parts.every(n=>is(n,'tab')&&label(n)&&!('disabled' in n.a)&&n.a['aria-disabled']!=='true')) {
      const selected = parts.filter(n=>n.a['aria-selected']==='true');
      if (selected.length===1 && !find('tab-badge')) return bind('179:1417',{count:String(parts.length),
        Size:a['data-size']==='large'?'Large':a['data-size']||'medium',Selected:['first','second','third'][parts.indexOf(selected[0])],
        style:a['data-shape']||'card'},Object.fromEntries(parts.map((n,i)=>[['Tab1#911:298','Tab2#911:305','Tab3#911:312'][i],label(n)])));
    }
    if (has('tabs') && ['primary','secondary','indicator','text'].includes(a['data-kind']))
      return compose('保留页签间距和选择状态，逐个匹配页签项');
    if (has('tab') && parent('tabs') && text && !find('tab-badge')) {
      const kind=ctx.parent['data-kind'], level=ctx.parent['data-level'];
      const tabLabel = label(find('tab-label')) || text;
      if(kind==='text' && !find('tab-count')) return bind('2385:11824',{Level:level,State:disabled?'Disabled':selected?'Selected':'Default'},
        {Label:tabLabel,ShowBadge:!!find('tab-dot'),ShowCount:false});
      if(kind==='text') return compose('页签计数与标题的独立覆盖尚未核实','2385:11824');
      if ((kind==='secondary' || (kind==='indicator' && level==='L3')) && !disabled) return bind('161:7863',{state:selected?'selected':'default'},{'Tab#911:282':tabLabel});
      if (['segment','round','rectangle'].includes(kind)) return {};
      if (kind==='primary' || (kind==='indicator' && level==='L2')) return bind('58:682',{Badge:bool(find('tab-dot')),ActiveLineMode:selected?'fixed':'none',Status:disabled?'disabled':selected?'active':'default'},{'Text#911:285':tabLabel});
    }
    if (has('selection-item') && find('selection-item-text') && !find('selection-item-desc'))
      return bind('58:4766',{Type:'plain',State:state,Align:parent('selection-center')?'center':'left'});
    if (has('chip') && text) return bind('158:1520',{State:state});
    if ((has('cascader-tab')||has('cascader-option')) && text)
      return bind('58:4532',{Level:has('cascader-tab')?'tab':'option',State:selected?'selected':'default'});
    if (has('step') && parent('steps') && ctx.count>1 && find('step-title')) {
      const id=ctx.parent['data-direction']==='horizontal'?'58:3236':ctx.parent['data-time']==='true'?'58:3459':'170:7971';
      return bind(id,{Status:a['data-state'],Description:bool(label(find('step-description'))),
        Section:ctx.index===0?'start':ctx.index===ctx.count-1?'end':'middle'});
    }
    if (has('info-item') && parent('info-list') && parts.length===2 && is(x,'info-label') && is(y,'info-value') &&
        !find('info-tip') && !parent('info-list-compact') && label(y)) {
      const Nodata=bool(label(y)==='--');
      return parent('info-grid')||parent('info-list-vertical')?bind('209:1564',{Nodata}):
        bind('209:1376',{Align:parent('info-list-inline')?'start':'justify',Nodata});
    }
    if (ctx.table && tag==='th' && (plain || find('table-sort') || find('table-tip')))
      return bind('161:4405',{Select:'false',Sort:bool(find('table-sort')),Icon:bool(find('table-tip'))});
    if (ctx.table && tag==='td' && (plain || find('table-lines'))) return bind('161:4459',{Type:plain?'single':'double'});
    if (has('stock-concept-cell') && find('stock-concept-name')) return bind('2380:11219',{Direction:a['data-direction'],Selected:bool(selected)});
    if (has('legend') && text) {
      // The dot member has no colour property or registered inner paint address.
      const ink=(a.style||'').match(/(?:^|;)\s*--gj-m-legend-color\s*:\s*([^;]+)/)?.[1].trim();
      if (ink && !/^var\(\s*--ds-chart-ch01\s*\)$/.test(ink))
        return compose('保留图例指定颜色及其文字，默认成员无法覆盖标记颜色','1892:21392');
      const mark=find('legend-mark') || all.find(n=>hasClass(n.a,'dot'));
      if (mark) return bind('1892:21392',{Style:['line','dotline','dot','stack'].find(s=>hasClass(mark.a,'is-'+s))||'dot'});
    }
    if (has('trend') && text && !flag('empty')) {
      const trend=['rise','decline','flat'].find(flag);
      const asset=all.find(n=>n.tag==='svg')?.a['data-gj-icon'] ||
        {rise:'icf_Arrow_arrow-up-large',decline:'icf_Arrow_arrow-down-large',flat:'icf_Arrow_flat'}[trend];
      const d=bySet.get('210:2923')?.find(d=>d.properties.trend===trend);
      if (!asset || !d?.fixedIconBindings.some(b=>b.layer===asset))
        return compose('母版固定箭头与页面指定图标不同，保留实际 SVG 和文字');
      return bind('210:2923',{trend});
    }
    if (has('metric') && !(flag('rise')&&flag('decline')) && parts.length===2 && find('metric-label') &&
        parts.every(n=>is(n,'metric-label')||is(n,'metric-value')) && label(find('metric-num')) &&
        find('metric-num') && !find('metric-info') && find('metric-value')?.parts.length===(find('metric-unit')?2:1) &&
        !all.some(n=>['a','button'].includes(n.tag)))
      return bind('210:2732',{color:flag('rise')?'red':flag('decline')?'green':'Default',align:has('metric-left')?'left':'center',
        label:is(x,'metric-label')?'top':'bottom'},find('metric-unit')?undefined:{'text:246':label(find('metric-num')),'text:指标':label(find('metric-label')),
        'unit#1871:20':false,'infoicon#214:0':false});
    if (has('loading') && parts.length<=2) return bind('229:3484',{'Property 1':{pull:'Default',release:'Variant4',loading:'Variant2'}[a['data-state']]});
    if (has('skeleton') && !text) return bind('161:7826',{'Property 1':find('skeleton-avatar')?'avatar':find('skeleton-image')?'Image':find('skeleton-text')?'Text':null});
    if (has('tooltip') && find('tooltip-body') && !all.some(n=>['a','button'].includes(n.tag))) return bind('1936:24766');
    if (has('notice') && !has('notice-small') && find('notice-text') && parts.length<=2 && !all.some(n=>['button','a'].includes(n.tag)))
      return bind('170:8272',{Style:{default:'Default',alert:'Alert',message:'Message',warning:'Warning',success:'success'}[a['data-tone']||'default'],
        Icon:tf(hasClass(x?.a,'gj-icon'))});
    if (has('empty') && find('empty-copy') && !all.some(n=>['button','a'].includes(n.tag))) {
      const img=find('empty-image')?.a;
      return bind('161:5439',{Type:img?(img['data-gj-src']||img.src||'').match(/\/(empty|search|network|permission|error)\./)?.[1]:'text',Text:'true',button:'false'});
    }
    if (has('dialog-header')) {
      const glyph=find('dialog-icon'),tone=['Success','Error','Warning'].find(t=>hasClass(glyph?.a,'is-'+t.toLowerCase()));
      return bind('161:4104',{Icon:tf(glyph),Title:tf(find('dialog-title')),Message:tf(find('dialog-message')),Status:tone||'Default'});
    }
    if (has('slider') && tag==='input' && a.type==='range') return bind('1832:49',{Type:parent('slider-step')?'Step':'Continuous',State:disabled?'Disabled':'Default'});
    if (has('stepper') && find('stepper-input')) {
      const input=find('stepper-input');
      const State=disabled||'disabled' in input.a?'disabled':flag('error')||input.a['aria-invalid']==='true'?'error':
        flag('limited')?'limited':input.focused?'active':'default';
      const limit=State==='limited' && all.find(n=>n.a['data-dir'] && 'disabled' in n.a);
      return bind('158:2968',{State,Style:has('stepper-line')?'stroke':'default',Boundary:limit?(limit.a['data-dir']==='1'?'max':'min'):'none'});
    }
    if (has('search') && all.some(n=>n.tag==='input'&&n.a.type==='search') && !find('search-action') && !find('search-area'))
      return bind('158:2572',{SearchButton:'outside',style:has('search-line')?'lined':'Default',
        state:flag('focused')||all.some(n=>n.focused)?'active':'Default',Size:has('search-m')?'M':'L'});
    if (has('file-list-item') && find('file-list-name')) return bind('1807:15986',{Icon:bool(find('file-list-icon')?.parts.some(n=>n.tag==='img')),
      FileInfo:bool(find('file-list-info')?.parts.some(n=>n.tag==='span')),Actions:bool(find('file-list-action'))});
    if (has('upload-item') && find('upload-item-name')) return bind('1114:890',{State:flag('error')?'Error':flag('uploading')?'Uploading':'Default',filesize:bool(find('upload-item-size'))});
    if (has('ai-identity') && find('ai-name')) {
      const role = parent('ai-turn') && hasClass(ctx.parent,'is-user') ? 'User' : text;
      if (['Agent','User'].includes(role)) return bind('955:655',{role});
    }
    if (has('ai-input') && (find('ai-input-field') || find('ai-wave'))) {
      const State=find('ai-wave')?'recording':find('ai-input-status')?'analyzing':flag('expanded')?'full':find('ai-input-mode')?'modal':'Basic';
      return bind('2080:4405',{State});
    }
    if (has('ai-status') && text) return bind('960:626',{'Property 1':a['data-state']==='thinking'?'think_inspector':a['data-state']});
    if (has('ai-think') && plain) return bind('1135:10918');
    if (has('todo-item') && find('todo-title') && !find('todo-tags')) return bind('207:1003',{tags:'false','extra content':bool(find('todo-note'))});
    if (has('todo-summary-item')) return bind('2080:4757',{type:['task','message','chance'].find(k=>hasClass(find('todo-dot')?.a,'is-'+k))});
    if (ctx.markdown && owner==='markdown') {
      if (/^h[123]$/.test(tag) && plain) return bind('1097:17',{Level:tag.toUpperCase()});
      if (tag==='p' && plain && !has('markdown-meta')) return bind('1097:7978');
      if (tag==='hr') return bind('1098:8018');
      if (tag==='li' && plain && ['ul','ol'].includes(ctx.parentTag)) return bind('1135:10146',{Type:ctx.parentTag==='ol'?'Ordered':'Bullet',Level:ctx.depth>1?'2':'1'});
      if (tag==='pre' && x?.tag==='code' && parts.length===1) return bind('1098:11');
      if (tag==='blockquote' && plain) return bind('1098:8');
    }
    return compose('结构或状态无完整对应变体，保留原图层');
  }
  // Verified against 907:3644 (extra frame) and 173:10050 (single date text).
  // Address the actual child so the importer keeps the master's paddings.
  const pickerTargets = {
    '1619:12037':'1619:12039', '1619:12454':'1619:12457', '1619:12041':'1619:12043', '1619:12463':'1619:12466',
    '1619:12045':'1619:12047', '1619:12472':'1619:12475', '1619:12049':'1619:12051', '1619:12481':'1619:12484',
    '1619:12053':'1619:12055', '1619:12490':'1619:12493', '1619:12057':'1619:12059', '1619:12499':'1619:12502',
    '1619:12061':'1619:12063', '1619:12508':'1619:12511', '1619:12065':'1619:12067', '1619:12517':'1619:12520',
    '173:10049':'173:10037', '1619:12241':'1619:12243', '173:10062':'173:10063', '1619:12250':'1619:12252',
    '275:3203':'275:3204', '1619:12259':'1619:12261', '275:3212':'275:3213', '1619:12268':'1619:12270',
    '1756:391':'1756:393', '1756:394':'1756:396', '1756:409':'1756:411', '1756:412':'1756:414',
    '1756:427':'1756:429', '1756:430':'1756:432', '1756:445':'1756:447', '1756:448':'1756:450',
    '1756:463':'1756:465', '1756:466':'1756:468', '1756:481':'1756:483', '1756:484':'1756:486',
    '1756:499':'1756:501', '1756:502':'1756:504', '1756:517':'1756:519', '1756:520':'1756:522',
    '1773:555':'1773:557', '1773:558':'1773:560', '1773:573':'1773:575', '1773:576':'1773:578',
    '1773:591':'1773:593', '1773:594':'1773:596', '1773:609':'1773:611', '1773:612':'1773:614'
  };
  function leaf(a,tag,parts) {
    const has = name => hasClass(a,'gj-m-'+name);
    const is = (n,name) => hasClass(n?.a,'gj-m-'+name);
    const literal = n => n?.parts?.length === 1 && typeof n.parts[0] === 'string' ? n.parts[0] : '';
    const bool = x => String(Boolean(x));
    const asset = n => n?.a?.['data-gj-icon'] || (n?.a?.style || '').match(/assets\/icons\/[^'")?#\s]*\/(icf_[^/'")?#\s]+)\.svg/)?.[1];
    const graphic = n => hasClass(n?.a,'gj-icon') && (!n.parts.length || (n.parts.length===1 && n.parts[0].tag==='svg'));
    const icon = n => graphic(n) && catalog.icons[asset(n)]?.figma?.componentKey;
    const swap = (n,name) => ({'data-gj-icon':asset(n),'data-gj-icon-slot':name});
    const [x,y,z] = parts;
    const count = parts.length;
    const protectedChild = n => n.a && (['data-figma-key','data-figma-compose','data-gj-component','data-gj-component-key']
      .some(k => k in n.a && !owns(n.a).includes(k.replace('data-figma-',''))) || n.parts.some(protectedChild));
    if (!count || !['input','textarea','select','checkbox','radio','filter-item','form-label','tabbar-item',
      'card-header','tag','button','text-button','navbar'].some(has) || parts.some(protectedChild)) return;
    if (has('input') || has('textarea')) {
      const multi = has('textarea'), name = multi ? 'textarea' : 'input';
      if (tag!=='label' || x?.tag!==name || (!multi && !['text','tel','email','url'].includes(x.a.type || 'text'))) return;
      const counted = multi && count===2 && is(y,'textarea-count');
      const clear = !multi && count===2 && is(y,'input-clear') && y.parts.length===1 && graphic(y.parts[0]);
      if (count!==(counted||clear?2:1) || hasClass(a,'is-error') || hasClass(a,'is-over') ||
          a['aria-invalid']==='true' || x.a['aria-invalid']==='true') return;
      const value = x.value ?? x.a.value ?? '';
      const disabled = 'disabled' in x.a || hasClass(a,'is-disabled') || a['aria-disabled']==='true';
      const state = disabled ? 'disabled' : x.focused || hasClass(a,'is-focused') ? 'typing' : value ? 'filled' : 'default';
      const style = has(name+'-line') ? 'stroke' : 'default';
      const Size = has(name+'-m') ? 'M' : 'L';
      const overrides = {[multi?'Placeholder#904:256':'Placeholder#904:247']:value || x.a.placeholder || ''};
      if (counted) {
        const label = literal(y), limit = x.a['data-max'] || x.a.maxlength;
        if (!/^\d+\s*\/\s*\d+$/.test(label) || (limit && label.split('/')[1].trim()!==limit)) return;
        overrides['Character count#1732:46'] = label;
      }
      return ['input',multi ? {state,textlimited:bool(counted),style,Size} : {State:state,Style:style,Size},
        overrides,multi?'161:4842':'155:2373'];
    }
    if (has('select') && tag==='button') {
      const date = has('datepicker'), value = date || count===3 ? y : x;
      if (!is(value,'select-value') || !literal(value) || is(value,'datepicker-range')) return;
      const filled = !hasClass(value.a,'is-placeholder');
      const active = a['aria-expanded']==='true' || hasClass(a,'is-active');
      const State = 'disabled' in a || a['aria-disabled']==='true' || hasClass(a,'is-disabled') ? 'disabled'
        : a['aria-invalid']==='true' || hasClass(a,'is-error') ? 'error' : active ? 'active' : 'default';
      const axes = {State, Size:has('select-m')?'M':'L', Style:has('select-line')?'stroke':'default'};
      if (date) {
        if (count!==2 || !graphic(x) || asset(x)!=='icf_system_calendar') return;
        return ['datepicker',{...axes,Type:'single',Filled:bool(filled)}, {},'173:10050',[],
          {kind:'text',characters:literal(value)}];
      }
      // The error variant includes a separate message which is not inside this button.
      const arrow = parts.at(-1), prefix = count===3;
      if (State==='error' || !(count===2 || (prefix && icon(x))) || !is(arrow,'select-arrow') ||
          arrow.parts.length!==1 || !graphic(arrow.parts[0])) return;
      const arrowAsset = asset(arrow.parts[0]);
      if (arrowAsset && !['icf_Arrow_down','icf_Arrow_up'].includes(arrowAsset)) return;
      if (State==='default' && filled) axes.State='filled';
      return ['select',axes,{'Text#1619:107':literal(value),'Show Icon#1744:0':prefix},'907:3644',
        prefix ? [swap(x,'Icon#1619:116')] : [],{kind:'visibility',visible:true}];
    }
    if (has('radio') || has('checkbox')) {
      const box = has('checkbox'), type = box ? 'checkbox' : 'radio';
      if (tag !== 'label' || x?.tag !== 'input' || x.a.type !== type || !is(y,type+'-icon') || y.parts.length ||
          !(count === 2 || (count === 3 && is(z,type+'-label') && literal(z)))) return;
      const axes = {Checked:bool('checked' in x.a || hasClass(a,'is-checked')), Disabled:bool('disabled' in x.a || hasClass(a,'is-disabled'))};
      if (box) axes.Indeterminate = bool(x.indeterminate || hasClass(a,'is-indeterminate'));
      return [type,axes,z ? {[box?'text:选择项':'text:单选项']:literal(z)} : {},
        box ? (z?'58:11128':'58:11096') : (z?'216:5194':'216:5181')];
    }
    if (has('filter-item') && !has('filter-item-icon') && !has('filter-more') && count === 2 &&
        is(x,'filter-item-text') && literal(x) && graphic(y) &&
        (!asset(y) || asset(y)===(a['aria-expanded']==='true'?'icf_Arrow_up':'icf_Arrow_down'))) {
      return ['filter',{Type:'arrow',State:a['aria-expanded']==='true'?'open':hasClass(a,'is-active')?'selected':'default',more:'false'},
        {'text:text':literal(x)},'170:8300'];
    }
    if (has('form-label') && is(x,'form-label-text') && literal(x) &&
        (count===1 || (count===2 && is(y,'form-required') && literal(y)==='*'))) {
      return ['form',{Asterisk:bool(y),description:'false',Tooltip:'false'},{'Label#904:229':literal(x)},'158:1010'];
    }
    if (has('tabbar-item') && count===2 && is(x,'tabbar-icon') && is(y,'tabbar-label') && literal(y) && x.parts.length===2) {
      const active = hasClass(a,'is-active') || a['aria-current']==='page';
      const [normal,on] = x.parts;
      if (!hasClass(normal?.a,'gj-icon-default') || !hasClass(on?.a,'gj-icon-active') || !icon(normal) || !icon(on)) return;
      return ['tabbar',{Active:bool(active),Icon:'true',Badge:'false',Title:'true'},{'Text#1114:0':literal(y)},'58:564',
        [active ? swap(on,'TabBarIcon_active#1595:94') : swap(normal,'TabBarIcon#93:0')]];
    }
    if (has('tag') && has('tag-icon') && has('tag-filled') && !has('tag-small') && count===2 && icon(x) && typeof y==='string') {
      const plan=simple({...a,class:a.class.split(/\s+/).filter(c=>c!=='gj-m-tag-icon').join(' ')},tag,y);
      if (plan) return ['tag',{...plan[1],icon:'true'},plan[2],'948:6484',[swap(x,'Instance#1595:5')]];
    }
    if (has('button-icon-only') && has('button') && count===1 && icon(x)) {
      const plan=simple({...a,class:a.class.replace(/\bgj-m-button-icon-only\b/g,'')},tag,'icon');
      if (plan) return ['button',{...plan[1],Icon:'Icon_Only'},{},'161:6274',[swap(x,'ButtonIcon#87:0')]];
    }
    if (has('card-header')) {
      if (!has('card-header-h2') && count===2 && is(x,'card-icon') && icon(x) && is(y,'card-title') && literal(y))
        return ['card',{Icon:'true',Action:'none'},{'Cardtitle#1892:43':literal(y)},'58:1722',[swap(x,'CardHeaderIcon#102:0')]];
      const h2 = has('card-header-h2'), bar = is(x,'card-bar'), title = bar ? y : x;
      if (count !== (bar?2:1) || (bar && (!h2 || x.parts.length)) || !is(title,'card-title') || !literal(title)) return;
      return ['card',h2 ? {Bar:bool(bar),Action:'none'} : {Icon:'false',Action:'none'},
        {[h2?'Text#1892:56':'Cardtitle#1892:43']:literal(title)},h2?'1862:18534':'58:1722'];
    }
    if (has('navbar') && count===3 && is(x,'navbar-left') && is(y,'navbar-center') && is(z,'navbar-right') &&
        x.parts.length===1 && is(x.parts[0],'navbar-back') && x.parts[0].parts.length===1 &&
        graphic(x.parts[0].parts[0]) && asset(x.parts[0].parts[0])==='icf_Arrow_left' && y.parts.length===1 && is(y.parts[0],'navbar-title') &&
        literal(y.parts[0]) && z.parts.length<=1) {
      const action = z.parts[0];
      if (action && (!is(action,'navbar-action') || action.parts.length!==1 || !icon(action.parts[0]))) return;
      const overrides = {'text:title':literal(y.parts[0])};
      // 31:785 contains both search-icon and more-icon. One action uses the latter.
      if (action) overrides['visible:search-icon'] = false;
      return ['navbar',{Back:'false',BackArrow:'true',Children:'false',Right:bool(action)},overrides,'31:696',
        action ? [swap(action.parts[0],'NavMoreIcon#111:34')] : []];
    }
    if (count===2 && (has('text-button') || has('button')) && !has('button-icon-only')) {
      const left = !!icon(x), glyph = left ? x : y, content = left ? y : x;
      const label = content?.tag==='span' && !content.a.class ? literal(content) : content;
      if (!icon(glyph) || typeof label !== 'string') return;
      const plan = simple(a,tag,label);
      if (!plan || !['button','text-button'].includes(plan[0])) return;
      const regular = plan[0]==='button';
      plan[1][regular?'Icon':'icon'] = left ? 'Left_Icon' : 'Right_Icon';
      return [...plan,undefined,[swap(glyph,regular?'ButtonIcon#87:0':'ButtonIcon#1158:0')]];
    }
  }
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
  function project(a, tag, text, slots, parts, ctx) {
    const explicit = a['data-gj-component-key'], owner = a['data-gj-component'], node = a['data-gj-figma-node'];
    const existing = a[field('key')];
    const supplied = json(a,'data-gj-props');
    const eligible = !explicit && !owner && !node && !Object.keys(supplied).length &&
      !['overrides','props','nodes','children'].some(k => field(k) in a) && parts;
    if (eligible && hasClass(ctx.parent,'gj-m-upload-head') && hasClass(a,'gj-m-button-tertiary'))
      return extension(a,tag,parts,ctx);
    const auto = simple(a,tag,text) || (eligible && leaf(a,tag,parts));
    if (auto?.[4]) slots = auto[4];
    if (!explicit && !owner && !auto) {
      if (eligible) return extension(a,tag,parts,ctx) || {};
      if (hasClass(a,'gj-m-select') && !['overrides','props','nodes','children'].some(k=>field(k) in a)) {
        return {compose:{component:hasClass(a,'gj-m-datepicker')?'datepicker':'select',mode:'preserve-dom',
          sources:[],reason:'选择器结构未核实，保留原有图标与业务内容'}};
      }
      return {};
    }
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
      if (automatic && auto[3] && d.setNodeId !== auto[3]) return false;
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
    if (automatic && auto[5]) {
      const targetNodeId = pickerTargets[d.nodeId];
      if (!targetNodeId) throw Error('选择器内部节点未核实 ' + d.nodeId);
      return {key:d.key, props, overrides, nodes:[{...auto[5],targetNodeId}]};
    }
    if (explicit && !Object.keys(overrides).length && !slots.length && !a[field('nodes')] && !a[field('children')])
      return {key:d.key,props};
    return {key:d.key, props, overrides};
  }
  function resolve(attributes, tag, text, report, slots = [], parts, ctx={}) {
    const a = Object.assign(Object.create(null),attributes);
    const owned = owns(a);
    for (const key of owned) delete a[field(key)];
    const result = Object.create(null);
    if (field('compose') in a) return result;
    const declared = 'data-gj-component-key' in a || 'data-gj-component' in a;
    if (!declared && field('key') in a) return result;
    try {
      if (declared && (!a['data-gj-component'] && !a['data-gj-component-key'])) throw Error('缺少组件来源');
      const plan = project(a, tag, text, slots, parts, ctx);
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
  return { resolve, selector, marker, owns, field, needsTree, rowGroup };
}

// Only delivered HTML gets this observer. It never mutates the original data-gj-* sources.
function install(make,stylePlan) {
  const catalog = document.getElementById('gj-m-layer-catalog');
  if (!catalog || !document.body) return;
  const { resolve, selector:components, marker, owns, field, needsTree, rowGroup } = make(JSON.parse(catalog.textContent));
  const selector=components+', [data-figma-key], [data-gj-style-target], [data-figma-style-overrides]';
  function syncStyle(el) {
    const name='data-figma-style-overrides';
    try {
      const value=stylePlan(read(el),'mobile',JSON.parse(el.getAttribute(name)||'{}').css || []);
      if(value===null) el.removeAttribute(name);
      else if(el.getAttribute(name)!==value) el.setAttribute(name,value);
    } catch(error) { el.removeAttribute(name); problems.set(el,error.message); }
  }
  const problems = new Map();
  const read = el => Object.fromEntries(Array.from(el.attributes,x => [x.name,x.value]));
  const owner = '[data-gj-component],[data-gj-component-key]';
  function partsOf(el) {
    return Array.from(el.childNodes).map(n => {
      if (n.nodeType === 3) return n.textContent.trim();
      if (n.nodeType !== 1) return null;
      const a = read(n);
      if (n.localName === 'textarea' || n.localName === 'input') {
        if (n.matches(':disabled')) a.disabled = '';
        if (n.localName==='textarea' || ['text','tel','email','url','search'].includes(n.type)) {
          return {tag:n.localName,a,parts:[],value:n.value,focused:n.matches(':focus')};
        }
        if (n.checked) a.checked = ''; else delete a.checked;
      }
      return {tag:n.localName, a, indeterminate:n.indeterminate, parts:n.localName==='svg'?[]:partsOf(n)};
    }).filter(Boolean);
  }
  function sync(el,groups=new Map()) {
    const a = read(el);
    if (!el.matches(selector)) return;
    problems.delete(el);
    if (!el.matches(components)) return syncStyle(el);
    if (el.localName === 'input' && el.type === 'checkbox') {
      if (el.checked) a.checked = ''; else delete a.checked;
    }
    const parent = el.parentElement;
    const ctx = {parent:parent && read(parent),parentTag:parent?.localName};
    if (el.matches('th,td')) ctx.table=!!el.closest('table')?.matches('.gj-m-table');
    if (el.matches('h1,h2,h3,p,li,hr,blockquote,pre')) {
      ctx.markdown=!!el.closest('.gj-m-markdown');
      for(let p=parent;ctx.markdown && p && !p.matches('.gj-m-markdown');p=p.parentElement)
        if (p.matches('ul,ol')) ctx.depth=(ctx.depth||0)+1;
    }
    if (el.matches('.gj-m-steps > .gj-m-step,.gj-m-info-list > .gj-m-info-item')) {
      if (!groups.has(parent)) {
        const group=rowGroup(ctx.parent,partsOf(parent));
        group.index=new Map([...parent.children].filter(n=>n.matches(parent.matches('.gj-m-steps')?'.gj-m-step':'.gj-m-info-item')).map((n,i)=>[n,i]));
        groups.set(parent,group);
      }
      ctx.group=groups.get(parent);
      ctx.index=ctx.group.index.get(el);
      ctx.count=ctx.group.count;
    }
    const plan = resolve(a, el.localName, el.childElementCount ? '' : el.textContent.trim(),
      message => problems.set(el,message), el.matches(owner) ?
        Array.from(el.querySelectorAll('[data-gj-icon-slot]')).filter(n => n.closest(owner) === el).map(read) : [], needsTree(a,el.localName,ctx) ? partsOf(el) : undefined,ctx);
    for (const n of owns(a)) if (!(n in plan)) el.removeAttribute(field(n));
    for (const [n,v] of Object.entries(plan)) if (el.getAttribute(field(n)) !== v) el.setAttribute(field(n),v);
    const names = Object.keys(plan).join(',');
    if (!names) el.removeAttribute(marker);
    else if (a[marker] !== names) el.setAttribute(marker,names);
    syncStyle(el);
  }
  function refresh(root = document.body) {
    const groups=new Map();
    if (root.matches(selector)) sync(root,groups);
    root.querySelectorAll(selector).forEach(el=>sync(el,groups));
    for (const el of problems.keys()) if (!el.isConnected) problems.delete(el);
    return [...problems.values()];
  }
  refresh();
  new MutationObserver(records => {
    const dirty = new Set(), lists=new Set();
    for (const r of records) {
      const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
      if (el?.matches(selector)) dirty.add(el);
      const list=el?.closest('.gj-m-steps,.gj-m-info-list');
      if (list) lists.add(list);
      for(let p=el?.parentElement;p;p=p.parentElement) if(p.matches(selector)) dirty.add(p);
      if (el?.matches('.gj-m-steps') || (r.type==='attributes' && el))
        el.querySelectorAll(selector).forEach(n=>dirty.add(n));
      for (const node of r.addedNodes) if (node.nodeType === 1) {
        if (node.matches(selector)) dirty.add(node);
        node.querySelectorAll(selector).forEach(x => dirty.add(x));
      }
    }
    for (const list of lists) for (const row of list.children)
      if (row.matches('.gj-m-step,.gj-m-info-item')) dirty.add(row);
    const groups=new Map();
    dirty.forEach(el=>sync(el,groups));
  }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,
    attributeFilter:['style','data-gj-style-fields','data-gj-style-target','data-figma-variables','data-figma-text-style-key','data-kind','data-level','data-state','data-tone','data-size','data-shape','data-direction','data-time','data-columns','aria-selected','aria-busy','aria-pressed','class','type','value','placeholder','maxlength','data-max','aria-current','aria-expanded','aria-invalid','aria-checked','checked','disabled','aria-disabled','data-gj-component',
      'data-gj-component-key','data-gj-figma-node','data-gj-props','data-gj-content','data-gj-icon-slot','data-gj-icon','data-gj-src','src']});
  for (const event of ['input','focusin','focusout']) document.addEventListener(event,e => {
    const control = e.target.closest?.('label.gj-m-input,label.gj-m-textarea,.gj-m-search,.gj-m-stepper');
    if (control) sync(control);
  },true);
  document.addEventListener('change',e => {
    const control = e.target.closest?.(selector);
    if (control) sync(control);
    if (e.target.type === 'radio') document.querySelectorAll('.gj-m-radio').forEach(el=>sync(el)); },true);
  window.GJLayerExport.syncFigma = refresh;
}

// Do not serialize the document through a DOM: whitespace, scripts and the original layer
// declarations must remain byte-identical. Only edit attributes owned by this writer.
const decode = value => value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(_,name) =>
  name.startsWith('#') ? String.fromCodePoint(parseInt(name.slice(/^#x/i.test(name)?2:1),/^#x/i.test(name)?16:10)) :
    ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\xa0'})[name.toLowerCase()]);
const escape = value => value.replace(/&/g,'&amp;').replace(/'/g,'&#39;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function annotate(html,catalog,check) {
  const {resolve,marker,owns,field,needsTree,rowGroup} = protocol(catalog);
  const errors = new Set();
  // v2.64 treats the literal key followed immediately by '=' as static-only.
  // In mixed pages preserve script execution using legal whitespace before '='.
  const business = html.replace(/<!-- gj-m-(icons|layers):start -->[\s\S]*?<!-- gj-m-\1:end -->/g,'');
  const dynamic = /<script\b(?![^>]*\btype\s*=\s*["']application\/(?:ld\+)?json)/i.test(business);
  const tags = /<!--[\s\S]*?-->|<(script|style|textarea|title|noscript)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<(\/?[a-z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  const attrs = /\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  const stack = [], edits = [];
  let previous = 0;
  for (const token of html.matchAll(tags)) {
    const [raw,,name] = token, at = token.index;
    const parent = stack.at(-1);
    if (parent?.parts) {
      const content = decode(html.slice(previous,at)).trim();
      if (content) parent.parts.push(content);
      // Keep textarea content opaque to the tag scanner, including literal HTML.
      if (token[1]?.toLowerCase()==='textarea') {
        const open = raw.match(/^<textarea\b(?:[^>"']|"[^"]*"|'[^']*')*>/i)[0];
        const a = Object.create(null);
        for (const m of open.matchAll(attrs)) a[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? '');
        const value = decode(raw.slice(open.length).replace(/<\/textarea\s*>$/i,'').replace(/^\r?\n/,''));
        parent.parts.push({tag:'textarea',a,parts:[],value});
      } else if (token[1]) parent.parts.push({tag:token[1],a:{},parts:[]});
    }
    previous = at + raw.length;
    if (!name) continue;
    const tag = name.toLowerCase();
    if (tag.startsWith('/')) {
      for (let i=stack.length-1;i>=0;i--) if (stack[i].tag === tag.slice(1)) { stack.length = i; break; }
      continue;
    }
    const ctx = {parent:parent?.a,parentTag:parent?.tag,table:parent?.table,markdown:parent?.markdown,depth:parent?.depth};
    const frame = {tag, owner:parent?.owner,table:tag!=='table' && ctx.table,markdown:ctx.markdown,
      depth:(ctx.depth||0)+Number(tag==='ul'||tag==='ol')};
    if (!/^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/.test(tag) && !raw.endsWith('/>')) stack.push(frame);
    if (!parent?.parts && !/data-gj-(?:component|h2f|icon-slot|chart)|gj-m-/i.test(raw)) continue;
    const a = Object.create(null), spans = [];
    for (const m of raw.matchAll(attrs)) {
      const key = m[1].toLowerCase();
      a[key] = decode(m[2] ?? m[3] ?? m[4] ?? '');
      spans.push([key,m.index,m[0].length]);
    }
    frame.a=a;
    const classes = (a.class||'').split(/\s+/);
    if (tag==='table') frame.table=classes.includes('gj-m-table');
    if (classes.includes('gj-m-markdown')) { frame.markdown=true; frame.depth=0; }
    if (parent?.parts && ((classes.includes('gj-m-step') && parent.a?.class?.split(/\s+/).includes('gj-m-steps')) ||
        (classes.includes('gj-m-info-item') && parent.a?.class?.split(/\s+/).includes('gj-m-info-list')))) {
      ctx.index=parent.rows||0;
      parent.rows=ctx.index+1;
      // Resolve after scanning the closing tag, when all siblings are known.
      Object.defineProperty(ctx,'group',{get:()=>parent.group??=rowGroup(parent.a,parent.parts)});
      Object.defineProperty(ctx,'count',{get:()=>parent.rows});
    }
    const structure=needsTree(a,tag,ctx);
    if (parent?.parts || structure) {
      if (tag !== 'svg') frame.parts = [];
      parent?.parts?.push({tag,a,parts:frame.parts || []});
    }
    if (!structure && !/data-gj-(?:component|h2f|icon-slot)|gj-m-(?:switch|tag)\b/i.test(raw)) continue;
    if ('data-gj-icon-slot' in a) frame.owner?.slots.push(a);
    const edit = {raw, tag, at, a, spans, ctx, parts:frame.parts, slots:[]};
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
  return styles.writeStyles(output,'mobile',null,false,true);
}
const styles=require('./figma-style.cjs');
module.exports = { annotate, runtime: '('+install.toString()+')('+protocol.toString()+','+styles.plan.toString()+');' };
