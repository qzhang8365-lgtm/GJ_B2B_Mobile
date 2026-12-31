'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {markEntries} = require('../lib/entry-handoff.cjs');
const {readRegistry,markVariableKeys} = require('../lib/variable-key.cjs');
const {readStyles,markTextStyles} = require('../lib/text-style-key.cjs');
const registry=readRegistry(), styles=readStyles();
function generate(html) {
  const text=markTextStyles(markEntries(html,registry),styles);
  assert.deepEqual(text.issues,[]);
  const vars=markVariableKeys(text.html,registry);
  assert.deepEqual(vars.issues,[]);
  return vars.html;
}
const head=`<div class="pk-entry-meta" data-gj-variable-tokens='{"gap":"--space-8","color":"--ds-text-tiatery"}'>`;
const badge='<span class="gj-m-tag gj-m-tag-small">紧急</span>';
test('工作台及超时列表的样式与颜色逐个落在文字层，保留间距和原生标签',()=>{
  const old=markVariableKeys(head,registry).html;
  const source='<p class="pk-entry-title">网点</p><p class="pk-entry-desc">描述</p>'+old+badge+
    '<span>李明</span> <span class="">06-29</span><span class="is-alert">超时</span></div>';
  const html=generate(source);
  assert.ok(html.includes(badge));
  for (const [name,count] of [['H4-CN-S',1],['P3_CN-R',1],['P5_CN-R',3]])
    assert.equal(html.split('data-figma-text-style-key="'+styles[name].figmaKey+'"').length-1,count);
  assert.match(html,/<div class="pk-entry-meta" data-gj-variable-tokens='{"gap":"--space-8"}'/);
  assert.equal(html.split(registry.tokens['--ds-text-tiatery'].key).length-1,2);
  assert.ok(html.includes(registry.tokens['--ds-feedback-error-rise'].key));
  assert.equal(generate(html),html);
});
test('不根据外观猜样式，不改脚本、未知结构、手写样式或冲突 Key',()=>{
  const sample=head+'<span>姓名</span></div>';
  const keep='<script>const tpl=\u0060'+sample+'\u0060</script><!--'+sample+'--><span>李明</span>'+
    head+'<span><b>说明</b></span></div>'+head+'姓名<span>日期</span></div>';
  assert.equal(markEntries(keep,registry),keep);
  const custom=generate('<p class="pk-entry-desc" data-gj-text-style="P5_CN-R">说明</p>');
  assert.ok(custom.includes(styles['P5_CN-R'].figmaKey));
  const bad=markVariableKeys(sample,registry).html.replace(registry.tokens['--ds-text-tiatery'].key,'invalid');
  assert.equal(markEntries(bad,registry),bad);
  assert.ok(markVariableKeys(markEntries(bad,registry),registry).issues.length);
});
