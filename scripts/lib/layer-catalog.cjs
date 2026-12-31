/* Figma 来源只取技能登记文件，数值相同不作为绑定依据。 */
const fs = require('./references.cjs');
const path = require('path');
const crypto = require('crypto');
const figma = require('./figma-protocol.cjs');
const ROOT = path.resolve(__dirname, '../..');

function buildCatalog() {
  const read = name => JSON.parse(fs.readFileSync(path.join(ROOT, name), 'utf8'));
  const pack = read('references/tokens/gj-b2b-mobile.tokens.json');
  const catalog = { version: 1, skillVersion: read('package.json').version,
    tokens: {}, cssVariables: {}, styles: {}, components: {}, componentRoots: {}, icons: {} };
  const sources = new Map();
  function recordSource(name) {
    sources.set(name, crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, name))).digest('hex'));
  }
  for (const [filename, expected] of Object.entries(pack.meta.sourceHashes)) {
    recordSource(filename);
    if (sources.get(filename) !== expected) throw new Error('Token 机器包已过期，请先重建：' + filename);
  }
  recordSource('references/tokens/gj-b2b-mobile.tokens.json');
  recordSource('assets/scripts/gj-m-layer-export.js');
  recordSource('scripts/lib/layer-catalog.cjs');
  recordSource('scripts/lib/figma-protocol.cjs');
  recordSource('scripts/lib/figma-style.cjs');
  function token(kind, name, item) {
    const id = kind + ':' + name;
    const ref = { id, kind, name, value: item.value, resolvedValue: item.resolvedValue, aliasOf: item.aliasOf,
      mode: item.mode, publication: item.publication, cssValue: item.cssValue,
      cssVariable: item.cssVariable, cssVariables: item.cssVariables,
      figma: item.figmaKey ? { fileKey: item.source?.fileKey, id: item.figmaId, key: item.figmaKey } : null };
    if (kind === 'typography') ref.design = { fontFamily: item.fontFamily, fontSize: item.fontSize,
      lineHeight: item.lineHeight, fontWeightName: item.fontWeightName, letterSpacing: item.letterSpacing };
    if (kind === 'effect') ref.design = item.effects;
    if (kind === 'gradient') ref.design = item.paints;
    if (kind === 'grid') ref.design = item.layoutGrids;
    if (item.cssClass) ref.styleProperties = Object.keys(item.cssDeclarations || item.cssVariables || {});
    catalog.tokens[id] = ref;
    const variables = [item.cssVariable, ...Object.values(item.cssVariables || {})].filter(Boolean);
    for (const variable of variables) catalog.cssVariables[variable] = id;
    if (item.cssClass) catalog.styles[item.cssClass] = id;
  }
  for (const [name, item] of Object.entries({ ...pack.color.primitive, ...pack.color.semantic })) token('color', name, item);
  for (const [name, item] of Object.entries(pack.dimension)) token('dimension', name, item);
  for (const [name, item] of Object.entries(pack.spacing.semantic)) token('spacing', name, item);
  for (const [name, item] of Object.entries(pack.typography.styles)) token('typography', name, item);
  for (const kind of ['effect', 'gradient', 'grid']) {
    for (const [name, item] of Object.entries(pack[kind])) token(kind, name, item);
  }

  const components = path.join(ROOT, 'references/components');
  for (const component of fs.readdirSync(components).sort()) {
    const mappingFile = 'references/components/' + component + '/mapping.json';
    if (fs.existsSync(path.join(ROOT, mappingFile))) {
      const name = read(mappingFile).prototypeClass;
      if (typeof name === 'string' && /^gj-m-[\w-]+$/.test(name)) catalog.componentRoots[name] = component;
      recordSource(mappingFile);
    }
    const filename = 'references/components/' + component + '/schema.json';
    if (!fs.existsSync(path.join(ROOT, filename))) continue;
    const schema = read(filename);
    recordSource(filename);
    let source = schema.source;
    if (typeof source === 'string' && source.endsWith('.json')) {
      const sourceFile = 'references/components/' + component + '/' + source;
      source = read(sourceFile);
      recordSource(sourceFile);
    }
    const fileKey = source?.fileKey || source?.figmaFile || schema.keyRegistration?.fileKey;
    const componentNodeId = value => {
      if (!value) return undefined;
      return [value.nodeId, value.node, value.id, value.set, value.componentSet, value.figmaSet]
        .find(id => typeof id === 'string' && /^\d+:\d+$/.test(id));
    };
    const defaultSlots = [];
    function findDefaults(value) {
      if (!value || typeof value !== 'object') return;
      if (value.defaultFigmaComponent && value.figmaProperty) defaultSlots.push({ property: value.figmaProperty, ...value.defaultFigmaComponent });
      for (const child of Object.values(value)) findDefaults(child);
    }
    findDefaults(schema);
    function visit(value, pointer, owner = {}) {
      if (!value || typeof value !== 'object') return;
      if (value.componentSetKey) owner = value;
      const key = value.componentKey || value.componentSetKey;
      const nodeId = componentNodeId(value);
      if (key && nodeId) {
        const definition = { component, fileKey, nodeId, key, name: value.name,
          setNodeId: value.properties ? value.setNodeId || componentNodeId(owner) ||
            (source?.componentSetKey ? componentNodeId(source) : undefined) : undefined,
          kind: value.componentSetKey ? 'componentSet' : 'component',
          properties: value.properties && Object.values(value.properties).every(v => typeof v !== 'object') ? value.properties : null,
          textProperties: value.textProperties,
          axisInstanceNodeId: value.axisInstanceNodeId,
          defaultInstanceSwaps: value.defaultInstanceSwaps || owner.defaultInstanceSwaps ||
            (value.properties && source?.defaultInstanceSwaps) || defaultSlots,
          fixedIconBindings: (value.fixedIconBindings || owner.fixedIconBindings || []).filter(ref => !ref.variantNodeIds || ref.variantNodeIds.includes(nodeId)),
          source: filename + '#' + pointer };
        if (!catalog.components[key]) catalog.components[key] = [];
        catalog.components[key].push(definition);
      }
      for (const [name, child] of Object.entries(value)) {
        if (['boundComponent', 'libraryComponent', 'referencedComponents', 'defaultFigmaComponent',
          'defaultInstanceSwaps', 'fixedIconBindings', 'iconComponents'].includes(name)) continue;
        visit(child, pointer + '/' + name.replace(/~/g, '~0').replace(/\//g, '~1'), owner);
      }
    }
    visit(schema, '');
  }

  const localIcons = new Map();
  const libraryIcons = new Map();
  function indexIcon(index, name, ref) {
    if (!name || !ref?.componentKey) return;
    if (!index.has(name)) index.set(name, new Map());
    index.get(name).set(ref.componentKey, ref);
  }
  function uniqueIcon(index, name) {
    const matches = index.get(name);
    return matches?.size === 1 ? matches.values().next().value : null;
  }
  for (const definition of Object.values(catalog.components).flat()) {
    if (definition.component === 'icon') indexIcon(localIcons, definition.name, {
      fileKey: definition.fileKey, nodeId: definition.nodeId, componentKey: definition.key
    });
    for (const binding of [...definition.defaultInstanceSwaps, ...definition.fixedIconBindings]) {
      const ref = binding.libraryComponent;
      if (binding.boundComponent?.name && ref) indexIcon(libraryIcons, binding.boundComponent.name, ref);
    }
  }

  for (const filename of ['manifest', 'business-manifest', 'file-manifest', 'glass-manifest', 'motion-manifest']) {
    const source = 'references/icons/' + filename + '.json';
    const data = read(source);
    recordSource(source);
    for (const icon of data.icons || []) {
      const localName = filename === 'glass-manifest' ? 'glassicon/' + icon.name
        : filename === 'file-manifest' ? 'file/' + icon.name.replace('-', '/') : icon.name;
      const localFigma = uniqueIcon(localIcons, localName);
      const libraryFigma = uniqueIcon(libraryIcons, localName);
      const ref = icon.figma ? { ...icon.figma, fileKey: icon.figma.fileKey || data.source?.figmaFileKey }
        : libraryFigma || localFigma;
      const item = { name: icon.name, source, figma: ref, localFigma,
        figmaSource: icon.figma ? 'manifest' : libraryFigma ? 'registered-library-binding' : localFigma ? 'mobile-icon-library' : null };
      for (const name of [icon.name, icon.file, icon.png].filter(Boolean)) catalog.icons[name] = item;
      if (icon.scope) catalog.icons['business/' + icon.scope + '/' + icon.name] = item;
    }
  }
  catalog.sources = Object.fromEntries(sources);
  catalog.fingerprint = crypto.createHash('sha256').update(JSON.stringify(catalog)).digest('hex');
  return catalog;
}

function embeddedBlock(data = buildCatalog()) {
  const catalog = JSON.stringify(data).replace(/</g, '\\u003c');
  const runtime = fs.readFileSync(path.join(ROOT, 'assets/scripts/gj-m-layer-export.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
  return '<!-- gj-m-layers:start -->\n<script type="application/json" id="gj-m-layer-catalog">' + catalog + '</script>\n<script>' + runtime + '\n' + figma.runtime + '</script>\n<!-- gj-m-layers:end -->';
}

function embed(html, { check = false } = {}) {
  const data = buildCatalog();
  html = figma.annotate(html, data, check);
  const block = embeddedBlock(data);
  const start = '<!-- gj-m-layers:start -->';
  const end = '<!-- gj-m-layers:end -->';
  if (html.includes(start) !== html.includes(end)) throw new Error('图层携带区块标记不完整');
  if (html.includes(start)) return html.replace(/<!-- gj-m-layers:start -->[\s\S]*?<!-- gj-m-layers:end -->/, () => block);
  if (!/<\/body>/i.test(html)) throw new Error('页面缺少 </body>');
  return html.replace(/<\/body>/i, () => block + '\n</body>');
}

module.exports = { buildCatalog, embeddedBlock, embed };
