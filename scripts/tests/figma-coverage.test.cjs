'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {audit}=require('../figma-coverage.cjs');
const {buildCatalog,embed}=require('../lib/layer-catalog.cjs');
const {annotate}=require('../lib/figma-protocol.cjs');
const catalog=buildCatalog();
const apply=s=>annotate(s,catalog,true);
const markup=id=>require('../../references/components/'+id+'/mapping.json').markup;
const keys=s=>Array.from(s.matchAll(/ data-figma-key\s*=\s*'([a-f0-9]{40})'/g),m=>m[1]);
const definitions=s=>keys(s).map(k=>catalog.components[k].find(d=>d.kind==='component'));
test('全库模板复跑无漂移，所有非图标分类均有本类实例，保留结构与片段分开统计',()=>{
  const result=audit();
  assert.deepEqual(result.problems,[]);
  assert.equal(result.families,require('../../references/components/inventory.json').components.length);
  // Per-family floors keep new matches elsewhere from masking a regression.
  const minimum={
    button:19,'text-button':7,'floating-button':1,divider:5,tag:19,footer:4,'index-bar':1,gridnav:2,
    navbar:4,tabbar:2,tabs:10,sidebar:1,listbar:5,swiper:1,input:7,tooltip:1,keyboard:2,searchbar:5,
    select:4,'selection-list':3,switch:4,radio:3,checkbox:6,stepper:1,datepicker:2,filter:4,cascader:1,
    image:4,upload:3,'file-list':2,markdown:1,form:11,slider:3,dialog:3,notice:4,empty:4,badge:6,
    skeleton:3,loading:2,mask:2,steps:4,avatar:4,metric:8,table:2,'info-list':3,card:12,chart:9,
    'stock-concept':1,'ai-chat':11,'biz-220':2
  };
  for (const [id,count] of Object.entries(minimum)) {
    const row=result.rows.find(r=>r.id===id);
    assert.ok(row.examples.filter(e=>e.mode==='member').length>=count,id);
  }
  // Both plain-list templates have 4px row spacing. Native info rows use 12px.
  const info = result.rows.find(r=>r.id==='info-list').examples;
  assert.equal(info.find(e=>e.name==='inlinePlain').mode,'children');
  assert.equal(info.find(e=>e.name==='list').mode,'compose');
  assert.ok(result.rows.find(r=>r.id==='icon').registeredIconKeys>0);
});
test('组合不吞子件，表格、Markdown 规则不污染普通业务节点',()=>{
  const plain='<h1>标题</h1><table><tr><td>内容</td></tr></table>';
  assert.equal(apply(plain),plain);
  const content='<section class="gj-m-card"><table class="gj-m-table"><tr><th>客户</th><td>名字</td><td><button class="gj-m-button gj-m-button-primary">操作</button></td></tr></table></section>';
  const out=apply(content);
  assert.deepEqual(definitions(out).map(d=>d.setNodeId),['161:4405','161:4459','161:6274']);
  assert.match(out,/^<section [^>]*data-figma-compose/);
  assert.equal(apply(out),out);
  const manual='<div class="gj-m-info-item"><dt class="gj-m-info-label">A</dt><dd class="gj-m-info-value" data-figma-key="'+keys(out)[0]+'">B</dd></div>';
  assert.deepEqual(keys(apply('<dl class="gj-m-info-list">'+manual+'</dl>')),[]);
  assert.match(apply('<dl class="gj-m-info-list">'+manual+'</dl>'),/data-figma-key="/);
});
test('无手写覆盖时保留插件的文字匹配，未登记宫格图标不得被换成默认图',()=>{
  const out=apply(markup('footer').content);
  assert.equal(definitions(out)[0].component,'footer');
  assert.ok(!out.includes('data-figma-overrides'));
  const raw='<nav data-columns="4" class="gj-m-gridnav"><button class="gj-m-gridnav-item"><img src="custom.png"><span>资料</span></button></nav>';
  assert.equal(keys(apply(raw)).length,0);
  assert.match(apply(raw.replace('custom.png','assets/icons/glassicon/png/investmentManage.png')),/text:宫格标题":"资料/);
});
test('从原始模板生成的静态 Key 和页面运行后的 Key 一致，动态节点按父级与兄弟状态重算',async()=>{
  const chosen={tabs:'secondary',listbar:'info',input:'default',datepicker:'single',metric:'stat',chart:'legend',steps:'horizontal',footer:'content',skeleton:'lines',loading:'loading',card:'basic',notice:'message','biz-220':'todoItemNote',form:'input',filter:'bar'};
  // Supply the local avatar so its intentional onerror fallback isn't triggered offline.
  const avatar='data:image/svg+xml;base64,'+require('node:fs').readFileSync(require.resolve('../../assets/images/avatar/person-1.svg')).toString('base64');
  const cases=require('../../references/components/inventory.json').components.filter(x=>x.id!=='icon').map(({id})=>{
    const m=markup(id),raw=m[chosen[id]||Object.keys(m)[0]];
    const output=apply(raw);
    assert.ok(definitions(output).some(d=>d.component===id),id);
    return {id,raw:raw.replace('{ROOT}assets/images/avatar/person-1.svg',avatar),expected:keys(output)};
  });
  const b=await require('playwright').chromium.launch();
  try {
    const p=await b.newPage({offline:true});
    const html=embed('<html><body>'+cases.map(c=>'<section data-case="'+c.id+'">'+c.raw+'</section>').join('')+markup('tabs').segment+'</body></html>');
    await p.setContent(html);
    const actual=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-case]')].map(el=>
      [el.dataset.case,[...el.querySelectorAll('[data-figma-key]')].map(n=>n.dataset.figmaKey)])));
    for (const c of cases) assert.deepEqual(actual[c.id],c.expected,c.id);
    const states=await p.evaluate(async()=>{
      const tabs=document.querySelector('.gj-m-tabs[data-kind=segment]');
      const steps=document.querySelector('.gj-m-steps');
      steps.append(steps.firstElementChild.cloneNode(true));
      tabs.children[0].setAttribute('aria-selected','false');
      tabs.children[1].setAttribute('aria-selected','true');
      const grid=document.querySelector('.gj-m-gridnav');
      grid.dataset.columns='5';
      await new Promise(resolve=>setTimeout(resolve,0));
      const props=el=>JSON.parse(el.dataset.figmaProps);
      return [props(tabs).Selected,props(steps.lastElementChild).Section,props(steps.lastElementChild.previousElementSibling).Section,
        props(grid.firstElementChild).Size,window.GJLayerExport.syncFigma()];
    });
    assert.deepEqual(states,['second','end','middle','Small',[]]);
  } finally { await b.close(); }
});

test('不把未支持的页签状态或固定箭头写成其他变体',()=>{
  const round=markup('tabs').roundMedium;
  assert.equal(definitions(apply(round))[0].setNodeId,'161:7956');
  const changed=round.replace('aria-selected="false"','aria-selected="true"').replace('aria-selected="true"','aria-selected="false"');
  assert.equal(keys(apply(changed)).length,0);
  const rise=apply(markup('metric').trend);
  assert.equal(keys(rise).length,0);
  assert.match(rise,/母版固定箭头/);
  const source=JSON.parse(rise.match(/data-figma-compose='([^']*)'/)[1]).sources[0];
  assert.equal(source.nodeId,'210:2923');
  assert.equal(catalog.components[source.componentSetKey][0].kind,'componentSet');
});
