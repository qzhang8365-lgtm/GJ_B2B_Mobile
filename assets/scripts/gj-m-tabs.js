/* Prototype Tabs: formal layout normalization, semantic stack, keyboard and optional anchors. */
(function(){let serial=0;
 function frame(list){if(list.parentElement?.classList.contains('gj-m-tabs-layout')){list.parentElement.dataset.kind=list.dataset.kind||'primary';if(list.dataset.size)list.parentElement.dataset.size=list.dataset.size;return;}const w=list.ownerDocument.createElement('div');w.className='gj-m-tabs-layout';w.dataset.kind=list.dataset.kind||'primary';if(list.dataset.size)w.dataset.size=list.dataset.size;if(list.style.width)w.style.width=list.style.width;list.before(w);w.appendChild(list)}
 // Keep the same visible gap throughout a continuous group. Each face stays
 // inside its own hit row. Only enlarge the gap if touch geometry requires it.
 function balance(group){
   if(group.dataset.balanced)return;
   const rows=Array.from(group.children);
   const faces=rows.map(row=>row.querySelector('.gj-m-tab-face'));
   if(faces.some(face=>!face))return;
   const win=group.ownerDocument.defaultView;
   function layout(){
     const style=win.getComputedStyle(group);
     const guard=parseFloat(style.rowGap);
     const free=rows.map((row,i)=>{
       const faceHeight=row.dataset.kind==='segment'
         ? parseFloat(win.getComputedStyle(row.firstElementChild,'::before').height)
         : faces[i].getBoundingClientRect().height;
       return row.getBoundingClientRect().height-faceHeight;
     });
     if(!group.clientWidth)return;
     let gap=parseFloat(style.paddingTop);
     // Across any span, the unused height of its interior rows must fit
     // between the outer faces, including one separator per boundary.
     for(let i=0;i<rows.length-1;i++){
       let inside=0;
       for(let j=i+1;j<rows.length;j++){
         gap=Math.max(gap,guard+inside/(j-i));
         inside+=free[j];
       }
     }
     const offsets=free.map(()=>0);
     for(let i=rows.length-2;i>=0;i--)
       offsets[i]=Math.max(0,offsets[i+1]+free[i]+guard-gap);
     const shift=Math.min(...free.map((v,i)=>v-offsets[i]))/2;
     rows.forEach((row,i)=>{
       const offset=offsets[i]+shift;
       const extra=i?gap-guard-free[i-1]+offsets[i-1]-offsets[i]:0;
       row.style.setProperty('--series-offset',offset+'px');
       row.style.marginTop=Math.max(0,extra)+'px';
     });
   }
   layout();
   const observer=new win.ResizeObserver(layout);
   faces.forEach(face=>observer.observe(face));
   group.dataset.balanced='true';
 }
 function init(root){root.querySelectorAll('.gj-m-tabs-series').forEach(balance);const doc=root.nodeType===9?root:root.ownerDocument;root.querySelectorAll('.gj-m-tabs[role="tablist"]').forEach(list=>{frame(list);if(list.dataset.tabsReady)return;list.dataset.tabsReady='true';const all=()=>[...list.querySelectorAll('[role="tab"]')];
  all().forEach(t=>{if(!t.id)t.id='gj-tab-'+(++serial)});
  function reveal(tab) {
    if (!tab || !list.clientWidth) return;
    const a=tab.getBoundingClientRect(),b=list.getBoundingClientRect(),bleed=Math.max(0,(44-a.width)/2);if(a.left-bleed<b.left)list.scrollLeft-=b.left-(a.left-bleed);else if(a.right+bleed>b.right)list.scrollLeft+=a.right+bleed-b.right;
  }
  const selected=()=>reveal(list.querySelector('[aria-selected=true]'));
  selected();
  if (doc.defaultView.ResizeObserver) {
    const resize=new doc.defaultView.ResizeObserver(selected);
    resize.observe(list);
    all().forEach(tab=>resize.observe(tab));
  }
  function activate(tab,focus){if(tab.disabled)return;all().forEach(t=>{const active=t===tab;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;const id=t.getAttribute('aria-controls');const panel=id&&doc.getElementById(id);if(panel)panel.hidden=!active});if(focus)tab.focus({preventScroll:true});reveal(tab);
   if(tab.dataset.anchor){const id=tab.dataset.anchor.replace(/^#/,'');const target=doc.getElementById(id);if(target){target.scrollIntoView({block:'start'});doc.defaultView.history.replaceState(null,'','#'+encodeURIComponent(id))}}
   list.dispatchEvent(new CustomEvent('gj:tabchange',{bubbles:true,detail:{label:tab.textContent.trim(),id:tab.id}}))}
  list.addEventListener('click',e=>{const t=e.target.closest('[role="tab"]');if(t&&list.contains(t))activate(t,false)});
  list.addEventListener('keydown',e=>{const tabs=all().filter(t=>!t.disabled),i=tabs.indexOf(e.target);if(i<0)return;let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i-1+tabs.length)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();activate(tabs[n],true)});
 });}
 function renderStack({label='连续内容导航', upper, lower, layers, divider=false}, markup=window.GJMarkup) {
   if(layers){
     const active=layers.filter(Boolean);
     if(!active.length)return '';
     if(active.length<3)return renderStack({label,upper:active[0],lower:active[1],divider},markup);
     const group=document.createElement('div');
     group.className='gj-m-tabs-series';
     group.setAttribute('data-tabs-continuous','');
     group.setAttribute('role','group');
     group.setAttribute('aria-label',label);
     group.innerHTML=active.map(row=>markup.render('tabs','tabs',row)).join('');
     return divider?markup.render('tabs','region',{divider,content:group.outerHTML}):group.outerHTML;
   }
   const first = markup.render('tabs', 'tabs', upper);
   const content = lower ? markup.render('tabs', 'stack', {
     label, upperKind:upper.kind, lowerKind:lower.kind, upperSize:upper.size, lowerSize:lower.size,
     upper:first, lower:markup.render('tabs', 'tabs', lower)
   }) : first;
   return divider ? markup.render('tabs', 'region', {divider, content}) : content;
 }
 window.GJTabs={init,renderStack};
})();
