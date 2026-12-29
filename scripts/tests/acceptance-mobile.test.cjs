'use strict';
const {test,before,after}=require('node:test');
const {strict:assert}=require('node:assert');
const {chromium}=require('playwright');
const fs=require('node:fs');
const http=require('node:http');
const {join,resolve,sep,extname}=require('node:path');
const {scan,calibrateCapture,catalog}=require('../accept-ui.cjs').calibration;
const root=resolve(__dirname,'../..');
let browser,server,origin;
before(async()=>{
  browser=await chromium.launch();
  server=http.createServer((req,res)=>{
    const file=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
    if(require('../lib/general-icons.cjs').serve(file,res))return;
    if(!file.startsWith(root+sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
    const types={'.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.html':'text/html; charset=utf-8'};
    res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream'});
    res.end(fs.readFileSync(file));
  });
  await new Promise((ok,bad)=>server.on('error',bad).listen(0,'127.0.0.1',ok));
  origin='http://127.0.0.1:'+server.address().port;
});
after(async()=>{await browser?.close();server?.close()});
async function preview(id){
  const page=await browser.newPage({viewport:{width:375,height:812}});
  page.setDefaultTimeout(3000);
  await page.goto(origin+'/preview/'+id+'/index.html');
  return page;
}

test('Tooltip 实际按钮打开已定位的原生 popover',async()=>{
  const page=await preview('tooltip');
  const state=catalog().components.find(x=>x.id==='tooltip').previewState;
  assert.equal(await page.locator(state.proof).count(),0);
  await page.locator(state.steps[0].selector).click();
  await page.locator(state.proof).waitFor({state:'visible'});
  await page.close();
});
test('Avatar 只消费有兜底证据的指定坏图，其他资源异常保留',async()=>{
  const page=await preview('avatar');
  const config={id:'preview/avatar/index.html',subjects:['avatar'],test:join(root,'preview/avatar/index.html')};
  const expected='HTTP 404 /assets/images/avatar/__missing__.png';
  const other='HTTP 404 /assets/images/avatar/unexpected.png';
  const issues=[expected,other],snap={native:{findings:[]}};
  await calibrateCapture({page,config,snap,issues});
  assert.deepEqual(issues,[other]);
  const bad=page.frameLocator('[data-demo=def] .phone-swatch').locator('.gj-m-avatar img');
  await bad.evaluate(img=>img.parentElement.classList.remove('is-default'));
  issues.push(expected);
  await calibrateCapture({page,config,snap,issues});
  assert.equal(snap.native.findings.at(-1).level,'fail');
  assert.ok(issues.includes(expected));
  await page.close();
});
test('业务图标匹配宿主和资源，未登记或跨场景仍阻断',async()=>{
  for(const [id,sel] of [['ai-chat','.gj-m-ai-send .gj-icon'],['biz-220','.gj-m-share-icon.is-func .gj-icon[style*=business]']]){
    const page=await preview(id);
    const frame=page.frames().find(f=>f.url()==='about:srcdoc');
    assert.ok(frame);
    let hit;
    for(const f of page.frames()) if(await f.locator(sel).count()){hit=f;break}
    assert.ok(hit);
    const hasError=async()=> (await scan(hit,{})).findings.some(i=>i.detail.startsWith('图标不是'));
    assert.equal(await hasError(),false,id+' '+JSON.stringify(await hit.locator(sel).first().evaluate(el=>[getComputedStyle(el).maskImage,document.baseURI])));
    for(const file of ['ai-chat/unknown.svg',id==='ai-chat'?'share/share_pdf.svg':'ai-chat/icon_send.svg']){
      await hit.locator(sel).first().evaluate((el,file)=>el.style.setProperty('--gj-icon',"url('../icons/business/"+file+"')"),file);
      assert.equal(await hasError(),true);
    }
    await page.close();
  }
});
test('固定样片窄容器溢出仍留待核，业务页同项不降级，Switch 名称缺失阻断',async()=>{
  const page=await preview('switch');
  // 正常样片已经换行。仅在测试 DOM 重现原来的不换行样式，继续验证相同故障。
  const sample=await page.locator('[data-demo=st] iframe').elementHandle();
  const frame=await sample.contentFrame();
  const original=await scan(frame,{subjects:['switch'],preview:'preview/switch/index.html'});
  assert.ok(!original.findings.some(i=>i.detail.startsWith('元素超出屏幕')));
  await frame.addStyleTag({content:'.scr .row{display:flex;flex-wrap:nowrap;gap:.32rem}'});
  let seen=false;
  for(const f of page.frames().slice(1)){
    const options={subjects:['switch'],preview:'preview/switch/index.html'};
    const {findings}=await scan(f,options);
    if(!findings.some(i=>i.detail.startsWith('元素超出屏幕')))continue;
    assert.ok(findings.some(i=>i.level==='review'&&i.area==='preview-shell'));
    assert.ok(!findings.some(i=>i.detail.startsWith('缺少可访问名称')));
    await f.locator('[role=switch]').first().evaluate(el=>el.removeAttribute('aria-label'));
    assert.ok((await scan(f,options)).findings.some(i=>i.level==='fail'&&i.detail.startsWith('缺少可访问名称')));
    assert.ok((await scan(f,{})).findings.some(i=>i.level==='fail'&&i.detail.startsWith('元素超出屏幕')));
    seen=true;
  }
  assert.ok(seen);
  await page.close();
});
test('图标码位说明合并，目录排版待核，业务页不按目录处理',async()=>{
  const page=await preview('icons');
  const options={subjects:['icon'],preview:'preview/icons/index.html'};
  const original=await scan(page,options);
  assert.ok(!original.findings.some(i=>i.detail.startsWith('页面横向溢出')));
  // 只在反例中关闭换行，仍要求同样的目录告警。
  await page.addStyleTag({content:'.icon-scale{flex-wrap:nowrap}.size-pair{flex:none}'});
  const {findings}=await scan(page,options);
  const codes=findings.find(f=>f.type==='catalog-codepoint');
  assert.ok(codes.count>0);
  assert.equal(codes.count,codes.diagnostics.length);
  assert.ok(findings.some(i=>i.level==='review'&&i.detail.startsWith('页面横向溢出')));
  assert.ok((await scan(page,{})).findings.some(i=>i.level==='fail'&&i.detail.startsWith('字号 9px')));
  await page.close();
});
test('四组开关名称唯一、键盘切换、禁用拦截',async()=>{
  const page=await preview('switch');
  let checked=0;
  for(const sample of ['zD','zS','st','stG']){
    const group=page.frameLocator('[data-demo='+sample+'] iframe').getByRole('switch');
    const names=await group.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
    assert.ok(names.every(n=>n&&!/开关|开启|关闭/.test(n)));
    assert.equal(new Set(names).size,names.length);
    checked+=names.length;
    for(let j=0;j<names.length;j++){
      const btn=group.nth(j),before=await btn.getAttribute('aria-checked');
      if(await btn.isDisabled()){
        await btn.evaluate(el=>el.click());
        assert.equal(await btn.getAttribute('aria-checked'),before);
      }else{
        await btn.press('Space');
        assert.notEqual(await btn.getAttribute('aria-checked'),before);
        assert.equal(await btn.getAttribute('aria-label'),names[j]);
      }
    }
  }
  assert.equal(checked,12);
  await page.close();
});
test('Chart 时间选择键盘、点击、焦点、图表联动与多入口反例',async()=>{
  const page=await preview('chart');
  let hit;
  for(const f of page.frames())if(await f.locator('#seg').count()){hit=f;break}
  assert.ok(hit);
  const verify=async(k,focus=true)=>{
    const tab=hit.locator('#seg [role=tab][tabindex="0"]');
    assert.equal(await tab.count(),1);
    assert.equal(await tab.getAttribute('data-k'),k);
    assert.equal(await tab.getAttribute('aria-selected'),'true');
    assert.equal(await hit.locator('[role=tabpanel]').getAttribute('aria-labelledby'),'range-'+k);
    if(focus)assert.ok(await tab.evaluate(t=>t===document.activeElement));
    return tab;
  };
  const initial=await verify('m3',false);
  const oldChart=await hit.locator('#ch').innerHTML();
  await initial.press('ArrowRight');await verify('y1');
  assert.notEqual(await hit.locator('#ch').innerHTML(),oldChart);
  for(const [key,k] of [['ArrowRight','m1'],['End','y1'],['Home','m1'],['ArrowLeft','y1']]){
    await page.keyboard.press(key);await verify(k);
  }
  await hit.locator('#range-m3').click();await verify('m3');
  const fails=async()=> (await scan(hit,{})).findings.some(i=>i.level==='fail'&&i.detail.includes('Tab 键入口'));
  assert.equal(await fails(),false);
  await hit.locator('#range-m1').evaluate(t=>t.tabIndex=0);
  assert.equal(await fails(),true);
  await page.close();
});

test('组件热区例外不适用于缩小的按钮或表格勾选',async()=>{
  const p=await browser.newPage();
  await p.setContent('<meta name="viewport" content="width=device-width"><style>.gj-m-cascader-column-item{height:40px;width:80px}label{display:block;position:relative;width:20px;height:22px}label::after{position:absolute;content:"";width:20px;height:44px}</style><div class="gj-m-cascader-column"><button class="gj-m-cascader-column-item">选项</button></div><table class="gj-m-table"><tbody><tr><td><label class="gj-m-checkbox"><input type="checkbox" aria-label="选择"></label></td></tr></tbody></table>');
  const check=async()=> (await scan(p,{})).findings;
  const rows=await check();
  assert.ok(rows.some(f=>f.level==='fail'&&f.detail.includes('表格勾选热区')));
  assert.ok(rows.some(f=>f.level==='info'&&f.detail.includes('分栏')));
  await p.locator('button').evaluate(e=>e.style.height='39px');
  assert.ok((await check()).some(f=>f.detail.includes('热区不足')&&f.detail.includes('cascader-column-item')));
  await p.close();
});

test('复选框文档实载面板样式，表格热区、协议链接和原有交互保持有效',async()=>{
  const page=await preview('checkbox');
  try {
    const sheet=await page.locator('link[data-gj-ctl]').evaluate(link=>({
      url:link.href,
      rules:[...link.sheet.cssRules].map(rule=>rule.selectorText)
    }));
    assert.match(sheet.url,/docs-controls\.css\?v=.+/);
    assert.ok(sheet.rules.includes('.playground .controls .gj-m-table :is(.gj-m-table-check, .gj-m-table-head) > .gj-m-checkbox::after'));
    const lab=page.frameLocator('#lab iframe');
    await lab.locator('[data-all]').waitFor({state:'attached'});
    await page.locator('label:has(#pAll)').click();
    await lab.locator('#val').waitFor({state:'attached'});
    assert.equal(await lab.locator('[data-all]').count(),0);
    await page.locator('#pAll').press('Space');
    await lab.locator('[data-all]').waitFor({state:'attached'});
    await page.selectOption('#pNum',{label:'6'});
    await lab.locator('.gj-m-checkbox-group input').nth(5).waitFor({state:'attached'});
    const styles=await page.locator('.playground .controls').first().evaluate(panel=>{
      const host=document.createElement('div');
      host.className='gj-m-table';
      host.innerHTML='<div class="gj-m-table-head"><span class="gj-m-checkbox gj-m-checkbox-agree" style="width:20px"><span class="gj-m-checkbox-label"><a href="#">协议</a></span></span></div>';
      panel.append(host);
      const hit=getComputedStyle(host.querySelector('.gj-m-checkbox'),'::after');
      const link=getComputedStyle(host.querySelector('a'));
      return [hit.width,link.position,link.zIndex];
    });
    assert.deepEqual(styles,['44px','relative','1']);
  } finally {await page.close()}
});

test('窄屏筛选及级联触发区保留 44px，图标与提示按 H5 比例封顶',async()=>{
  const page=await preview('icons');
  try {
    // 直接在真实移动端根字号下核对，避免文档固定字号的 iframe 掩盖缩放问题。
    await page.evaluate(()=>{
      document.body.insertAdjacentHTML('beforeend',
        '<div class="gj-m-filter-bar gj-m-filter-bar-left"><button class="gj-m-filter-item">地区</button><button class="gj-m-filter-item">状态</button><button class="gj-m-filter-more">筛</button></div>'+
        '<div class="gj-m-cascader-head"><button class="gj-m-filter-item">分类</button></div>'+
        '<div class="gj-m-filter-options"><button class="gj-m-filter-option">沪</button></div>');
    });
    for(const width of [320,375,420,768]){
      await page.setViewportSize({width,height:812});
      const result=await page.evaluate(()=>{
        const [a,b,more,head]=[...document.querySelectorAll('.gj-m-filter-item,.gj-m-filter-more')];
        const bounds=e=>e.getBoundingClientRect();
        const end=bounds(a).right-parseFloat(getComputedStyle(a,'::after').right);
        const start=bounds(b).left+parseFloat(getComputedStyle(b,'::after').left);
        const option=document.querySelector('.gj-m-filter-option');
        const hit=getComputedStyle(option,'::after');
        return {optionWidth:bounds(option).width,optionHeight:bounds(option).height,
          hitHeight:bounds(option).height-parseFloat(hit.top)-parseFloat(hit.bottom),
          rowGap:parseFloat(getComputedStyle(option.parentNode).rowGap),
          gap:start-end,heights:[a,more,head].map(e=>bounds(e).height),more:bounds(more).width,
          icon:bounds(document.querySelector('.icon-scale .gj-icon-24')).width};
      });
      const scale=Math.min(width/375,1.2);
      assert.ok(Math.abs(result.icon-24*scale)<.02);
      assert.ok(result.more>=44&&Math.abs(result.gap)<.04);
      assert.ok(result.optionWidth>=44&&result.optionHeight>=32&&result.hitHeight>=40&&result.rowGap>=8);
      for(const height of result.heights)assert.ok(Math.abs(height-Math.max(44,46*scale))<.02);
    }
    await page.goto(origin+'/preview/tooltip/index.html');
    for(const width of [320,375,420,768]){
      await page.setViewportSize({width,height:812});
      const px=await page.locator('.gj-m-text-button').evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
      assert.ok(Math.abs(px-Math.max(12,14*Math.min(width/375,1.2)))<.02);
    }
  } finally {await page.close()}
});
