'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const sample=id=>require(path.join(root,'references/components',id,'mapping.json')).markup;
const icons=new Map(require('../../references/icons/manifest.json').icons.map(i=>[i.name,i.figma?.componentKey]));
const css=['tokens','components'].map(k=>fs.readFileSync(path.join(root,'assets/styles/gj-b2b-mobile-'+k+'.css'),'utf8')).join('\n');
test('禁用脚本时画板按内容收尾，页签按可见高度导入，日历与排序图标保留字形和变量',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gj-import-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'test.html');
  const legend=sample('chart').legendList.replace('--ds-chart-ch01','--ds-primitive-purple-p06');
  const sort='<button class="gj-m-text-button gj-m-text-button-large bt-sort"><span class="gj-icon bt-sort-ic" style="--gj-icon:url(assets/icons/iconfont/icf_Arrow_transfer1.svg)"></span></button>';
  fs.writeFileSync(file,'<html><head><style>'+css+'html{font-size:100px}*{box-sizing:border-box}body{margin:0}.pk-page{min-height:100vh}.pk-bar{position:fixed;bottom:0}.pk-top{position:sticky;top:0}.bt-sort-ic{transform:rotate(90deg)}</style></head><body>'+
    '<div class="pk-page has-bar"><div class="pk-top">'+sort+sample('tabs').segment+'</div><main class="pk-body"><section class="gj-m-card"><div class="gj-m-card-body">'+sample('datepicker').calendar+legend+'</div></section></main><div class="pk-bar">操作</div></div></body></html>');
  const args=[path.join(root,'scripts/embed-icons.cjs'),'--no-statusbar',file];
  execFileSync(process.execPath,args);
  execFileSync(process.execPath,[...args,'--check']);
  const html=fs.readFileSync(file,'utf8');
  const b=await require('playwright').chromium.launch();
  t.after(()=>b.close());
  for(const live of [false,true]){
    const p=await b.newPage({offline:true,javaScriptEnabled:live,viewport:{width:375,height:1600}});
    await p.setContent(html);
    const state=await p.evaluate(async()=>{
      await document.fonts.ready;
      const get=s=>document.querySelector(s),style=s=>getComputedStyle(get(s));
      return {
        top:style('.pk-top').position,bar:style('.pk-bar').position,height:get('.pk-page').offsetHeight,
        start:get('.pk-body').offsetTop,end:get('.pk-top').offsetHeight,
        tabs:['.gj-m-tabs','.gj-m-tab','.gj-m-tab-face'].map(s=>get(s).offsetHeight),
        icons:[...document.querySelectorAll('[data-gj-line-icon]')].map(el=>[el.dataset.gjLineIcon,el.dataset.figmaKey,
          el.textContent.length,getComputedStyle(el).transform,JSON.parse(el.dataset.figmaVariables).color.token]),
        week:[...document.querySelectorAll('.gj-m-calendar-week span')].filter(el=>el.dataset.figmaTextStyleKey).length,
        shadow:style('.gj-m-calendar-week').boxShadow,
        inset:['top','left'].map(k=>get('.gj-m-calendar-header').getBoundingClientRect()[k]-get('.gj-m-card').getBoundingClientRect()[k]),
        calendar:[style('.gj-m-calendar').marginTop,style('.gj-m-calendar').paddingTop],
        legend:[...document.querySelectorAll('.gj-m-legend')].map(el=>[el.hasAttribute('data-figma-key'),
          JSON.parse(el.querySelector('.gj-m-legend-mark').dataset.figmaVariables)['background-color'].token])
      };
    });
    assert.deepEqual([state.top,state.bar],live?['sticky','fixed']:['relative','relative']);
    assert.equal(state.height>=1600,live);
    assert.equal(state.start,state.end);
    assert.deepEqual(state.tabs,live?[44,44,28]:[32,32,28]);
    assert.deepEqual(state.icons,['transfer3','tarrows-left-regular','left','right','arrows-right-regular'].map(name=>
      ['icf_Arrow_'+name,icons.get('icf_Arrow_'+name),1,'none','--ds-text-tiatery']));
    assert.equal(state.week,7);
    assert.equal(state.shadow,'none');
    assert.deepEqual(state.inset,[16,16]);
    assert.deepEqual(state.calendar,live?['-12px','12px']:['0px','0px']);
    assert.deepEqual(state.legend,[[false,'--ds-primitive-purple-p06'],[false,'--ds-feedback-warning']]);
    await p.close();
  }
});

test('导入时前缀不重复计入标题左边距，带小标签的 P5 文字保留上下留白',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gj-import-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'alignment.html');
  const {group,icon}=sample('card');
  const meta='<div class="pk-entry-meta"><span class="gj-m-tag gj-m-tag-small gj-m-tag-red gj-m-tag-filled">紧急</span><span>李明</span><span>06-29</span></div>';
  fs.writeFileSync(file,'<!doctype html><html><head><style>'+css+
    'html{font-size:100px}body{width:311px;margin:0}.pk-entry-meta{display:flex;align-items:center;gap:8px;font-size:12px;line-height:18px}</style></head><body>'+
    group+group.replace('过程跟进','渠道星级分布'.repeat(10))+icon.replace('{ROOT}','')+
    meta+'<div class="pk-entry-meta"><span>王芳</span></div></body></html>');
  execFileSync(process.execPath,[path.join(root,'scripts/embed-icons.cjs'),'--no-statusbar',file]);
  const b=await require('playwright').chromium.launch();
  t.after(()=>b.close());
  for(const live of [false,true]){
    const p=await b.newPage({offline:true,javaScriptEnabled:live,viewport:{width:375,height:812}});
    await p.setContent(fs.readFileSync(file,'utf8'));
    const result=await p.evaluate(()=>{
      const box=e=>e.getBoundingClientRect();
      return {
        heads:[...document.querySelectorAll('.gj-m-card-header')].map(el=>{
          const title=el.querySelector('.gj-m-card-title');
          return [!!el.dataset.figmaKey,box(el.firstElementChild).left-box(el).left,box(title).left-box(el).left,
            getComputedStyle(title).textOverflow,box(title).height];
        }),
        text:[...document.querySelectorAll('.pk-entry-meta>span:not(.gj-m-tag)')].map(el=>{
          const s=getComputedStyle(el),b=box(el),parent=box(el.parentElement);
          return [!!el.dataset.figmaTextStyleKey,s.lineHeight,s.paddingTop,s.paddingBottom,b.top+b.height/2-parent.top-parent.height/2];
        })
      };
    });
    const overflow=live?'ellipsis':'clip';
    assert.deepEqual(result.heads,[[true,0,11,overflow,22],[true,0,11,overflow,22],[true,0,28,overflow,24]]);
    const pad=live?'0px':'1px';
    assert.deepEqual(result.text,[pad,pad,'0px'].map(x=>[true,'18px',x,x,0]));
    await p.close();
  }
});
