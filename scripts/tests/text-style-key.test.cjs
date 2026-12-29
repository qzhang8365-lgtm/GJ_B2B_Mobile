const test=require('node:test'), assert=require('node:assert/strict');
const {readStyles,markTextStyles}=require('../lib/text-style-key.cjs');
const styles=readStyles(), entries=Object.entries(styles);
const [name,s]=entries.find(([,v])=>v.figmaKey && !v.figmaExtractedFontFamily && (!v.figmaBindingStatus||v.figmaBindingStatus==='source-match'));
test('explicit author-selected style generates exact local Key without changing markup or second run',()=>{
 const src='<h3 data-gj-text-style="'+name+'" class="'+s.cssClass+'">审批</h3>';
 const result=markTextStyles(src,styles);
 assert.deepEqual(result.issues,[]);assert.equal(result.html,src.replace('>审批',' data-figma-text-style-key="'+s.figmaKey+'">审批'));
 assert.equal(markTextStyles(result.html,styles).html,result.html);
});
test('unmarked and raw script/comment examples are unchanged',()=>{
 const html='<span class="'+s.cssClass+'">text</span><!-- <span data-gj-text-style="'+name+'">x</span> --><script>const s=\'<p data-gj-text-style="'+name+'">x</p>\'</script>';
 assert.deepEqual(markTextStyles(html,styles),{html,issues:[]});
});
test('wrong-platform / wrong key / duplicate / conflicting style rejected',()=>{
 const other=entries.find(([n,v])=>n!==name && v.cssClass)?.[1];
 for (const html of ['<p data-gj-text-style="UNREGISTERED">x</p>','<p data-gj-text-style="'+name+'" data-figma-text-style-key="'+'0'.repeat(40)+'">x</p>','<p data-gj-text-style="'+name+'" data-gj-text-style="other">x</p>','<p data-gj-text-style="'+name+'" class="'+other.cssClass+'">x</p>']) {
  const r=markTextStyles(html,styles);assert.equal(r.html,html);assert.equal(r.issues.length,1);
 }
});
test('each of the 30 verified local styles produces its own Key',()=>{
 assert.equal(entries.length,30);
 assert.equal(new Set(entries.map(([,v])=>v.figmaKey)).size,30);
 for(const [n,v] of entries){
  const out=markTextStyles('<span data-gj-text-style="'+n+'">1</span>',styles);
  assert.deepEqual(out.issues,[]);assert.ok(out.html.includes('data-figma-text-style-key="'+v.figmaKey+'"'));
 }
});
test('font and library mismatches remain blocked even when a key exists',()=>{
 for (const delta of [{figmaExtractedFontFamily:'Other'},{figmaBindingStatus:'source-library-mismatch'},{figmaBindingStatus:'source-font-conflict'}]){
   const src='<span data-gj-text-style="'+name+'">123</span>';
   const r=markTextStyles(src,{[name]:{...s,...delta}});assert.equal(r.html,src);assert.equal(r.issues.length,1);
 }
});
