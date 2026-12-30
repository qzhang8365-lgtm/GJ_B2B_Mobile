# HTML 图层级来源携带

2026-11-11，适用于需追溯设计来源或回写 Figma 的生成页面。入口规则为 PR-039，沿用现有画幅和组件模板。

## 生成与采集

页面生成后运行现有命令，图标与图层来源会一起嵌入 HTML。

```sh
node scripts/embed-icons.cjs <页面.html> --no-statusbar
node scripts/export-layers.cjs <页面.html> --capture --viewport 375x812 --state default --out <页面.layers.json>
```

状态栏参数仍按 PR-034 / PR-035 选择。仅需补充图层来源时，运行 `node scripts/export-layers.cjs <页面.html>`。`--check` 校验嵌入内容与当前来源一致，`--capture --strict` 在采集报告含 issue 时返回非零退出码。采集脚本临时启动本机预览以读取 CSSOM，结束后关闭。

HTML 内含来源目录及 `GJLayerExport`。普通元素在加载和动态添加时获得 `data-gj-layer-id`，对应 JSON 的 `layers[].id`。需要跨重建识别的业务节点，生成时另给稳定的 `data-gj-layer` 名称；重载后的自动 ID 只用于当前文档关联。

交互后可在页面运行 `GJLayerExport.snapshot({state:'selected'})` 或 `GJLayerExport.download({state:'selected'})`，采集当时的内容、属性和生效来源。每个验收状态分别导出，不能用初始态代替展开、错误、选中等状态。`snapshot({includeHidden:false})` 可以仅导出未隐藏的图层，默认同时保留隐藏图层。

## 生成时的显式声明

这些属性是附加来源信息，组件 HTML 仍从 mapping 模板生成。支持 `attrs` 的模板通过该参数传入；其余模板在挂载后给现有根节点补充属性。

```html
<span data-gj-layer="account-label"
      data-gj-bindings='{"color":"color:Text/Secondary","textStyle":"typography:P5_CN-R"}'>账户</span>
```

Token 标识取 `<类别>:<Figma 原名>`，类别包括 `color`、`dimension`、`spacing`、`typography`、`effect`、`gradient`、`grid`。CSS 属性用原名，如 `color`、`padding-left`；整体样式分别用 `textStyle`、`effectStyle`、`paintStyle`、`gridStyle`。未知名称和类别不匹配会进入 issue。

显式登记变体时，在组件根节点声明 `data-gj-component="button"`、`data-gj-component-key="实际选中变体的完整 Key"`，并用 `data-gj-props` JSON 对象记录实际 Figma 属性。Key 必须取该分类 schema 的已登记记录；组件集 Key 会提示继续选择变体。已登记的变体属性自动带入，显式值与变体冲突会报 issue。文字、布尔、实例交换等业务属性须逐项填入 `data-gj-props`，HTML 的 `data-*` / `aria-*` 和控件当前值另行原样记录。HTML 参数名与 Figma 属性名按 mapping 对应，不自动视为同名。

布局容器及其需要重排的子项可在实际元素声明 `data-gj-layout='{"width":"fill","height":"hug"}'`。两轴独立，允许 `fixed`（固定）、`hug`（随内容）、`fill`（填充父级可用空间）。声明应与实际 CSS 及窄屏表现一致；未声明记录 `unspecified`，无效取值报 issue。浏览器解析出的像素宽高不能区分三种策略。

固定区域占位是布局还原的独立验收门禁：不因 Key 或文字覆盖校验通过而跳过。涉及吸顶、固定导航、页签及底栏时按 [固定区域导入验收](generation-verification.md#固定区域占位与-figma-导入验收2026-12-30) 核对流内占位、主体边界及实际 Figma 导入回读。

## HTML 导入协议

两条原有命令 `embed-icons.cjs`、`export-layers.cjs` 共用转换器。交付原型仍按原流程运行前者并以相同参数加 `--check` 复核。后者可独立补图层来源或采集 JSON。生成端只维护一套来源，图层导出接口和 JSON 版本不变。

| 移动端来源 | 写入 HTML |
| --- | --- |
| 本端组件库登记的具体变体 Key，或由分类、节点及轴唯一定位的变体 | `data-figma-key` |
| schema 中该变体的轴值 | `data-figma-props` |
| `data-gj-props` 中其余真实属性及已确认的图标交换 | `data-figma-overrides`，布尔值保持布尔类型，保留完整属性地址 |
| 已核实的子实例及内部节点命令 | 原样保留 `data-figma-children`、`data-figma-nodes` 数组，必须使用真实 targetNodeId |
| 内容无法完整还原 | 在容器上写 `data-figma-compose` 及具体原因，保留子层，不把业务 DOM 序号当作母版地址 |

显式属性优先。不要同时手写两套相互矛盾的声明。已有手写 PC 字段会保留，自动生成的字段由 `data-gj-h2f` 标记，改来源后重新执行脚本。组件集 Key、未登记 Key、变体冲突或无法唯一定位时不得猜测，先保留 HTML，检查报错后需补齐来源。仅有 `data-gj-content` 而没有可执行覆盖地址时保留组合。声明确切图标槽位时沿用 `data-gj-icon-slot`，默认相同不重复交换。简单纯文字按钮、文字按钮、标签和开关支持从模板自动匹配。其他组件及复杂结构请显式声明，图层报告里的自动识别不等于允许整件替换。

交互页面在更新状态时同步更新原有 Key 和属性，或使用可自动匹配的模板。动态挂载、文案修改及开关事件会重新同步。仅直接改 JS 属性而没有 DOM 变动或事件时，可调用 `GJLayerExport.syncFigma()` 再采集。使用同事 v2.64 插件时，推荐选择 B 端移动，按真实画幅提供独立手机容器。带业务脚本的页面会在 Key 属性等号前保留空格，以免 v2.64 的静态页探测跳过交互，避免二次压缩改写。导入独立 HTML 时须内联所需样式与资源，或把 HTML 和相对路径的资源放在同一个 ZIP。按实际页面验证首屏与交互态。

## 图层 JSON 契约

格式标识为 `gj-design-skill/layer-export/v1`。

| 字段 | 内容 |
| --- | --- |
| `source` | 页面地址、标题、技能版本、来源文件 SHA-256 和目录指纹 |
| `viewport` / `state` | 采集宽高、根字号、像素比、滚动位置及状态名 |
| `layers` | DOM 元素、文本节点、before/after 伪元素及父子关系 |
| `computedStyle` / `rect` | 浏览器当时的全部标准计算样式与边界，长度为实际 CSS px |
| `parentPosition` / `parentPositions` | 元素、各文字片段相对直接父元素边框盒左上角的实测视口边界差值，单位 CSS px |
| `layout` | 元素布局类型、Flex 方向与换行、Grid 轨道与自动流、行列间距、四边内边距、对齐、宽高策略与限制、定位方式、滚动范围及裁切相关样式 |
| `bindings` | 属性所用的 Token、CSS 原始表达式、生效选择器、当前值和绑定处理方式 |
| `styleReferences` | 当前样式类关联的 Text / Effect Style Key，以及被其他声明覆盖的属性 |
| `component` / `icon` | 已登记的母版来源、实际变体属性、显式业务属性和图标资源来源 |
| `tokens` / `components` | 本次用到的登记记录，包括 Figma 文件、ID、Key、原值、模式和别名链 |
| `issues` | 未声明组件、未知 Key/Token、变体属性冲突、不可读样式表及未覆盖图层等 |

文本节点用 `styleOwnerId` 指向文字实际所在元素，保留完整文字与每段边界矩形；混排文字仍按各自 DOM 子节点记录。伪元素记录计算样式和生成内容，矩形为 null。表单保存当前值与 checked 等状态，密码和文件输入值留空。

原有字段与 v1 标识保留。父级偏移包含当前滚动、吸顶、变换后的视觉结果；旋转等变换下仍是轴对齐包围盒之差。根元素、没有布局盒的元素或父级没有布局盒时为 null。文本每个片段独立记录，伪元素仍无独立可测坐标。

`layout` 中方向和换行取生效 Flex 样式；Grid 单独记录轨道和自动流，普通布局标为 `other`。间距和对齐保留 CSS 值（如 `normal`、百分比和分布对齐），实际可见间距按矩形核对。滚动记录当前偏移、可视尺寸、内容尺寸、两轴 overflow 和 clip-path；在父级滚动后，`parentPosition` 随画面变化。Fixed、sticky、变换、复杂 Grid 和轴向裁切需结合计算样式及实测位置解释。

## 来源判定与回写使用

CSS 来源由浏览器原有级联决定，支持继承、局部变量别名、媒体查询、`!important` 和 cascade layer。采集期间临时追踪规则，完成或失败时恢复。直接量值、颜色相同和相似组件外观均不作为来源推断依据。

- `status=css-source` 来自当前 CSS 声明。`bindingPolicy=direct-token` 表示直接变量引用；仍须按原值与实际值的差异核对适配缩放及字号下限。
- `review-expression` 用于 `calc()`、`max()`、fallback、多 Token 或复合声明。保留表达式供回写器判断，不能把表达式中的某个基础 Token 直接套回去替代最终值。
- `status=declared` 来自生成者声明，`review-declaration` 要核对计算样式是否符合所声明的样式。`actualSources` 保留 CSS 的实际来源；声明与实际同类来源不一致时列入 issue。声明本身不证明应用结果一致。
- 正在动画中的图层标为 `review-animation`。需要重建稳定状态时，先结束或暂停动画再采集。
- 组件内部图标按 `inherit-parent-unless-explicit-swap` 处理，默认继承父母版。独立图标可按来源 Key 查询母版，显式替换继续遵循 `icons/USAGE.md` 的双引用约定。

回写器必须读取 JSON 并按 `data-gj-layer-id` 对应实际图层，再应用 Variable 或 Text / Effect / Paint Style。普通 HTML 导入工具是否保留自定义属性需单独验证，不能据导入后的视觉相同判断绑定成功。当前模块负责携带与采集，Figma 写入和绑定后的读回核验由后续回写流程执行。

### 自动映射与缺口判定

标准 HTML Button 未显式声明来源时，导出按 mapping 中的类名、状态、文字及图标位置匹配登记的变体。只有唯一匹配时才写入 `component.key` 和实际属性。带图标的按钮另输出 `instanceSwaps`，记录插槽属性名、实际图层及图标库 Key；未解析图标会报 issue。图标按钮的无障碍名称保存在原始属性中。显式声明优先。

个股诊断所用组件也支持自动映射。先按 DOM 确认组件集，再用该组件集内的实际属性唯一匹配变体 Key。已显式登记的组件继续优先使用原声明。

| 组件 | 自动采集范围 |
| --- | --- |
| Navbar | 标准左 / 中 / 右槽。按箭头、返回文字、副标题、右操作匹配变体，输出实际文字和出现的图标槽。右侧超过一个操作时留人工复核。 |
| Tabs | 次级页签组及其单项、圆角按钮式、三项分段控制。保留标签和选中索引；有已登记文字属性的单项或分段同时输出实际属性值。 |
| Tag | 标准小号 / 中号标签。取颜色、风格、形状、实际文案和出现的图标槽。 |
| Metric | 标准 Metric_Stat 采集对齐、标签位置、颜色、信息图标、单位及实际文字。灰色指标组合保留外层及子指标的对应关系；数字 n6 等网页字号记入 presentation，无需另找一个 Figma 变体。 |

图标记录区分沿用母版的绑定、已解析的实例交换和待复核项。沿用绑定时输出图标库 Key 及实际本地绑定；未渲染的默认槽只保留在母版来源中。固定信息图标与其登记不符时提示复核。灰色指标组合的子层关系用于定位组件内部内容，不能据此自动叠加一个重复实例。

其他标准写法的 DOM 映射按实际模板与部件选择登记。对于组合根、业务变体和仅靠 DOM 无法辨认的写法，生成时可使用统一的无 Key 声明：

- `data-gj-component` 用技能组件分类名。可选 `data-gj-figma-node` 指定已登记母版节点或组件集节点。
- 指定母版节点时校验声明属性与该变体的轴值。指定组件集节点，或只给分类名时，`data-gj-props` 必须包含实际变体全部轴值并唯一匹配。实际文字和布尔属性仍写入 `data-gj-props`；无独立文字属性时通过原文字图层或 `data-gj-content` 保留。无匹配与多匹配单独报 issue。
- 对已登记的实例交换属性，在实际图标节点写 `data-gj-icon-slot`，值为 Figma 属性原名，资源仍用图标清单中的文件或 `data-gj-icon`。检查图标库 Key、槽位存在和槽位唯一性；不满足时标记人工复核。
- 有显式变体 Key 时优先用显式声明。仅复用外壳的组合可只映射实际子部件，并保留组合关系；例如不足一整行的宫格与动态文件列表。

映射目录覆盖整个组件库，独立母版、集合内变体、业务子件和图标母版都可按登记节点解析。只有一款独立母版的分类可仅声明分类名，例如 Tooltip；有多个候选时声明节点或组件集及完整轴。组件集 Key 用于限定范围，实例应输出成员 Key。图库优先沿用清单或已确认的共享库绑定；共享 Key 未登记时，仅在移动端同名母版唯一且资产路径可明确对应时使用其本地 Key，并记录来源。

先补已登记母版的 HTML 映射并验证变体属性、文字和图标覆盖。遇到未映射项，依次核对登记、HTML 写法和既有组件的组合实现。只有向 Figma 源确认无对应母版或变体后，才列入组件补齐清单。

## 验收与覆盖边界

验收时检查未知引用、变体属性冲突、生效来源、样式覆盖项和所有交互状态。`--strict` 只检查已报告的 issue；还需人工逐项核对业务部件及原始数值来源。固定画幅按约定画幅及窄屏测试，响应式页面按现有断点测试。

跨域 CSSOM 无权限时报告不可读来源；双击 file 页面可能触发此限制，正式采集使用上述命令。iframe 内容在其文档内单独运行采集；Shadow DOM 和 canvas 内部图层尚未展开，均会报 issue。伪元素无独立 DOM 矩形，CSS 动画帧、JavaScript 事件监听函数、框架私有状态和任意原始 JS 对象未序列化。闭合 Shadow DOM 无法从页面外部识别其内部内容。

回归样本、脚本及结果位于 `planning/maintenance/layer-export/`。它们属于维护资料，发布包不随附。
