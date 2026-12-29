'use strict';
const refs=require('./lib/references.cjs');
const {resolve,join} = require('node:path');
const general=require('./lib/general-icons.cjs');
const root = resolve(__dirname,'..');
const referenceData = new Map();
function read(f) {
  if (!referenceData.has(f)) referenceData.set(f,refs.json(join(root,'references',f)));
  return referenceData.get(f);
}
const manifest='icons/business-manifest.json';
const hosts={'ai-chat':'.gj-m-ai-send',share:'.gj-m-share-item .gj-m-share-icon.is-func'};
const masks=read(manifest).icons.filter(icon=>!icon.colored && hosts[icon.scope]);
const businessMasks=Object.fromEntries(masks.filter(icon=>general.exists(join(root,'assets/icons',icon.file)))
  .map(icon=>[icon.file,hosts[icon.scope]]));

function catalog() {
  const components = read('components/inventory.json').components.map(row=>({
    id:row.id,preview:row.preview,selectors:row.foundationClass?.match(/\.gj-[\w-]+/g) ||
      (row.id==='gridnav'?['.gj-m-gridnav']:[]),
    ...(row.id==='tooltip'?{previewState:{name:'tooltip-open',
      steps:[{op:'click',selector:'button[popovertarget="customer-tooltip"][aria-describedby="customer-tooltip"]'}],
      proof:'#customer-tooltip[role="tooltip"][data-positioned]:popover-open'}}:{})
  }));
  const patterns=Object.entries(read('patterns/page-pattern-metadata.json').patterns)
    .map(([id,p])=>({id,preview:p.preview}));
  return {components,patterns};
}

// Only the designated failure fixture may consume its exact network diagnostics.
// All unrelated HTTP, console and resource failures must remain visible.
async function calibrateCapture({page,config,snap,issues}){
  if(config.id!=='preview/avatar/index.html'||!config.subjects?.includes('avatar')||
     config.test!==join(root,config.id))return;
  const path='/assets/images/avatar/__missing__.png';
  const expected='HTTP 404 '+path;
  const frame=page.frameLocator('[data-demo="def"] iframe.phone-swatch');
  const target=frame.locator('.gj-m-avatar > img[src="assets/images/avatar/__missing__.png"]');
  const found=await target.count()===1 && await target.evaluate(img=>{
    const host=img.parentElement;
    const fallback=getComputedStyle(host,'::before');
    const rect=host.getBoundingClientRect();
    return img.complete && !img.naturalWidth && host.classList.contains('is-default') &&
      getComputedStyle(img).display==='none' && host.checkVisibility({opacityProperty:true}) &&
      rect.width===44 && rect.height===44 && fallback.content!=='none' &&
      fallback.maskImage.includes('/icons/iconfont/icf_user_user-fill.svg') &&
      parseFloat(fallback.width)>0 && parseFloat(fallback.height)>0;
  });
  if(!found||issues.filter(i=>i===expected).length!==1){
    snap.native.findings.push({level:found?'unverified':'fail',type:'avatar-fallback',detail:'指定坏图样例须触发一次 404，并显示 44px 默认头像'});
    return;
  }
  const diagnostics=[];
  for(let i=issues.length-1;i>=0;i--){
    const msg=issues[i];
    if(msg===expected || (msg.startsWith('控制台错误 Failed to load resource:')&&msg.includes('404')&&msg.endsWith(' '+path))){
      diagnostics.push(...issues.splice(i,1));
    }
  }
  snap.native.findings.push({level:'info',type:'avatar-fallback',detail:'坏图样例返回预期 404，默认头像已显示，尺寸 44 × 44px',diagnostics});
}

async function scan(page,options){
  const {scanMobile}=require('./verify-page.cjs');
  const {B,W,evidence,...checks}=await scanMobile(page,{...options,businessMasks,enhanced:true});
  const findings=[...B.map(detail=>({level:'fail',detail})),...W.map(detail=>({level:'review',detail}))];
  checks.calibrated=evidence;
  if(evidence.length)findings.push({level:'info',type:'component-constraints',detail:[...new Set(evidence.map(e=>e.reason))].join(' / '),count:evidence.length});
  const frame=options.frameIndex;
  const items=options.snapshot?.items.filter(n=>n.frame===frame)||[];
  const small=items.filter(n=>n.text&&parseFloat(n.props.fontSize)>=10&&parseFloat(n.props.fontSize)<12);
  for(const f of findings){
    if(f.level==='review'&&f.detail.startsWith('字号 10–11px')&&small.length&&small.every(n=>
       n.cls.some(c=>['gj-m-tag-small','gj-m-corner-tag-small','gj-m-circle-tag','gj-m-tabbar-label','gj-m-chart-radar-tick','gj-m-badge','gj-m-sidebar-count'].includes(c))&&
       options.snapshot.spec[n.index]?.fontSize?.value===n.props.fontSize)){
      f.level='info';
      f.source='辅助文字与共享基座字号一致，正文下限不变';
    }
    if(f.detail.startsWith('表格勾选热区宽度不足')){
      const index=Number(f.detail.match(/第 (\d+) 项/)?.[1])-1;
      const labels=items.filter(n=>{
        if(n.tag!=='label'||!n.cls.includes('gj-m-checkbox'))return false;
        for(let a=options.snapshot.items[n.parent];a;a=options.snapshot.items[a.parent])
          if(a.cls.includes('gj-m-table'))return true;
        return false;
      });
      f.selector=labels[index]?.selector;
      f.field='勾选热区宽度';
      f.standard='≥44px';f.source='table/rules.md · 勾选区域';
      f.actual=f.detail.match(/（([.0-9]+)×/)?.[1]+'px';
    }
    if(f.detail.startsWith('[tabs-selection]')&&f.detail.endsWith('页签组应只有一个 Tab 键入口')){
      const tabs=items.filter(i=>i.tabStops!=null&&i.tabStops!==1);
      if(tabs.length===1)Object.assign(f,{selector:tabs[0].selector,standard:1,actual:tabs[0].tabStops,
        deltaSpec:tabs[0].tabStops-1,source:'tabs/rules.md · 单一键盘入口'});
    }
    if(options.preview==='preview/switch/index.html'&&f.detail.startsWith('缺少可访问名称：button.gj-m-switch')){
      const controls=items.filter(i=>i.attrs.role==='switch');
      if(controls.length&&controls.length===f.detail.split('：')[1].split('、').length){
        Object.assign(f,{selector:controls[0].selector,locations:controls.map(i=>i.selector),
          standard:'每个开关有名称',actual:controls.length+' 个无名称',source:'switch/rules.md · 控件名称，框选首例'});
      }
    }
  }
  if(!options.subjects||!options.preview)return {checks,findings};
  const ctx=await page.evaluate(()=>({
    swatch:window.frameElement?.classList.contains('phone-swatch') && getComputedStyle(document.documentElement).fontSize==='100px',
    example:window.frameElement?.closest('#cursor-bad,#emphasis-bad')?.closest('.panel')?.querySelector('strong.no')?.textContent,
    sample:window.frameElement?.closest('[data-demo]')?.getAttribute('data-demo'),
    width:document.documentElement.clientWidth,
    icons:window===window.top&&!!document.querySelector('main.shell .icon-scale')&&!!document.querySelector('main.shell .icon-code')
  }));
  const isCatalog=options.preview==='preview/icons/index.html' && options.subjects.includes('icon')&&ctx.icons;
  const codes=[];
  const kept=[];
  for(const finding of findings){
    const msg=finding.detail;
    if(options.preview==='preview/tabs/index.html'&&ctx.example?.includes('Don')&&msg.startsWith('[tabs-emphasis]')){
      finding.level='info';finding.source='带有明确禁止标记的反例 '+ctx.example;
    }
    if(msg.startsWith('页面级间距')&&(
       (options.preview==='preview/tooltip/index.html'&&msg.endsWith('：div.sample（96）'))||
       (options.preview==='preview/swiper/index.html'&&['iFrac','iDots'].includes(ctx.sample)&&msg.endsWith('：div.x2wrap（110）'))||
       (options.preview==='preview/table/index.html'&&ctx.sample==='popover'&&msg.endsWith('：div.scr.mk（28）')))){
      finding.level='info';finding.source='展示画框用于放大、浮层或定位留白，组件内部间距仍单独验证';
    }
    if(options.preview==='preview/biz-220/index.html'&&msg.includes('弹窗缺少 aria-modal')&&
       await page.locator('.dm-mask [role="dialog"]:not([aria-modal=true])').count()){
      const dialog=items.find(n=>n.attrs.role==='dialog'&&n.cls.includes('gj-m-popup-dialog'));
      finding.selector=dialog?.selector;
      finding.standard='aria-modal=true';finding.actual='未声明';
      finding.level='fail';finding.source='dialog/rules.md · 模态遮罩内的对话框';
    }
    if(isCatalog&&/^字号 [\d.]+px 小于 10：span\.icon-code「/.test(msg)){
      codes.push(msg); continue;
    }
    if(isCatalog && /^(页面横向溢出|元素超出屏幕|H5 \/ web-view 中有|字号 10–11px|热区不足|页面级间距|金额 \/ 指标数字未用等宽数字：i\.icon-glyph)/.test(msg)){
      finding.area='preview-shell';
      finding.level='review';
      finding.source='图标文档目录使用独立展示样式，复核目录排版';
    }
    if(ctx.swatch && ctx.width<375 && /^(页面横向溢出|元素超出屏幕)/.test(msg)){
      finding.area='preview-shell';
      finding.level='review';
      finding.source='phone-stage.js 局部样片以固定 375 基准展示，实际容器 '+ctx.width+'px，需复核裁切';
    }
    kept.push(finding);
  }
  if(codes.length)kept.push({level:'info',type:'catalog-codepoint',area:'preview-shell',count:codes.length,
    detail:'图标目录码位标注共 '+codes.length+' 处，单独记录文档字号',diagnostics:codes});
  return {checks,findings:kept};
}

async function run(args) {
  return require('./ui-acceptance/run.cjs').main(args,{
    root,platform:'mobile',phoneFrames:'iframe.phone-frame:visible,iframe.phone-swatch:visible',widths:[375,420,320,768],height:812,dpr:2,catalog,
    sources:['references/generation-verification.md','references/page-rules.md','references/quick-reference.md',
      'references/tokens/controls.json','references/tokens/typography.json','references/tokens/colors.json','references/tokens/dimensions.json',
      'references/'+manifest,...masks.map(icon=>'assets/icons/'+icon.file),'preview/phone-stage.js'],
    styles:['gj-b2b-mobile-tokens.css','gj-b2b-mobile-components.css'],
    rootCSS:'html{font-size:min(calc(100vw / 3.75),120px)}',
    checks:[['scripts/check-mapping.cjs'],['scripts/check-preview-source.cjs']],
    constraints:require('./lib/ui-constraints.cjs'),scan,calibrateCapture
  });
}
module.exports=run;
module.exports.calibration={scan,calibrateCapture,catalog};
if(require.main===module)run(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=2});
