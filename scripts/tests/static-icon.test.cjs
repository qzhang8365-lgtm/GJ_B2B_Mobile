const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
test('静态图标可脱离脚本显示，重跑时保留脚本、现有 SVG 和模板',t=>{
  const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'gj-static-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'icon.html');
  const tag='<span class="gj-icon gj-icon-24" style="--gj-icon:url(../../assets/icons/iconfont/icf_Arrow_left.svg)">';
  const icon=tag+'</span>';
  const keep='<script>const icon=\''+icon+'\'</script><!-- '+icon+' -->'+tag+'<svg><rect/></svg></span>';
  fs.writeFileSync(file,'<html><head></head><body>'+icon+keep+'</body></html>');
  function run(...args){
    const r=spawnSync(process.execPath,[path.join(__dirname,'../embed-icons.cjs'),file,'--no-statusbar',...args],{encoding:'utf8'});
    assert.equal(r.status,0,r.stderr+r.stdout);
    return fs.readFileSync(file,'utf8');
  }
  const first=run();
  assert.ok(first.includes(keep));
  assert.match(first,/data-gj-icon="icf_Arrow_left" data-gj-static-icon=""><svg/);
  assert.equal((first.match(/data-gj-static-icon=/g)||[]).length,1);
  assert.ok(first.includes('.gj-inline-icon>svg{display:block;width:100%;height:100%'));
  assert.equal(run('--check')===first,true);
  assert.equal(run()===first,true);
  fs.writeFileSync(file,first.replace('iconfont/icf_Arrow_left.svg','iconfont/icf_Arrow_right.svg'));
  assert.match(run(),/data-gj-icon="icf_Arrow_right" data-gj-static-icon=""><svg/);
});

test('趋势的上涨、下跌和持平图形在无脚本时直接可用，重跑和动态切换不重复',async t=>{
  const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'gj-trend-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'trend.html');
  const trend=state=>'<span class="gj-m-trend is-'+state+'"><span>数值</span></span>';
  const skip='<script type="text/plain">'+trend('rise')+'</script><!-- '+trend('flat')+' -->';
  const raw='<html><head><style>html{font-size:100px}.gj-m-trend::before{content:"";background:red}</style></head><body>'+
    ['rise','decline','flat','empty'].map(trend).join('')+skip+'</body></html>';
  fs.writeFileSync(file,raw);
  function run(...args) {
    const cmd=spawnSync(process.execPath,[path.join(__dirname,'../embed-icons.cjs'),file,'--no-statusbar',...args],{encoding:'utf8'});
    assert.equal(cmd.status,0,cmd.stderr+cmd.stdout);
    return fs.readFileSync(file,'utf8');
  }
  const html=run();
  assert.ok(html.includes(skip));
  assert.ok(run()===html);
  assert.ok(run('--check')===html);
  const b=await require('playwright').chromium.launch();
  try {
    for(const javaScriptEnabled of [false,true]){
      const p=await b.newPage({offline:true,javaScriptEnabled});
      await p.setContent(html);
      const rows=p.locator('.gj-m-trend');
      const icons=()=>rows.evaluateAll(els=>els.map(el=>Array.from(el.querySelectorAll('svg'),svg=>[
        svg.dataset.gjIcon,svg.getBoundingClientRect().width,svg.getBBox().width>0,getComputedStyle(el,'::before').content])));
      const expected=['icf_Arrow_arrow-up-large','icf_Arrow_arrow-down-large','icf_Arrow_flat'].map(name=>[[name,16,true,'none']]);
      assert.deepEqual(await icons(),[...expected,[]]);
      if(javaScriptEnabled){
        await rows.first().evaluate(el=>{el.className='gj-m-trend is-decline';window.GJInlineIcons.refresh()});
        assert.deepEqual((await icons())[0],expected[1]);
        await rows.first().evaluate(el=>{el.className='gj-m-trend is-empty';window.GJInlineIcons.refresh()});
        assert.deepEqual((await icons())[0],[]);
      }
      await p.close();
    }
  } finally {await b.close()}
});

test('横排进度列表按状态交付线性箭头、文字样式和独立分隔线', async t=>{
  const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'gj-progress-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'stars.html');
  const {progressExpand,progressBlock}=require('../../references/components/chart/mapping.json').markup;
  const sample='<span class="gj-m-trend is-rise"><svg></svg>21%</span>';
  const input='<html><head><style>html{font-size:100px}:root{--ds-text-tiatery:#8d96a3}</style></head><body>'+
    sample+progressExpand+progressBlock+'<script type="text/plain">'+progressExpand+'</script></body></html>';
  fs.writeFileSync(file,input);
  function run(...args) {
    const cmd=spawnSync(process.execPath,[path.join(__dirname,'../embed-icons.cjs'),file,'--no-statusbar',...args],{encoding:'utf8'});
    assert.equal(cmd.status,0,cmd.stderr+cmd.stdout);
    return fs.readFileSync(file,'utf8');
  }
  const html=run();
  assert.ok(run('--check')===html && run()===html);
  assert.ok(html.includes('<script type="text/plain">'+progressExpand+'</script>'));
  const keys=Object.fromEntries(require('../../references/icons/manifest.json').icons.map(i=>[i.name,i.figma?.componentKey]));
  const b=await require('playwright').chromium.launch();
  try {
    for (const javaScriptEnabled of [false,true]) {
      const p=await b.newPage({offline:true,javaScriptEnabled});
      await p.setContent(html);
      const list=p.locator('.gj-m-chart-progress-list-inline');
      assert.equal(await list.locator('[data-figma-text-style-key]').count(),5);
      assert.equal(await list.locator('button:disabled [data-gj-progress-icon]').count(),0);
      assert.equal(await p.locator('.gj-m-chart-progress-head [data-gj-text-style="H5-CN-S"]').count(),0);
      const read=()=>list.locator('[data-gj-progress-icon]').evaluateAll(els=>els.map(el=>[
        el.dataset.figmaKey,el.textContent.length,getComputedStyle(el).maskImage,JSON.parse(el.dataset.figmaVariables).color.token]));
      const arrow=name=>[keys['icf_Arrow_'+name],1,'none','--ds-text-tiatery'];
      assert.deepEqual(await read(),[arrow('up'),arrow('right')]);
      if(javaScriptEnabled) {
        await list.locator('button').first().evaluate(el=>{el.setAttribute('aria-expanded','false');window.GJInlineIcons.refresh()});
        assert.deepEqual(await read(),[arrow('down'),arrow('right')]);
      }
      await p.close();
    }
  } finally {await b.close()}
  fs.writeFileSync(file,html.replace('data-expand="五星" aria-expanded="true"','data-expand="五星" aria-expanded="false"'));
  assert.ok(run().includes('data-gj-progress-icon="icf_Arrow_down" data-figma-key="'+keys.icf_Arrow_down+'"'));
});
