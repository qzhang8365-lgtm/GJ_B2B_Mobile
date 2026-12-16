/* 本页只编排虚构场景。模板和交互均由移动端基座提供。 */
(() => {
  const stage = document.getElementById('case-stage');
  const page = stage.dataset.component;
  const select = document.getElementById('case-mode');
  if(page==='stock-concept'){
    const summary=document.getElementById('summary');
    const choice=document.getElementById('stock-choice');
    const feedback=document.getElementById('feedback');
    const base=[
      {id:'ai',name:'AI',count:2,change:12},{id:'solar',name:'光伏',count:2,change:5.8},
      {id:'power',name:'电力',count:3,change:3.2},{id:'coal',name:'煤炭',count:2,change:-1.1}
    ];
    const other={id:'other',name:'其他',count:3,summary:true};
    const changes = [[3,-9,6,0,null],[-2,-4,-8,-3,-1],[0,0,0,0,0],[null,null,null,null,null],[3,-3,3,-3,3],[2,-5,1,0,null]];
    function preview(el,title,ready){
      el.addEventListener('phone:ready',({detail})=>ready(detail.doc.getElementById('case')));
      const app=GJPhone.mount(el,{html:'<div id="case"></div>',width:375,widths:[],height:'auto',fit:true,
        background:'var(--ds-background-container)',css:'#case{padding:var(--space-16) var(--space-8)}'});
      app.frame.title=title;
    }
    for(const [id,title,selected] of [['stock-default','默认态',null],['stock-selected','下跌概念选中态','coal']]){
      preview(document.getElementById(id),title,host=>{host.inert=true;GJStockConcept.mount(host,[...base,other],{selected})});
    }
    preview(stage,'股票概念色块交互演示',host=>{
      function drawStock(reset){
        const mode=select.selectedIndex;
        const items=mode===0?[...base]:changes[mode-1].map((change,i)=>({
          id:'ABCDE'[i],name:mode===6&&!i?'智能装备与先进制造产业链':'ABCDE'[i],count:i+2,change
        }));
        if(summary.checked)items.push(other);
        const cells=GJStockConcept.model(items).cells;
        const selected=reset?'':choice.value;
        choice.replaceChildren(new Option('未选中',''),...cells.map(x=>new Option(x.name,x.id)));
        const update=id=>{
          const cell=cells.find(x=>x.id===id);
          choice.value=cell?.id||'';
          feedback.textContent=cell?['已选中 '+cell.name,cell.count+' 只',cell.rate].filter(Boolean).join(' · '):'当前未选中概念';
        };
        update(selected);
        const group=GJStockConcept.mount(host,items,{selected:choice.value,onChange:update});
        const active=group.querySelector('[aria-pressed=true]');
        if(active)group.scrollLeft=Math.max(0,active.getBoundingClientRect().right-group.getBoundingClientRect().right);
      }
      select.onchange=()=>drawStock(true);
      choice.onchange=summary.onchange=()=>drawStock(false);
      drawStock(true);
    });
    return;
  }
  const R = (id, template, values) => GJMarkup.render(id, template, values);
  const title = (text, lv2=false) => R('card','header',{title:text,lv2});
  const card = (text,body) => R('card','card',{head:title(text),hasBody:true,body});
  const list = rows => R('info-list','list',{rows:rows.map(([label,value])=>({label,value}))});
  const fields = list([['产品类型','固定收益'],['到期日期','--'],['持有份额','0']]);
  const empty = (type,heading,desc) => R('empty','empty',{type,title:heading,desc});
  const tags = [['blue','定期开放'],['grey','中低风险']].map(([color,text])=>R('tag','tag',{color,text,small:true})).join('');
  function draw(doc) {
    const host=doc.getElementById('case'), mode=select?.selectedIndex || 0;
    switch(page) {
      case 'metric': {
        const rows=mode ? [['12,345,678.90元','到期金额'],['1.50%–5.00%','约定年化'],['0','持有天数'],[null,'累计涨跌幅']]
          : [['157起','预计到期收益(元)'],['1.50%或5.00%','约定年化'],['182天','产品期限'],['89天','持有时长']];
        const grid = R('metric','record',{items:rows.map(([num,label])=>({num,label,missing:num==null}))});
        host.innerHTML=card('产品概览',R('metric','grid',{n3:true,alignRows:true,items:[
          {num:'3.82%',size:'n4',label:'本期收益率'},{num:'2.41%',size:'n6',label:'基准收益率'},{num:'0%',size:'n6',label:'今日涨跌幅'}
        ]}))+card('期限与收益',grid);
        break;
      }
      case 'chart': {
        if (mode===2) { host.innerHTML=card('金额与收益率',empty('chart','暂无图表数据','请切换统计周期'));break; }
        const chart=R('chart','dual',{
          label:'蓝线为金额，紫线为收益率',left:['12,000','6,000','0'],right:['+6%','0%','-6%'],ticks:[0,50,100],
          series:[{s:1,points:'0,80 25,48 50,58 75,24 100,32'},{s:2,points:'0,60 25,64 50,35 75,48 100,12'}],
          dates:[{date:'12/01',x:0,edge:'is-start'},{date:'12/03',x:50},{date:'12/05',x:100,edge:'is-end'}],
          indicator: mode ? null : {x:50,dots:[{s:1,y:58},{s:2,y:35}]}
        });
        host.innerHTML=card('金额与收益率','<p class="gj-m-chart-unit">金额（元） / 收益率（%）</p>'+chart);
        break;
      }
      case 'info-list':
      case 'tag': {
        const name=mode===1?'稳健增利精选十二个月定期开放组合':'稳健组合';
        const head=R('info-list','identity',{name,code:mode===2?'':'001326',tags:mode===3?'':tags,keyText:'12,345.67'});
        host.innerHTML=R('card','card',{content:head+fields});
        break;
      }
      case 'card':
        host.innerHTML=card('产品信息',fields)+card('持有记录',R('card','level2',{content:title('首次申购',true)+list([['确认日期','2026-10-16'],['金额（元）','18,000.00']])}));
        break;
      case 'empty':
        host.innerHTML=card('产品列表',empty(...[['empty','暂无数据','有记录后将在此展示'],['search','未找到匹配的产品','请调整筛选条件'],['permission','暂无查看权限','请联系管理员']][mode]));
        break;
    }
  }
  stage.addEventListener('phone:ready',({detail})=>draw(detail.doc));
  const app=GJPhone.mount(stage,{html:'<div id="case"></div>',widths:[320,375,420,768],fit:true,
    css:'#case{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-card-l1-gap);padding:var(--space-page-margin-x)}'});
  for(const el of [select,document.getElementById('summary')]) el?.addEventListener('change',()=>draw(app.doc));
})();
