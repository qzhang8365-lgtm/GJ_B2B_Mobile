#!/usr/bin/env node
'use strict';
// Audit source templates, not pre-annotated validation HTML. No browser or plugin required.
const fs = require('./lib/references.cjs');
const path = require('node:path');
const {buildCatalog} = require('./lib/layer-catalog.cjs');
const {annotate} = require('./lib/figma-protocol.cjs');
const read = file => JSON.parse(fs.readFileSync(path.resolve(__dirname,'../references/components',file),'utf8'));

// These examples describe an internal slot, a separate decoration or a usage
// fragment. They have no independent member. New unhandled templates fail.
const fragments = {
  'index-bar':'anchor', navbar:'backText action', tabbar:'dot', tabs:'panel', listbar:'avatar',
  searchbar:'highlight area', stepper:'limitedMessage', datepicker:'rangeDays', filter:'sheetBody',
  image:'viewerCount', 'file-list':'action', empty:'centered', loading:'listEnd', table:'fromPreview_table_num',
  'info-list':'tip identity', card:'arrow', 'ai-chat':'fromPreview_ai_sr',
  markdown:'table fromPreview_ai_table_track fromPreview_ai_cell fromPreview_ai_code',
  chart:'axes fromPreview_chart_bar_label fromPreview_chart_radar_grid fromPreview_chart_radar_axis fromPreview_chart_radar_area fromPreview_chart_radar_dot fromPreview_chart_gauge_track fromPreview_chart_gauge_value fromPreview_chart_ring_track fromPreview_chart_ring_value fromPreview_chart_bar_group_chart_s2 plotViewport rangeNavigator'
};
function audit() {
  const catalog = buildCatalog(), problems=[], rows=[];
  const counts={member:0,children:0,compose:0,fragment:0,unhandled:0};
  for (const {id} of read('inventory.json').components) {
    if (id==='icon') {
      const icons = new Set(Object.values(catalog.icons).map(x=>x.figma?.componentKey).filter(k=>/^[0-9a-f]{40}$/.test(k)));
      if (!icons.size) problems.push('icon 缺少图标目录');
      rows.push({id,registeredIconKeys:icons.size});
      continue;
    }
    const examples = [];
    for (const [name,source] of Object.entries(read(id+'/mapping.json').markup)) {
      const html=annotate(source,catalog,true);
      if (annotate(html,catalog,true)!==html) problems.push(id+'/'+name+' 重复生成不稳定');
      const owners=new Set();
      for (const [,key] of html.matchAll(/\sdata-figma-key\s*=\s*['"]([^'"]+)['"]/g)) {
        const d=catalog.components[key]?.find(d=>d.kind==='component');
        if (!d || !/^[a-f0-9]{40}$/.test(key)) problems.push(id+'/'+name+' 未登记的成员 Key');
        else owners.add(d.component);
      }
      const mode=owners.has(id)?'member':owners.size?'children':html.includes(' data-figma-compose=')?'compose':
        fragments[id]?.split(' ').includes(name)?'fragment':'unhandled';
      if (mode==='unhandled') problems.push(id+'/'+name+' 没有映射策略');
      counts[mode]++;
      examples.push({name,mode,owners:[...owners]});
    }
    if (!examples.some(e=>e.mode==='member')) problems.push(id+' 没有可直接匹配本类成员的模板');
    rows.push({id,examples});
  }
  return {families:rows.length,counts,problems,rows};
}
if (require.main===module) {
  const report=audit();
  if (process.argv.includes('--json')) console.log(JSON.stringify(report,null,2));
  else {
    const {member,children,compose,fragment,unhandled}=report.counts;
    console.log(report.families+' 类（含独立图标目录），本类成员 '+member+'，嵌套其他组件 '+children+'，组合保留 '+compose+'，局部片段 '+fragment+'，未分类 '+unhandled);
    for (const issue of report.problems) console.error(issue);
  }
  if (report.problems.length) process.exitCode=1;
}
module.exports={audit};
