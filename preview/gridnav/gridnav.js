/* Documentation demo only; not a production component API. */
const labels=['日程安排','交易记录','行业分析','资产总览','业务审批','项目管理','费用管理','数据报表','风险监控','客户管理','消息中心','全部功能','资料管理','投资管理'];
const icons=['day','trade','industry','assetCustody','businessProcessing','platformApplication','valuationAccounting','data','risk','account','message','menu','fileaccess','investmentManage'];
GJMarkup.root=''; // Phone previews resolve assets from the Skill root.
function grid(columns,count,mixed=false,start=0,state='default'){
  const items=Array.from({length:count},(_,offset)=>{
    const index=start+offset;
    return {label:mixed?labels[index%labels.length]:'宫格标题',icon:mixed?icons[index%icons.length]:'investmentManage',
      pressed:state==='pressed',disabled:state==='disabled',loading:state==='loading'};
  });
  return GJMarkup.render('gridnav','gridnav',{cols:columns,items});
}
function mount(id,html){return GJPhone.mount(document.getElementById(id),{html,css:'.page{padding:.16rem 0;background:var(--ds-background-container)}',width:375,widths:[],height:'auto',fit:true,zoom:1,background:'var(--ds-background-container)'})}
for(const [columns,rows] of [[3,1],[3,2],[4,1],[4,2],[5,1],[5,2]]){const id=`v${columns}${rows}`;document.getElementById('variants').insertAdjacentHTML('beforeend',`<article class="example"><span class="docs-stage-label">${columns} 列 × ${rows} 行 · ${columns===5?'Small · 36':'Medium · 40'} 图标 · P5_CN-R 文字</span><div id="${id}" class="demo"></div></article>`);mount(id,grid(columns,columns*rows))}
mount('business',grid(4,8,true));mount('partial',grid(4,7,true));
let interactive;
function render(){const c=+document.getElementById('columns').value,r=+document.getElementById('rows').value,n=Math.max(1,Math.min(30,+document.getElementById('count').value||1));const size=c*r,pages=Math.ceil(n/size);let html='<div class="gj-m-gridnav-pages" tabindex="0" role="region" aria-label="宫格分页，左右方向键切换">';for(let p=0;p<pages;p++){html+=grid(c,Math.min(size,n-p*size),true,p*size,document.getElementById('state').value)}html+='</div>';if(pages>1)html+=`<div class="gj-m-gridnav-indicators" aria-hidden="true">${Array.from({length:pages},(_,i)=>`<i class="${i===0?'is-active':''}"></i>`).join('')}</div>`;if(interactive)interactive.setHTML(html);else interactive=mount('interactive',html)}
const target=document.getElementById('interactive');target.addEventListener('phone:ready',({detail:{doc}})=>{const track=doc.querySelector('.gj-m-gridnav-pages');let startX=0,startY=0,moved=false;track.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY;moved=false});track.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-startX,e.clientY-startY)>8)moved=true});track.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();return}const b=e.target.closest('button');if(b)document.getElementById('feedback').textContent=`已选择「${b.textContent}」——演示页面，不执行业务跳转。`});track.addEventListener('scroll',()=>{const p=Math.round(track.scrollLeft/track.clientWidth);doc.querySelectorAll('.gj-m-gridnav-indicators i').forEach((el,i)=>el.classList.toggle('is-active',i===p));track.querySelectorAll('nav').forEach((nav,i)=>nav.inert=i!==p)},{passive:true});track.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();track.scrollBy({left:track.clientWidth*(e.key==='ArrowRight'?1:-1),behavior:'smooth'})});track.querySelectorAll('nav').forEach((nav,i)=>nav.inert=i!==0)});
['columns','rows','count','state'].forEach(id=>document.getElementById(id).addEventListener('change',render));render();
document.getElementById('count').addEventListener('input',render);
