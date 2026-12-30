'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {buildCatalog,embed} = require('../lib/layer-catalog.cjs');
const {annotate} = require('../lib/figma-protocol.cjs');
const catalog = buildCatalog();
const apply = html => annotate(html,catalog,true);
const definitions = Object.values(catalog.components).flat();
const attr = (s,k) => s.match(new RegExp(" data-figma-"+k+"\\s*='([^']*)'"))?.[1];
const example = '<button class="gj-m-button gj-m-button-large gj-m-button-primary">保存</button>';
const key = attr(apply(example),'key');
test('登记的单件及变体只写成员 Key，轴与布尔、文字、交换分离',()=>{
  const byKey = new Map(definitions.filter(d=>d.kind==='component').map(d=>[d.key,d]));
  const html = [...byKey.values()].map(d=>'<div data-gj-component="'+d.component+'" data-gj-component-key="'+d.key+'"></div>').join('');
  const transformed = apply(html);
  assert.equal(new Set([...transformed.matchAll(/ data-figma-key='([\da-f]{40})'/g)].map(m=>m[1])).size,byKey.size);
  assert.equal(apply(transformed)===transformed,true);
  const icon = catalog.icons.icf_Arrow_down.figma.componentKey;
  const source = '<div data-gj-component="button" data-gj-component-key="'+key+'" data-gj-props=\'{"Level":"Primary","Label#2410:0":"提交","visible:文字":false,"ButtonIcon#87:0":"'+icon+'"}\'></div>';
  const result = apply(source);
  assert.deepEqual(JSON.parse(attr(result,'props')),byKey.get(key).properties);
  assert.deepEqual(JSON.parse(attr(result,'overrides')),{'Label#2410:0':'提交','visible:文字':false,'ButtonIcon#87:0':icon});
  assert.equal(attr(apply('<span data-gj-component="button" data-gj-figma-node="'+byKey.get(key).nodeId+'"></span>'),'key'),key);
});
test('原文、手写覆盖、子命令、组合与脚本模板保留，重复生成稳定',()=>{
  const script = '<script>const markup = '+JSON.stringify(example)+'</script>';
  const text = '<!-- '+example+' -->'+script+'<textarea>'+example+'</textarea>';
  assert.equal(apply(text),text);
  const manual = ' data-figma-nodes=\'[]\' data-figma-children=\'[]\' data-figma-overrides=\'{"Label#2410:0":"自定义"}\'';
  const src = '<button data-gj-component-key="'+key+'"'+manual+'>标题</button>';
  const out = apply(src);
  assert.ok(out.includes(manual));
  assert.equal(apply(out),out);
  const composed = src.replace('<button','<button data-figma-compose="可变业务内容"');
  assert.equal(apply(composed),composed);
  const x = apply(example.replace('保存',"A &amp; B &lt; C &#39;报价&#39;"));
  assert.ok(x.includes('A &amp; B &lt; C &#39;报价&#39;'));
  assert.equal(apply(x),x);
  assert.equal(attr(apply(apply(example).replace('>保存<','>更新<')),'overrides'),'{"Label#2410:0":"更新"}');
});
test('拒绝组件集、错误归属、冲突属性和无效覆盖，保留原 HTML 内容',()=>{
  const set = definitions.find(d=>d.kind==='componentSet');
  for(const declaration of ['data-gj-component-key="'+set.key+'"','data-gj-component-key="unknown"',
    'data-gj-component="switch" data-gj-component-key="'+key+'"',
    'data-gj-component-key="'+key+'" data-gj-props=\'{"Size":"Small"}\'',
    'data-gj-component-key="'+key+'" data-gj-props="[]"']){
    assert.throws(()=>apply('<button '+declaration+'>业务文案</button>'),/Figma 映射待核/);
  }
  const content = '<div data-gj-component-key="'+key+'" data-gj-content=\'{"text":"业务内容"}\'>业务内容</div>';
  assert.equal(JSON.parse(attr(apply(content),'compose')).mode,'preserve-dom');
  assert.ok(!attr(apply(content),'key'));
});
test('登记的图标插槽保留默认实例，替换图标使用确切库 Key',()=>{
  const d = definitions.find(d=>d.component==='button' && d.properties?.Icon==='Left_Icon');
  const src = '<button data-gj-component-key="'+d.key+'"><span data-gj-icon-slot="ButtonIcon#87:0" data-gj-icon="icf_system_search"></span>文字</button>';
  assert.deepEqual(JSON.parse(attr(apply(src),'overrides')),{});
  const swap = apply(src.replace('icf_system_search','icf_Arrow_down'));
  assert.equal(JSON.parse(attr(swap,'overrides'))['ButtonIcon#87:0'],catalog.icons.icf_Arrow_down.figma.componentKey);
  assert.throws(()=>apply(src.replace('ButtonIcon#87:0','missing')),/图标槽位/);
});
test('动态创建、文案更新、禁用与开关状态同步，原图层导出仍可采集',async()=>{
  const b = await require('playwright').chromium.launch();
  try {
    const page=await b.newPage();
    const html = embed('<!doctype html><html><body>'+example+'<script>window.hello=1;</script></body></html>');
    assert.equal(html.includes('data-figma-key='),false);
    await page.setContent(html);
    const button=page.locator('button');
    assert.equal(await button.getAttribute('data-figma-key'),key);
    await button.evaluate(el=>{el.textContent='新文案';el.disabled=true});
    assert.equal(JSON.parse(await button.getAttribute('data-figma-overrides'))['Label#2410:0'],'新文案');
    assert.equal(JSON.parse(await button.getAttribute('data-figma-props')).State,'disabled');
    await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend','<button class="gj-m-switch" role="switch" aria-checked="false"></button>'));
    const el=page.locator('[role=switch]');
    const before=await el.getAttribute('data-figma-key');
    await el.evaluate(x=>x.setAttribute('aria-checked','true'));
    assert.notEqual(await el.getAttribute('data-figma-key'),before);
    const report=await page.evaluate(()=>GJLayerExport.snapshot({state:'selected'}));
    assert.equal(report.state,'selected');
    assert.equal(report.issues.length,0);
    assert.equal(Object.keys(report.components).length,2);
  } finally {await b.close()}
});

test('移动端页签业务文案显式覆盖：L2、L3、Text、Segmented 分别使用各自登记字段',()=>{
  const tab=(label,active)=>'<button class="gj-m-tab" role="tab" aria-selected="'+active+'"><span class="gj-m-tab-face"><span class="gj-m-tab-label">'+label+'</span></span></button>';
  const group=(kind,extra='')=>'<div class="gj-m-tabs" data-kind="'+kind+'"'+(extra?' '+extra:'')+'>'+tab('业务甲','true')+tab('业务乙','false')+'</div>';
  for (const [kind,extra,field] of [['primary','','Text#911:285'],['secondary','','Tab#911:282'],['text','data-level="L1"','Label']]) {
    const result=apply(group(kind,extra));
    const records=[...result.matchAll(/ data-figma-overrides\s*='([^']*)'/g)].map(x=>JSON.parse(x[1]));
    assert.deepEqual(records.map(x=>x[field]).filter(Boolean),['业务甲','业务乙']);
    assert.equal(apply(result),result);
    const changed=apply(result.replace('>业务甲<','>业务新甲<'));
    const updated=[...changed.matchAll(/ data-figma-overrides\s*='([^']*)'/g)].map(x=>JSON.parse(x[1]));
    assert.deepEqual(updated.map(x=>x[field]).filter(Boolean),['业务新甲','业务乙']);
  }
  const segment=apply(group('segment','data-size="medium"'));
  const records=[...segment.matchAll(/ data-figma-overrides\s*='([^']*)'/g)].map(x=>JSON.parse(x[1]));
  assert.ok(records.some(x=>x['Tab1#911:298']==='业务甲'&&x['Tab2#911:305']==='业务乙'));
});
test('页签嵌套文字动态变更与未知计数安全回退',async()=>{
 const group='<div class="gj-m-tabs" data-kind="primary"><button class="gj-m-tab" aria-selected="true"><span class="gj-m-tab-face"><span class="gj-m-tab-label">甲</span></span></button></div>';
 const unknown=group.replace('甲</span>','甲</span><span class="gj-m-tab-count">3</span>');
 assert.doesNotMatch(apply(unknown),/data-figma-key\s*=/);
 assert.match(apply(unknown),/data-figma-compose/);
 const round=group.replace('primary','round');
 assert.doesNotMatch(apply(round),/data-figma-key\s*=/);
 const b=await require('playwright').chromium.launch();
 try{
  const page=await b.newPage(); await page.setContent(embed('<html><body>'+group+'<script>window.ready=true</script></body></html>'));
  const tab=page.locator('.gj-m-tab');
  assert.equal(JSON.parse(await tab.getAttribute('data-figma-overrides'))['Text#911:285'],'甲');
  await tab.locator('.gj-m-tab-label').evaluate(el=>el.textContent='乙');
  assert.equal(JSON.parse(await tab.getAttribute('data-figma-overrides'))['Text#911:285'],'乙');
  const key=await tab.getAttribute('data-figma-key');
  await tab.evaluate(el=>el.setAttribute('aria-selected','false'));
  assert.notEqual(await tab.getAttribute('data-figma-key'),key);
 } finally {await b.close()}
});
