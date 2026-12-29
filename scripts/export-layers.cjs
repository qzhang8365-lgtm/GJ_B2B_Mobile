#!/usr/bin/env node
/* 嵌入图层来源目录，可选用 Chromium 采集当前页面的图层 JSON。 */
const fs = require('fs');
const path = require('path');
const { embed } = require('./lib/layer-catalog.cjs');
const { preview } = require('./lib/layer-preview.cjs');

async function main() {
  const args = process.argv.slice(2);
  const options = { capture: false, check: false, strict: false, viewport: '375x812', state: 'current' };
  let filename;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (['--capture', '--check', '--strict'].includes(arg)) options[arg.slice(2)] = true;
    else if (['--viewport', '--state', '--out'].includes(arg)) {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(arg + ' 缺少取值');
      options[arg.slice(2)] = args[++i];
    } else if (arg.startsWith('--') || filename) throw new Error('未知参数：' + arg);
    else filename = path.resolve(arg);
  }
  if (!filename) throw new Error('用法：node scripts/export-layers.cjs <页面.html> [--check] [--capture --viewport 375x812 --state 状态名 --out 文件.json] [--strict]');
  const size = /^(\d+)x(\d+)$/.exec(options.viewport);
  if (!size || Number(size[1]) < 1 || Number(size[2]) < 1) throw new Error('viewport 需要使用宽x高，如 375x812');
  if (options.strict && !options.capture) throw new Error('--strict 需要与 --capture 一起使用');
  const original = fs.readFileSync(filename, 'utf8');
  const next = embed(require('./lib/color-source.cjs').normalizeHTML(original), options);
  if (options.check && original !== next) throw new Error('图层携带区块缺失或已过期：' + filename);
  if (!options.check && next !== original) fs.writeFileSync(filename, next);
  if (!options.capture) {
    console.log('图层来源区块已' + (options.check ? '校验' : '嵌入') + '：' + filename);
    return;
  }
  const { chromium } = require('playwright');
  const server = await preview(filename);
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: Number(size[1]), height: Number(size[2]) } });
    await page.goto(server.url(filename), { waitUntil: 'load' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const report = await page.evaluate(state => window.GJLayerExport.snapshot({ state }), options.state);
    const output = path.resolve(options.out || filename.replace(/\.html?$/i, '') + '.layers.json');
    if (output === filename) throw new Error('JSON 输出不能覆盖 HTML 页面');
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ output, layers: report.layers.length, tokens: Object.keys(report.tokens).length,
      components: Object.keys(report.components).length, issues: report.issues.length }));
    if (options.strict && report.issues.length) process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
