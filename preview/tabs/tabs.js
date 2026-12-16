/* Documentation examples and controls; not production API. */
let serial=0;
function tabs({kind='indicator',level=kind==='indicator'?'L2':undefined,count=3,line='fixed',badge=false,size='medium',shape='card',disabled=-1,panels=false,selected=0,labels}={}){
 const id='tabs'+(++serial);labels=labels||(kind==='segment'?['日','月','年']:['全部','待处理','进行中','已完成','已归档','我的关注','更多项目']);
 const markup=GJMarkup.render('tabs','tabs',{label:kind==='segment'?'展示范围':'内容分类',kind,level,line,size,shape,scroll:count>=5,inset:kind!=='segment',items:Array.from({length:count},(_,i)=>({id:id+'-'+i,controls:id+'-panel-'+i,text:labels[i%labels.length],countText:kind==="text"&&["L3","L4","L5"].includes(level)?["18","12","6"][i]:null,dot:badge&&i===0,selected:i===selected,tabindex:i===selected?0:-1,disabled:i===disabled}))});
 return markup+Array.from({length:count},(_,i)=>`<section class="gj-m-tab-panel" role="tabpanel" id="${id}-panel-${i}" aria-labelledby="${id}-${i}" ${i===selected?'':'hidden'}>${panels?`<div class="pc"><h3>${labels[i%labels.length]}</h3><p>此处为「${labels[i%labels.length]}」的内容示意。</p></div>`:''}</section>`).join('');
}

const demoCSS='.page{padding:var(--space-16) 0;background:var(--ds-background-container)}.seg-pad{padding:0 var(--space-page-margin-x)}.pc{padding:var(--space-16) var(--space-page-margin-x);font-size:.14rem;line-height:.22rem}.pc h3{font-size:.16rem;margin:0 0 .08rem}.pc p{margin:0 0 .16rem;color:var(--ds-text-secondary)}.fld{display:grid;gap:.08rem}';
function mount(id,html){const el=document.getElementById(id);el.addEventListener('phone:ready',({detail:{doc}})=>{const script=doc.createElement('script');script.src=new URL('../../assets/scripts/gj-m-tabs.js?v=20261216-tabs14',location.href).href;script.onload=()=>{doc.defaultView.GJTabs.init(doc)};doc.body.appendChild(script);doc.addEventListener('gj:tabchange',e=>{if(id==='interactive')document.getElementById('feedback').textContent='当前：'+e.detail.label+'。演示内容不提交到服务器。'})});return GJPhone.mount(el,{html,css:demoCSS+(id==="plan-account"?".page{padding-block:0}":id.startsWith("cell-")?".page{display:flex;padding:0;width:148px}":id==='interactive'?'.page{padding:var(--space-12) 0;background:var(--ds-background-container)}.page [role=tablist]{justify-content:safe center}.page:has([data-kind=segment]){padding-inline:var(--space-16)}':''),width:375,widths:[],height:'auto',fit:true,background:id==='interactive'?'var(--ds-background-background)':'var(--ds-background-container)'})}
function example(group,label,options){const id='demo'+(++serial);document.getElementById(group).insertAdjacentHTML('beforeend',`<div class="panel"><span class="docs-stage-label">${label} · 375 宽</span><div class="stage"><div id="${id}"></div></div></div>`);mount(id,tabs(options))}

const columns=['text','indicator','round','rectangle','segment'];
const specs=[
 ['页面头部',['text']],
 ['主要分类',['text','indicator']],
 ['次要分类',['text','indicator','segment']],
 ['局部分类',['text','round','rectangle','segment']],
 ['紧凑筛选',['text','round','rectangle','segment']]
];
const matrix=document.getElementById('matrix-body');
specs.forEach(([purpose,kinds],i)=>{
 const level='L'+(i+1),row=matrix.insertRow();
 row.innerHTML='<th scope="row">'+level+'<small>'+purpose+'</small></th>';
 for(const kind of columns){
  const cell=row.insertCell();
  if(!kinds.includes(kind)){cell.innerHTML='<span class="none" aria-label="不适用">—</span>';continue}
  const id='cell-'+level+'-'+kind;
  if(level==='L3'&&kind==='indicator')cell.id='tabs-secondary';
  const size=['','','Large','medium','small'][i];
  const labels=kind==='segment'?['金额','占比']:[['客户','产品'],['持仓','交易'],['股票','基金'],['全部','盈利'],['今日','本周']][i];
  const label=level+' '+matrix.closest('table').tHead.rows[0].cells[cell.cellIndex].textContent;
  cell.innerHTML='<div class="spec-cell"><div id="'+id+'"></div></div>';
  const options=layer(kind,label,labels,kind==='text'||kind==='indicator'?{level}:{size});
  options.inset=false;
  mount(id,GJMarkup.render('tabs','tabs',options));
  cell.querySelector('iframe').title=label;
 }
});
example('states','L2 光标 · 更新红点与禁用态',{badge:true,disabled:2,labels:['持仓','交易','委托']});
example('states','L4 纯文字 · 业务数量',{kind:'text',level:'L4',labels:['全部','盈利','亏损']});
let stage;function render(){const kind=document.getElementById('kind').value;const levelEl=document.getElementById('level');
 levelEl.disabled=!['text','indicator'].includes(kind);
 const size=document.getElementById('size').value;
 if(levelEl.disabled)levelEl.value=size==='small'?'L5':kind==='segment'&&size==='Large'?'L3':'L4';
 for(const o of levelEl.options)o.disabled=kind==='indicator'&&!['L2','L3'].includes(o.value);
 if(levelEl.selectedOptions[0].disabled)levelEl.value='L2';
 const countEl=document.getElementById('count');[...countEl.options].forEach(o=>o.disabled=kind==='segment'&&+o.value>3);if(kind==='segment'&&+countEl.value>3)countEl.value='3';const isL2=kind==='indicator'&&levelEl.value==='L2';
 for(const id of ['line','badge'])document.getElementById(id).disabled=!isL2;document.getElementById('shape').disabled=kind!=='segment';const btnKind=kind==='round'||kind==='rectangle',sizeEl=document.getElementById('size');sizeEl.disabled=!(kind==='segment'||btnKind);sizeEl.querySelector('[value=Large]').disabled=btnKind;if(btnKind&&sizeEl.value==='Large')sizeEl.value='medium';const html=tabs({kind,level:levelEl.disabled?undefined:levelEl.value,count:+countEl.value,line:isL2?document.getElementById('line').value:'fixed',badge:isL2&&document.getElementById('badge').value==='1',size:document.getElementById('size').value,shape:document.getElementById('shape').value,panels:false});if(stage)stage.setHTML(html);else stage=mount('interactive',html);document.getElementById('feedback').textContent='当前：'+(kind==='segment'?'日':'全部')+'。演示内容不提交到服务器。'}
['kind','level','count','line','badge','size','shape'].forEach(id=>document.getElementById(id).addEventListener('change',render));render();


function layer(kind, label, labels, spec) {
 return {kind,label,inset:true,...spec,items:labels.map((text,i)=>({text,selected:i===0,tabindex:i===0?0:-1}))};
}
const assets=['股票','基金','理财'], status=['全部','盈利','亏损'];
const business=layer('indicator','业务',['持仓','交易','委托'],{level:'L2'});
const assetCursor=layer('secondary','资产类型',assets);
const assetButtons=layer('round','资产类型',assets,{size:'medium'});
const statusText=layer('text','盈亏状态',status,{level:'L4'});
const pair=(upper,lower)=>GJTabs.renderStack({label:upper.label+'与'+lower.label,upper,lower});
mount('plan-list',pair(assetCursor,layer('rectangle','盈亏状态',status,{size:'small'})));
mount('plan-account',GJTabs.renderStack({label:'账户总览',layers:[business,assetButtons,statusText]}));
mount('emphasis-good',pair(assetButtons,statusText));
mount('emphasis-bad',pair(layer('text','资产类型',assets,{level:'L4'}),layer('round','盈亏状态',status,{size:'medium'})));
mount('cursor-good',pair(business,layer('text','资产类型',assets,{level:'L3'})));
mount('cursor-bad',pair(business,assetCursor));
