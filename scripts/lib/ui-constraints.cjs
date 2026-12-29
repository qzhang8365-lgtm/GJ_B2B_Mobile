'use strict';
// A parameter may determine the value of its own property only. No copied theme or Token values.
const inputs=[
  {selector:'.gj-m-chart-axes',variable:'--gj-m-chart-h'},
  {selector:'.gj-m-chart-cloud-item',variable:'--d'},
  {selector:'.gj-m-ai-wave i.is-on',variable:'--h'},
  {selector:'.gj-m-sidebar,.gj-m-sidebar-main',variable:'--safe-top'}
];
function apply(items,spec,preview){
  for(const n of items){
    const has=c=>n.cls.includes(c);
    const parent=items[n.parent];
    const s=spec[n.index]||{};
    if(has('gj-m-image-upload')&&parent?.cls.includes('gj-m-image-upload-grid')){
      s.height={value:n.layoutWidth||n.rect.width+'px',source:'image/rules.md · 多图宫格 1:1',precision:1/64};
    }
    if(has('gj-m-step-mark')&&parent?.cls.includes('gj-m-step')&&
        items[parent.parent]?.attrs['data-direction']==='vertical'){
      s.heightMode={value:'auto',source:'steps/rules.md · 纵向随内容撑高'};
    }
    for(const [key,raw] of Object.entries(n.inputs||{})){
      let px=parseFloat(raw);
      if(raw.endsWith('rem'))px*=n.rootSize;
      if(raw.endsWith('cqw'))px*=n.containerWidth/100;
      if(!Number.isFinite(px)||px<=0)continue;
      const rule={value:Number(px.toFixed(4))+'px',precision:1/64,source:key+' = '+raw};
      if(key==='--gj-m-chart-h')s.height=rule;
      if(key==='--d')s.width=s.height=rule;
      if(key==='--safe-top')s.paddingTop=preview==='preview/sidebar/index.html'
        ?{value:'44px',source:'Sidebar 预览 .frame-sb 模拟安全区'}:rule;
      if(key==='--h'){
        // The recording track samples amplitude between 2 and 12 CSS pixels.
        rule.value=Math.min(12,Math.max(2,px))+'px';
        rule.source+=' · ai-chat/rules.md 2–12px';
        s.height=rule;
      }
    }
    if(Object.keys(s).length)spec[n.index]=s;
  }
}
module.exports={inputs,apply};
