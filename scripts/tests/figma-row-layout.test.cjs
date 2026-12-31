'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {buildCatalog,embed}=require('../lib/layer-catalog.cjs');
const {annotate}=require('../lib/figma-protocol.cjs');
const catalog=buildCatalog();
const apply=html=>annotate(html,catalog,true);
const markup=id=>require('../../references/components/'+id+'/mapping.json').markup;
const rows=(s,cls)=>[...s.matchAll(new RegExp('<[^>]+class="'+cls+'"[^>]*>','g'))].map(m=>m[0]);
const native=(s,cls)=>rows(s,cls).filter(t=>t.includes('data-figma-key')).length;
const timeline=markup('steps').verticalTime;
const finished=timeline.replace('data-state="wait"','data-state="finish"');
test('同组步骤及信息行保持统一，组合内仍保留标签实例',()=>{
  const info=markup('info-list');
  assert.equal(native(apply(info.justify),'gj-m-info-item'),2);
  const mixed=info.inlinePlain.replace('gj-m-info-list-plain','');
  for(const raw of [mixed,info.inlinePlain,info.list]){
    const out=apply(raw);
    assert.equal(native(out,'gj-m-info-item'),0);
    assert.ok(rows(out,'gj-m-info-item').every(t=>t.includes('data-figma-compose')));
    if (raw.includes('gj-m-tag')) assert.equal(native(out,'gj-m-tag gj-m-tag-blue gj-m-tag-filled'),1);
    assert.equal(apply(out),out);
  }
  assert.equal(native(apply(timeline),'gj-m-step'),3);
  const done=apply(finished);
  assert.equal(native(done,'gj-m-step'),0);
  assert.equal(rows(done,'gj-m-step').filter(t=>t.includes('data-figma-compose')).length,3);
  assert.equal(apply(done),done);
});
test('增删步骤、修改末项状态和嵌套标签后重算同组所有行',async t=>{
  const b=await require('playwright').chromium.launch();
  t.after(()=>b.close());
  const p=await b.newPage({offline:true});
  await p.setContent(embed('<html><body>'+timeline+markup('info-list').justify+'</body></html>'));
  const result=await p.evaluate(async()=>{
    const wait=()=>new Promise(r=>setTimeout(r,0));
    const list=document.querySelector('.gj-m-steps'),last=list.lastElementChild;
    const check=()=>document.querySelectorAll('.gj-m-step[data-figma-key]').length;
    const values=[check()];
    last.dataset.state='finish';await wait();values.push(check());
    last.dataset.state='wait';await wait();values.push(check());
    const extra=last.cloneNode(true);extra.dataset.state='finish';
    list.append(extra);await wait();values.push(check());
    extra.remove();await wait();values.push(check());
    const value=document.querySelector('.gj-m-info-value');
    const count=()=>document.querySelectorAll('.gj-m-info-item[data-figma-key]').length;
    values.push(count());
    value.innerHTML='<span class="gj-m-tag gj-m-tag-blue">客户</span>';
    await wait();values.push(count(),value.firstElementChild.hasAttribute('data-figma-key'));
    value.textContent='80012345';await wait();values.push(count());
    return values;
  });
  assert.deepEqual(result,[3,0,3,0,3,2,0,true,2]);
});
test('整组绑定页签保留页面边距，切换后首项不会再次缩进',async t=>{
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'gj-tabs-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'inset.html');
  const tabs=markup('tabs').roundMedium.replace('role="tablist"','role="tablist" data-inset="page"');
  const css=['tokens','components'].map(kind=>fs.readFileSync(path.join(__dirname,'../../assets/styles/gj-b2b-mobile-'+kind+'.css'),'utf8')).join('\n');
  fs.writeFileSync(file,'<html><head><style>'+css+'html{font-size:100px}body{margin:0}</style></head><body>'+tabs+'</body></html>');
  const args=[path.join(__dirname,'../embed-icons.cjs'),'--no-statusbar',file];
  execFileSync(process.execPath,args);
  execFileSync(process.execPath,[...args,'--check']);
  const b=await require('playwright').chromium.launch();
  t.after(()=>b.close());
  const p=await b.newPage({offline:true,viewport:{width:375,height:812}});
  await p.setContent(fs.readFileSync(file,'utf8'));
  const coords=await p.evaluate(async()=>{
    const el=document.querySelector('.gj-m-tabs'),face=el.querySelector('.gj-m-tab-face');
    const rect=()=>[el.hasAttribute('data-figma-key'),el.getBoundingClientRect().x,face.getBoundingClientRect().x];
    const a=rect();
    el.children[0].setAttribute('aria-selected','false');
    el.children[1].setAttribute('aria-selected','true');
    await new Promise(r=>setTimeout(r,0));
    return [a,rect()];
  });
  assert.deepEqual(coords,[[true,16,16],[false,0,16]]);
});

test('组合时间轴共享圆点和时间列，时间字宽、换行及标签不影响对齐',async t=>{
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'gj-timeline-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'visit.html');
  const css=['tokens','components'].map(kind=>fs.readFileSync(path.join(__dirname,'../../assets/styles/gj-b2b-mobile-'+kind+'.css'),'utf8')).join('\n');
  const row=(time,state,extra)=>'<li class="gj-m-step" data-state="'+state+'">'+
    '<div class="gj-m-step-mark"><span class="gj-m-step-dot"></span></div><time class="gj-m-step-time">'+time+'</time>'+
    '<div class="gj-m-step-copy"><p class="gj-m-step-title">网点拜访</p><p class="gj-m-step-description">拜访对象与网点活动</p>'+extra+'</div></li>';
  const visit='<ol class="gj-m-steps" data-direction="vertical" data-time="true">'+
    row('09:42','finish','<div><span class="gj-m-tag gj-m-tag-blue">客户线索</span></div>')+row('14:00','process','')+'</ol>';
  fs.writeFileSync(file,'<html><head><style>'+css+'html{font-size:100px}body{margin:32px}</style></head><body>'+visit+timeline+'</body></html>');
  const args=[path.join(__dirname,'../embed-icons.cjs'),'--no-statusbar',file];
  execFileSync(process.execPath,args);
  execFileSync(process.execPath,[...args,'--check']);
  const b=await require('playwright').chromium.launch();
  t.after(()=>b.close());
  const p=await b.newPage({offline:true,javaScriptEnabled:false});
  await p.setContent(fs.readFileSync(file,'utf8'));
  assert.equal(await p.locator('ol:last-of-type .gj-m-step[data-figma-key]').count(),3);
  for(const width of [320,375,430]){
    await p.setViewportSize({width,height:812});
    const list=p.locator('ol').first();
    const values=await list.locator('.gj-m-step').evaluateAll(rows=>rows.map((row,i)=>{
      const get=cls=>row.querySelector('.gj-m-step-'+cls);
      const mark=get('mark'),dot=get('dot').getBoundingClientRect(),time=get('time'),copy=get('copy');
      const line=getComputedStyle(mark,i?'::before':'::after');
      return [dot.x+dot.width/2,mark.getBoundingClientRect().x+parseFloat(line.left)+parseFloat(line.width)/2,
        time.getBoundingClientRect().x,copy.getBoundingClientRect().x,getComputedStyle(time).display,
        row.querySelectorAll('[data-figma-text-style-key]').length,copy.scrollWidth<=copy.clientWidth];
    }));
    assert.deepEqual(values[0],values[1]);
    assert.equal(values[0][0],values[0][1]);
    assert.deepEqual(values[0].slice(4),['flex',3,true]);
    assert.equal(await list.locator('.gj-m-tag[data-figma-key]').count(),1);
  }
});
