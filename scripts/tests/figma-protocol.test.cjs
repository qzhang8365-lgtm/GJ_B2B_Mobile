'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {buildCatalog,embed} = require('../lib/layer-catalog.cjs');
const {annotate} = require('../lib/figma-protocol.cjs');
const catalog = buildCatalog();
const apply = html => annotate(html,catalog,true);
const definitions = Object.values(catalog.components).flat();
const byKey = new Map(definitions.filter(d=>d.kind==="component").map(d=>[d.key,d]));
const attr = (s,k) => s.match(new RegExp(" data-figma-"+k+"\\s*='([^']*)'"))?.[1];
const example = '<button class="gj-m-button gj-m-button-large gj-m-button-primary">保存</button>';
const key = attr(apply(example),'key');
test('登记的单件及变体只写成员 Key，轴与布尔、文字、交换分离',()=>{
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

const choice = (kind, label='', state='') => '<label class="gj-m-'+kind+'"><input type="'+kind+'" '+state+'>'+
  '<span class="gj-m-'+kind+'-icon"></span>'+(label?'<span class="gj-m-'+kind+'-label">'+label+'</span>':'')+'</label>';
test('选择控件仅在图标、状态和文字都可还原时写入对应组件集的成员',()=>{
  const src=choice('checkbox','','disabled');
  const out=apply(src);
  assert.equal(byKey.get(attr(out,'key')).setNodeId,'58:11096');
  assert.equal(JSON.parse(attr(out,'props')).Disabled,'true');
  assert.equal(apply(out),out);
  const labeled=apply(choice('checkbox','全选'));
  assert.equal(byKey.get(attr(labeled,'key')).setNodeId,'58:11128');
  assert.deepEqual(JSON.parse(attr(labeled,'overrides')),{'text:选择项':'全选'});
  const radio=apply(choice('radio','选项 A','checked'));
  assert.equal(byKey.get(attr(radio,'key')).setNodeId,'216:5194');
  assert.equal(JSON.parse(attr(radio,'props')).Checked,'true');
  assert.deepEqual(JSON.parse(attr(radio,'overrides')),{'text:单选项':'选项 A'});
  assert.ok(!attr(apply(choice('checkbox','允许<a>用户协议</a>')),'key'));
  assert.ok(!attr(apply(labeled.replace('>全选<','><a>链接</a><')),'key'));
});
test('筛选箭头内嵌前后、导航选中图标和业务容器边界',()=>{
  const filter='<button class="gj-m-filter-item"><span class="gj-m-filter-item-text">客户类型</span><span class="gj-icon"></span></button>';
  const after=filter.replace('class="gj-icon">','class="gj-inline-icon gj-icon" data-gj-icon="icf_Arrow_down"><svg><path/></svg>');
  assert.equal(byKey.get(attr(apply(filter),'key')).setNodeId,'170:8300');
  assert.equal(attr(apply(filter),'key'),attr(apply(after),'key'));
  assert.equal(JSON.parse(attr(apply(filter),'overrides'))['text:text'],'客户类型');
  const tab='<button class="gj-m-tabbar-item is-active"><span class="gj-m-tabbar-icon"><span class="gj-icon gj-icon-default" data-gj-icon="icf_system_home"></span><span class="gj-icon gj-icon-active" data-gj-icon="icf_system_home-fill"></span></span><span class="gj-m-tabbar-label">首页</span></button>';
  const out=apply(tab);
  assert.equal(JSON.parse(attr(out,'overrides'))['TabBarIcon_active#1595:94'],catalog.icons['icf_system_home-fill'].figma.componentKey);
  assert.equal(apply(out),out);
  assert.ok(!attr(apply(tab.replace('</button>','<span>99+</span></button>')),'key'));
  const header='<div class="gj-m-card-header"><h3 class="gj-m-card-title">客户</h3>'+example+'</div>';
  assert.equal((apply(header).match(/data-figma-key=/g)||[]).length,1);
});
test('动态单选切换后同组旧值、文字和禁用状态同步',async()=>{
  const b=await require('playwright').chromium.launch();
  try {
    const p=await b.newPage();
    await p.setContent(embed('<html><body>'+choice('radio','甲','name="g" checked')+choice('radio','乙','name="g"')+'</body></html>'));
    await p.locator('input').last().check();
    const states=()=>p.locator('label').evaluateAll(els=>els.map(el=>JSON.parse(el.dataset.figmaProps)));
    assert.deepEqual((await states()).map(x=>x.Checked),['false','true']);
    await p.locator('input').last().evaluate(el=>{el.disabled=true;el.parentElement.lastChild.textContent='丙'});
    assert.equal((await states())[1].Disabled,'true');
    assert.equal(JSON.parse(await p.locator('label').last().getAttribute('data-figma-overrides'))['text:单选项'],'丙');
  } finally {await b.close()}
});

const picker = (date, empty=false) => {
  const value = '<span class="gj-m-select-value'+(empty?' is-placeholder':'')+'">'+
    (date ? (empty?'选择日期':'2026-10-16') : (empty?'请选择网点':'东城根街网点'))+'</span>';
  return '<button class="gj-m-select'+(date?' gj-m-datepicker':'')+'">'+(date
    ? '<span class="gj-icon" data-gj-icon="icf_system_calendar"></span>'+value
    : value+'<span class="gj-m-select-arrow"><span class="gj-icon"></span></span>')+'</button>';
};
test('普通选择与单日期分别写入真实变体和子层，不把日历转成下拉箭头',()=>{
  for (const empty of [false,true]) {
    const select=apply(picker(false,empty)), date=apply(picker(true,empty));
    assert.equal(byKey.get(attr(select,'key')).nodeId,empty?'1619:12037':'1619:12045');
    assert.equal(byKey.get(attr(date,'key')).nodeId,empty?'173:10049':'173:10062');
    assert.equal(JSON.parse(attr(select,'overrides'))['Show Icon#1744:0'],false);
    assert.deepEqual(JSON.parse(attr(select,'nodes')),[{kind:'visibility',visible:true,targetNodeId:empty?'1619:12039':'1619:12047'}]);
    assert.deepEqual(JSON.parse(attr(date,'nodes')),[{kind:'text',characters:empty?'选择日期':'2026-10-16',targetNodeId:empty?'173:10037':'173:10063'}]);
    assert.equal(apply(select+date),select+date);
    const range=apply(date.replace('gj-m-select-value','gj-m-select-value gj-m-datepicker-range'));
    assert.equal(attr(range,'key'),undefined);
    assert.equal(attr(range,'nodes'),undefined);
    assert.equal(JSON.parse(attr(range,'compose')).mode,'preserve-dom');
  }
});
test('切换日期、展开、禁用时同步更新变体和内部文字地址',async()=>{
  const b=await require('playwright').chromium.launch();
  try {
    const p=await b.newPage();
    await p.setContent(embed('<html><body>'+picker(true,true)+'</body></html>'));
    const el=p.locator('button');
    await el.evaluate(n=>{const v=n.lastElementChild;v.textContent='2026-11-12';v.classList.remove('is-placeholder')});
    const read=async()=>JSON.parse(await el.getAttribute('data-figma-nodes'))[0];
    assert.deepEqual(await read(),{kind:'text',characters:'2026-11-12',targetNodeId:'173:10063'});
    await el.evaluate(n=>n.setAttribute('aria-expanded','true'));
    assert.equal((await read()).targetNodeId,'1756:411');
    await el.evaluate(n=>n.disabled=true);
    assert.equal(JSON.parse(await el.getAttribute('data-figma-props')).State,'disabled');
    assert.equal((await read()).targetNodeId,'1773:575');
  } finally {await b.close()}
});

const note = '<label class="gj-m-textarea"><textarea rows="3" data-max="200" placeholder="处理说明"></textarea><span class="gj-m-textarea-count">0/200</span></label>';
test('输入框与多行输入按可见计数和实际内容映射，保留未支持的组合',()=>{
  const out = apply(note);
  assert.equal(byKey.get(attr(out,'key')).nodeId,'160:353');
  assert.equal(JSON.parse(attr(out,'props')).textlimited,'true');
  assert.deepEqual(JSON.parse(attr(out,'overrides')),{'Placeholder#904:256':'处理说明','Character count#1732:46':'0/200'});
  assert.equal(apply(out),out);
  assert.equal(attr(apply(note.replace('data-max','maxlength')),'key'),attr(out,'key'));
  assert.equal(JSON.parse(attr(apply(note.replace(/<span.*<\/span>/,'').replace('data-max','maxlength')),'props')).textlimited,'false');
  const filled=apply(note.replace('</textarea>',"A &amp; B\n<button>示例</button></textarea>").replace('0/200','25/200'));
  assert.equal(JSON.parse(attr(filled,'props')).state,'filled');
  assert.equal(JSON.parse(attr(filled,'overrides'))['Placeholder#904:256'],'A &amp; B\n&lt;button&gt;示例&lt;/button&gt;');
  assert.equal(apply(filled),filled);
  const input='<label class="gj-m-input"><input type="text" placeholder="姓名"></label>';
  assert.equal(byKey.get(attr(apply(input),'key')).nodeId,'1619:12328');
  assert.equal(attr(apply(input.replace('text','password')),'key'),undefined);
  assert.equal(attr(apply(input.replace('</label>','<button>获取验证码</button></label>')),'key'),undefined);
});
test('多行输入的实时计数、聚焦和完成状态与图层快照一致',async()=>{
  const b=await require('playwright').chromium.launch();
  try{
    const p=await b.newPage();
    await p.setContent(embed('<html><body>'+note+'</body></html>'));
    for (const state of ['default','typing','filled','disabled']){
      if(state==='typing'){
        await p.fill('textarea','测试');
        await p.locator('span').evaluate(n=>n.textContent='2/200');
      }
      if(state==='filled')await p.locator('textarea').blur();
      if(state==='disabled')await p.locator('textarea').evaluate(n=>n.disabled=true);
      const data=await p.evaluate(()=>{
        const ds=document.querySelector('label').dataset;
        const component=GJLayerExport.snapshot().layers.find(l=>l.component?.component==='input').component;
        return [JSON.parse(ds.figmaProps).state,ds.figmaKey===component.key,JSON.parse(ds.figmaOverrides)['Character count#1732:46']];
      });
      assert.deepEqual(data,[state,true,state==='default'?'0/200':'2/200']);
    }
  }finally{await b.close()}
});

test('移动按钮初始导入及运行时样式更新共用声明，清除后无残留',async t=>{
  const source=example.replace('<button ','<button style="border:0;padding:0" ');
  const html=embed('<html><body>'+source+'</body></html>');
  assert.equal(JSON.parse(attr(html,'style-overrides')).inline.border,'0');
  const b=await require('playwright').chromium.launch(); t.after(()=>b.close());
  const p=await b.newPage({offline:true});await p.setContent(html);
  const el=p.locator('button');
  await el.evaluate(n=>n.setAttribute('style','gap:0'));
  assert.deepEqual(JSON.parse(await el.getAttribute('data-figma-style-overrides')).read,['gap']);
  await el.evaluate(n=>n.removeAttribute('style'));
  assert.equal(await el.getAttribute('data-figma-style-overrides'),null);
  assert.equal(await el.getAttribute('data-figma-key'),key);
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
