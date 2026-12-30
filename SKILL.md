---
name: gj-b2b-mobile-design-system
description: 为国金内部员工使用的 B 端移动端产品生成或检查页面、组件选型与高保真原型。适用于管理、项目跟踪、表单和人事流程等移动端任务；不适用于 PC 端规范、面向消费者的产品或推断真实前端组件库 API。
---

# 国金 B 端移动端设计系统

## 精简安装包的本地使用

若存在 `preview/pages.js`，直接打开 `preview/index.html` 进行离线预览，使用导航切换页面。组件清单中的 `preview/…/index.html` 是逻辑路径。增量验收继续使用原页面路径或组件 ID，按单页及实际资源判定影响范围。可用 `node scripts/lib/references.cjs preview/button/index.html` 读取原页面。图片与辅助图标按原路径生成，需要单独文件时用 `node scripts/lib/general-icons.cjs --extract <原路径> <新文件路径>` 按需提取。业务页面使用原有资源归档和内嵌流程，不复制预览合集。开发测试用例在源码工作区运行。

## 读取组件资料

先按下文的组件索引定位组件。安装包中如有 `references/guide-index.json`，本文件及规范里提到的 rules.md、mapping.json、schema.json、audit.md 等是逻辑路径。直接打开 `references/components/<id>/guide.md`，按原路径标题查找对应段落，保持任务规定的阅读顺序和范围。移动端的 colors、dimensions、controls、spacing-semantic、styles、typography 六份 Token 源数据按原路径收在 `references/tokens/sources.md`，统一 Token 包和目录索引仍可直接读取。

支持 Node 的环境可用 `node scripts/lib/references.cjs references/components/button/mapping.json` 单独读取原文，把参数换成索引中的任一原路径即可。无 Node 时直接按标题读 Markdown，不需要解包或加载全部组件。引用出处沿用原路径。遇到缺失或校验异常时报告具体路径。维护规范时在源码目录编辑原文件，合并文档由打包脚本生成。

## 范围与边界

服务于产品经理的原型生成与规范化，以及前端开发所需的设计说明、组件覆盖检查和页面还原。业务包括内部管理平台、项目跟踪、表单填写和人事流程。优先支持移动网页/H5；每次任务仍须确认实际运行容器与目标设备。iOS、Android 原生界面或其他容器的专属规则须另有依据，不将 H5 规则直接套用。

规范和 Figma 组件以 375×812 的 1 倍逻辑画板为设计基准；375×812不直接决定最终预览画幅；有参考原型时先识别展示画幅，局部替换按原画幅换算；新建H5且未指定固定画幅时才默认按目标屏宽响应式适配。生成 H5 页面或原型代码时先读 `references/quick-reference.md`（换算、间距、控件高度、圆角、字号下限、固定栏与容器的结论数值）；需要原因、例外或完整表格时再读 `references/h5-sizing-and-adaptation.md`（rem/px 换算、安全区、宽度分档与预览规则）；涉及控件高度细节时读 `references/h5-control-sizing.md`，涉及卡片与圆角时读 `references/h5-radius-and-containers.md`，涉及 320–359 宽度时再读 `references/h5-small-screen.md`。

不用于 PC 页面、消费者产品、无依据的品牌重设计，也不把原型 HTML/CSS 或示意组件名称当成真实前端组件库 API。

## 设计依据

- **Figma 设计源**：从[移动端设计规范](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/%E3%80%90%E7%A7%BB%E5%8A%A8%E7%AB%AF%E3%80%91%E6%96%B0%E7%89%88B%E7%AB%AF%E8%AE%BE%E8%AE%A1%E8%A7%84%E8%8C%83%EF%BC%88%E5%BB%BA%E8%AE%BE%E4%B8%AD%EF%BC%89?node-id=11-1610&t=q9r8eX4PXrTJKHn7-1)的相关节点核实视觉值、变量、组件变体与状态。该规范仍在建设中；仅将实际可访问、可核实的内容视为已确认依据，不从 PC 端移植尺寸或组件规则。
- **已提取的本地资料**：第一期基础 Token 位于 `references/tokens/`，保留 Figma 原名、来源与确认状态；按当前任务涉及的类别定点读取，不一次加载全部资料。组件资料见 `references/components/inventory.json`（各组件的 schema / mapping / rules / audit 及待确认项），原型基座为 `assets/styles/gj-b2b-mobile-components.css` 的 `gj-m-*` 类。页面模式见 `references/patterns/`：机器可读的选择依据在 `page-pattern-metadata.json`，通用约定在 `README.md`，各模式骨架与状态在对应 `.md`；7 个模式均已确认。
- **具体业务设计稿**：确定该业务的内容、流程、信息优先级和有证据的实例级差异；不自动改写通用组件定义。与通用规范冲突时记录节点和差异，先核实是否为已批准例外。
- **实现代码与真实前端组件库**：目前没有代码仓库或已确认的前端组件库 API。后续组件提取和实现可能由前端开发完成；届时由实际代码决定可用组件、属性、事件、版本及技术约束。本 skill 不创建或预设组件库。

来源冲突时，先核对平台、版本、节点和适用场景；仍无法判定则标记“待确认”并列出冲突证据。Figma 不证明代码 API，后续实现代码也不自动成为设计规范。不要以 PC 端规则、相似组件或单张截图填补缺口。

## 第 0 步：升级自检

正式工作前，在本 Skill 根目录默认执行 `bash scripts/check-update.sh`。无 Bash、断网或失败均继续任务；含 `.git` 的开发仓库直接跳过。12 小时内只检查一次，可用 `--force` 强制检查、`--check-only` 仅提示（会记录检查时间）。

输出“已更新到”后，重新读取更新后的 `SKILL.md` 与当前任务所需资料并继续当前任务，不重复第 0 步。输出“发现新版本但未自动升级”时，只需简短告知用户，不中断任务。

本地版本只读 `package.json`；最新版取移动端 GitHub Releases latest。更新前核验 ZIP 内版本与 Tag，整目录替换并保留 `node_modules`，旧版备份至 `~/.cache/gj-b2b-mobile-design-skill/`。

## 任务边界与规则优先级

先判定任务及展示模式，再选页面模式和适配策略；细则与冲突处理见 `references/page-rules.md` PR-034。

| 任务类型 | 默认允许修改 | 默认保留 |
| --- | --- | --- |
| 新建页面 | 按需求选择结构、组件与布局；未指定固定画幅的新建H5沿用响应式规则 | 用户明确的数据、流程与限制 |
| 按参考稿生成 | 用本技能组件实现参考结构；采用参考已有的固定或响应式展示模式 | 参考的画幅、区域树、字段、业务数据、导航及交互；缺失部分记录待确认 |
| 样式覆盖 / 组件替换 | 指定外观、Token和组件实现；允许不改变内部信息关系的局部适配（PR-036～038） | 画幅宽度、最大宽度、居中方式、设备外框、列数、区域顺序、字段数量、业务数据、导航关系、交互行为，以及内部行分组/同行/分区/操作位置 |
| 布局重构 / 响应式改造 | 按已授权范围调整画幅、结构、列数与断点 | 未授权变更的数据、字段、导航与交互 |

优先级：**用户明确要求 > 当前任务的参考原型保留约束 > 页面规则与组件规则 > 默认适配策略**。页面规则与组件规则内部仍按现有约定；保留约束不得撤销或阻止用户已经授权的结构调整，无需重复确认。混合任务逐区域记录授权边界。

局部替换不自动套用桌面撑满、多列或新外框。组件尺寸冲突先在约定画幅实测，不凭预判重排；按PR-036～038保留行分组和字段关系，优先局部可伸缩内容、已有紧凑变体或组件内滚动，完整保留重要数据和操作；确须改变整体画幅、区域结构或交互时，列出具体冲突、影响和建议方案，再请求尚未获得的确认，不受影响的工作继续执行。

## 颜色变量与导入检查

- 文字、背景、边框、图标按语义引用已登记的颜色 Token。优先单独写 color、background-color、border-color、fill、stroke。边框有单边差异时保留对应方向。自定义别名应能沿 var() 追溯到来源，不能按相同色值猜 Key。无母版绑定的间距和尺寸保留实测值。
- 渐变逐个保留色标来源，阴影保留颜色引用，伪元素单独检查。涉及混色、透明度或多个来源时保留表达式，不能把结果强绑到其中一个变量。自定义业务色单列说明。
- embed-icons.cjs 为内嵌样式和行内样式中可识别的边框、轮廓简写补齐独立颜色声明。--check 检查这些声明。外链样式和动态生成样式在源文件处理。交付时分别核查 CSS 来源、插件提取的各属性 token、Figma 实际绑定。组件 Key 命中或截图一致不能替代变量验收。插件未识别的来源列为待联调。
- 可用 `node scripts/audit-colors.cjs 文件.json` 复核插件 extractPage 的单页结果或移动端图层快照。前者按 RGBA 记录列出缺少 Token 的路径，含备用图层和重复项。后者检查已声明的颜色来源是否有 Key，并列出待确认表达式。结果只用于复核，不能当成实际 Figma 绑定数。

## 文字样式 Key 与静态导入验收

- 选定本端已登记的完整文字样式时，在实际文字承载元素标记 `data-gj-text-style="<规范样式原名>"`；交付运行 `embed-icons.cjs` 会从本端统一 Token JSON 补充 `data-figma-text-style-key`。不得根据相同字号/字重、页面宽度或另一端样式猜 Key。已经明确标注的 Key 冲突由 `--check` 拒绝；未标注的文字不自动绑定。
- TEXT Style Key 与独立字体变量 Key 是不同机制。样式 Key 命中不保证插件识别、库已发布、实际绑定或视觉一致。检查实际字号/行高/字重和字体来源；数字字体与源样式冲突时保留批准的网页样式，标记待核实。非 375 的移动端画幅要确认 Figma 实际目标尺寸与 rem 换算；不得因绑定而回退到 375 尺寸。
- 静态导入的渐变优先逐个保留真实色标 `var()`，单边边框只在其他边视觉不受影响时补通用 `border-color`。伪元素的 Token 若插件丢失，仅对明确确认的装饰性静态状态可使用 `scripts/lib/color-source.cjs` 的 `prepareStaticColorPlan(page, plan, {baselineScreenshot})`：指定 selector/pseudo/count/Token 声明，严格对比同条件截图，失败撤销；正式序列化输出须重新加载复验。不要修改网页站点、交互源、图标/内容/触控伪元素。无来源的业务尺寸/圆角或混色结果保留实测值。
- 验收分别报告声明来源、IR Key、Figma 实际绑定及视觉差异；明确区分有意固定值、无 Key、未提取、数值/字体冲突、未发布/无权限和未验证状态。不得将 IR 提取通过称为 Figma 绑定通过。


## 属性级显式变量 Key 交付协议

- 生成使用已登记语义变量的 HTML 时，将实际使用的属性和真实 Token 名在目标元素写入 `data-gj-variable-tokens='{"background-color":"--ds-background-container","border-radius":"<本端真实圆角 Token>"}'`。双端 `embed-icons.cjs` 通过本端变量登记表补出 `data-figma-variables`，每个属性为 `{token,key,type}`，其中 key 是真实 Figma Variable Key，type 是 COLOR/FLOAT；CSS 仍负责视觉。组件母版、文字样式原有 Key 协议不变，已有原生实例内部变量绑定优先保留。
- 明示属性级来源，不以数值匹配推导变量。同一个颜色/数值可有多个语义 Key；按声明的本端语义选择，禁止跨端复用同名 Key。四边间距/边框、各角圆角、row-gap/column-gap 分别声明；渐变单层色标使用 `background-image.stop[0]` 等，装饰伪元素例如 `::after.background-color`。混色、非直接来源、复杂表达式、无登记业务值保持原 CSS 并记录待插件适配；不要制造 Key。如修改来源需同步更新/删除过期输出字段再生成。
- `node scripts/embed-icons.cjs <页面.html> --check` 校验生成的属性 Key。可用 `node scripts/lib/variable-key.cjs <页面.html> --render --width=375`（PC 换成实际画幅）在 Chromium 对照明示 Token 的 CSS 实测值；这不等同于证明真实 CSS 胜出声明关联或 Figma 建图绑定。未声明属性、未观测状态和不匹配字段不可计入通过。动态 DOM 应在冻结/导入前明确生成标记并复验，不把初始静态标记扩展为未经验证的动态状态。

## 业务文字覆盖与导入验收（2026-12-30）
- 原生组件绑定必须同时交付**变体身份、业务内容、状态**。页面可见的业务文字不得仅靠 CSS 类名、组件 Key、母版默认文案或插件位置猜测。按钮、Tab、Tag、菜单、导航、输入占位、表格标题/单元格等同样适用。
- 有 TEXT 属性时按本端登记的准确属性名写入 `data-figma-overrides`；没有 TEXT 属性时使用经核实的文字图层名 `text:<图层名>`，同名或不唯一时使用源 `targetNodeId` 的 `data-figma-nodes`。组内每一项的 Key、状态和业务文案须按 DOM 顺序分别记录，禁止用整组默认文案、空覆盖对象或第一个同名节点代替。
- 遵循正式组件结构，将业务 label 与徽标、计数、图标、关闭按钮分开读写；迁移旧页面/Ant 等第三方 DOM 时须同时适配内容提取，不只是换类名。没有可验证的覆盖地址或完整变体时，保留业务 DOM/组合结构并标明原因，不编造 Key/属性/地址；旧版插件的自动文字匹配仅属兼容兜底，未回读不得计为内容覆盖通过。
- 最终静态页面和运行后各独立交互状态都需检查文案数量、顺序、完整字符串（含空值/计数）、变体及 Key。文案丢失、错位或回退为母版示例是阻断项；自动提取通过与真实 Figma 回读通过分开记录。详见 [生成验收](references/generation-verification.md#业务文字覆盖与导入验收2026-12-30)。


## 固定区域占位与 Figma 导入验收（2026-12-30）
- 移动端：顶部导航、吸顶筛选/页签、底部导航和底部操作栏须与主体的滚动范围分离，计入安全区和实际组件高度；不能因导入修复破坏已明确要求的吸顶、键盘避让或固定底栏交互。
- 在 HTML→Figma 静态交付中，默认采用真实流内父子/兄弟结构表达固定区与主体位置。旧版插件会把 `position:sticky` 提升为绝对定位，导致原本占位消失；若固定区在独立滚动主体之外、相对定位不改变页面行为，优先使用 `position:relative` 或正常流，禁止无目的使用 sticky/fixed。
- 确需吸顶、固定或浮层时，不得全局删除 position 或降低 z-index 掩盖问题。保留交互源码，按目标画幅冻结导入状态；对非覆盖型区域保留真实布局占位或将固定区与独立滚动区置于同一 Auto Layout 中，按实测高度和安全区只计算一次；真正的覆盖型弹层按其语义保留，避免重复占位。
- 导入前必须验证顶部/底部实际占位、主体起止坐标、滚动边界与提取结果的父子层级和 FILL/HUG/FIXED 策略。内容被非覆盖型固定区遮挡或重叠是交付阻断项；不得仅靠浏览器正常、Key 命中或样式校验通过判断通过。详见[固定区域导入验收](references/generation-verification.md#固定区域占位与-figma-导入验收2026-12-30)。


## HTML 设计画幅与 Figma 导入

- 生成原型、验证页、独立 HTML 和静态导入版时，在根标签写入 `<html lang="zh-CN" data-gj-platform="mobile" data-gj-width="375">`。宽度为实际设计画板的 CSS 像素正整数，示例值仅用于没有其他依据的页面。不要使用内容区最大宽度、截图物理像素或当前浏览器窗口宽度。
- 原样保留已有 viewport 和响应式布局。新建自适应页面使用 `width=device-width, initial-scale=1`。两个 data 属性仅供导入工具读取，禁止用它们设置 CSS 宽度或改变浏览器视口。
- 交付时运行 `node scripts/embed-icons.cjs 页面.html --design-width=375`，将示例数字换成约定画幅，再用同一命令加 `--check` 核对。不同画幅分别处理。未传参时依次沿用根标签宽度、canvas-manifest 的 page.viewport.width、已有数字 viewport 宽度，最后回退 375。静态导出后也须保留根标签标记。插件需支持读取 data-gj-width 才能按此宽度导入。

## 页面生成流程

新建或授权改造先识别业务来源、画幅、筛选范围和信息层级。涉及指标列表时按 PR-024 统一同类记录的列宽，分别对齐数值、名称与附属行，并按规定顺序处理长值。涉及指标或金融数据先读 `references/tokens/numeric-font-usage.md` 和 `references/components/metric/rules.md`。选组件后核对组合并实际渲染，按生成验收中的场景回归检查。

按顺序执行；每一步只读该步需要的资料。全部资料的用途与读取顺序见 `references/library-index.json`。

1. **准备**：按上表确认任务类型（只读检查或组件选型不隐含改动授权）、运行容器（小程序原生 / H5 / web-view，决定是否自绘导航、viewport 是否加 `maximum-scale=1`）、角色、核心任务、业务数据、交付形式与必须覆盖的状态。未知项标“待确认”，先做能做的部分。有业务设计稿或参考截图时，列出其页面、导航结构与业务流程，作为内容依据，不照搬其组件样式。 按PR-033优先还原参考稿的信息结构、字段及组件数量；不自行添加头像、字段或装饰组件。匿名化只替换真实值，不扩展结构。缺失内容标待确认，结构增补需用户授权。
参考稿任务在选模式之前按PR-034保存画幅/最大宽度/居中/外框、列数、滚动容器、固定区域、主要交互，以及区域树与边界清单（内容、顺序、字段、操作、通栏/缩进分隔），补记内部行分组、同行字段、左右对齐、分隔关系、操作位置、图标视觉尺寸/控件布局尺寸/热区，再匹配组件；生成后逐项对照并记录差异，不能以自动检查通过替代结构还原验收。

2. **选页面模式**：读 `references/patterns/page-pattern-metadata.json`，在任务保留约束内按 `match` 关键词与 `notFor` 选模式（多页应用可组合多个模式，按 `howToMatch` 的说明组织一级页与二级页；容器、适配与文案的通用约定见 `common`）；再读选中模式的 `.md` 取骨架、状态与已确认取值。没有匹配的模式时，按页面生成规则与组件规则组合，并在交付中说明。
3. **查页面生成规则**：读 `references/page-rules.md`（设计方审查沉淀，优先于组件 rules.md），重点核对选中模式与组件涉及的条目。
4. **查组件写法**：先按业务语义检查所属组件的专用部件，再考虑通用按钮；查阅 mapping、rules 和可用示例，逐项匹配业务所需部件、插槽、组合关系及默认样式，使用已有标准部件的完整变体；分别核对图标视觉尺寸、控件布局尺寸及点击热区，不跨组件类比Small/Medium（PR-037）。按 `references/components/inventory.json` 的 `scenes`（需求关键词）与 `notFor`（不适用时改用什么）定位组件，读该组件的 `mapping.json`：`markup` 取可复制写法，`composition` / `pageRules` 定用法，`accessibility` 定可访问属性，`pending` 列出需标注的待确认项。需要完整尺寸或状态矩阵时再读 `schema.json`。长文案或画幅可能冲突时先实测可用宽度、文本宽度和截断，再尝试已有变体或布局能力；剩余差异按 PR-034/036 处理。字段说明见 `references/components/MAPPING.md`（含页面基础写法）。
页签默认左对齐、按内容宽度排列，等分仅作可选布局，不能由 L2 自动推断。页签先读 references/components/tabs/rules.md 的选型矩阵与 A–I。先按业务从属确定 Depth，再选 Level 和强调程度。允许跳级、同级上强下弱，局部分段控制单独判断。连续双层Tab按tabs/rules.md及PR-013使用正式layout/stack：业务文档描述职责/从属/切换/滚动，无需填写CSS高度；所有任务类型计算一致。分别验收视觉边缘、点击行与安全护栏，禁止父gap与两层完整留白叠加，不把82当通用常量。
5. **生成**：按 MAPPING.md 的页面基础写法引入 Token 与基座样式；基础写法中的100vw及断点只在业务viewport等于适配宽度时直接使用，固定画幅优先沿用参考外壳/iframe，不能按桌面窗口放大；尺寸、间距、圆角与字号下限按 `references/quick-reference.md`，页面级间距用语义间距变量；图标只用图标库资源。示意实现明确标为原型。生成完成后运行 `node scripts/embed-icons.cjs <页面>`：把页面用到的图标 SVG 与图片（文件图标、空状态、头像、Logo 等）写进页面本身，打开后图标由 CSS 遮罩换成内嵌 SVG、图片换成页面内数据、内阴影描边换成等宽 border（视觉不变；Figma「网页导入」不支持 CSS 遮罩与内阴影描边、读不到本地图片，不做这步图标、文件图标和组件描边会丢失）。仅新建且未约定参考外框/状态栏的验证页、原型页默认在顶部加手机状态栏示意（9:41、信号、电池，吸顶、背景跟随顶部导航，页面里吸顶的导航与页签下移到状态栏下方）；参考任务保留已有状态栏及吸顶偏移；原稿无状态栏时用 `--no-statusbar`，不因内嵌图标而新增状态栏。交付真实 H5 代码时也用该参数（系统自带状态栏）。数字字体 GJTypeDisplay 需在使用 Figma 的电脑上安装（`assets/fonts/`），否则导入后数字回退为其他字体。直接改写同一份文件，页面改动后重新运行。
图层来源按 [layer-export.md](references/layer-export.md) 和 PR-039 携带：组件声明实际变体 Key 与 Figma 属性，文字/效果等整体样式可显式声明；embed-icons 会一并嵌入图层来源模块。交付前用 export-layers 采集约定画幅及各交互状态，核对来源、实际值和未解析项。需要画板重建时，按契约声明关键容器及子项的宽高策略，并核对父级相对坐标、间距、对齐和滚动裁切。 遇到无法从 DOM 唯一辨认的变体，按导出契约声明登记节点或完整变体轴及实际图标槽。 这项要求覆盖生成页面每个实际使用的库组件和子件，包括无预览模板的变体。
   - **Figma 导入**。沿用移动端 `data-gj-component-key` 和 `data-gj-props` 登记真实变体与属性。运行 `embed-icons.cjs` 时自动写入与 PC 共用的 `data-figma-key`、`data-figma-props`、`data-figma-overrides`。动态节点也要保留来源。不要手抄第二套 Key。子实例、节点地址、组合保留及动态页复核见 [导入协议](references/layer-export.md#html-导入协议)。交付时用原参数加 `--check`，按 `--generated` 做页面验收。引用相对路径的 CSS、字体和业务脚本须随页面一起交付。插件本地提取不代表已创建真实 Figma 实例。
6. **验收**：按 `references/generation-verification.md` 执行：新生成的本地 H5 原型运行 `node scripts/verify-page.cjs <页面> --task delivery --generated` 直到阻断项为 0。Select / DatePicker 的触发器用 aria-controls 关联实际底部面板，按组件规范设置提交时机。查看报告中的组件契约样本数和提示，逐个触发主要交互并复查脚本未覆盖的状态；按验收模板逐条核对参考结构、组件语义与视觉关系。

设计方对产出的修改意见：先改页面；判断是否适用于同类场景，适用的写入 `page-rules.md`（新编号），涉及组件的同步更新组件 `rules.md`、`mapping.json` 与基座。

## 图标

图标库与 PC 端完全一致，资源在 `assets/icons/`。图标清单唯一入口为 `references/icons/index.json`；普通图标的分类与 line/fill 风格按 manifest 和字体映射判断，不按名称后缀猜测。保留文件名、调用名、Unicode、CSS 类与兼容别名。查找时先读 `references/icons/index.json` 判断类型（General / Effect / File / Motion / Business），再打开对应 manifest 解析资源路径；不得使用 Emoji、临时 Unicode、CSS 手绘或未登记名称。General Icon 用 `.gj-icon` + `--gj-icon`（`assets/styles/gj-b2b-mobile-components.css`，尺寸类以 rem 书写），颜色继承文字色；其余类型按原文件引用；Business 为图标库没有的业务专用图标（AI 对话发送、220 员工端、分享渠道），只在对应业务场景使用，按 `references/icons/business-manifest.json` 的 `colored` 区分：彩色用 `<img>`，单色用 `.gj-icon` 遮罩。小屏功能图标下限见 `references/h5-small-screen.md`。

安装包保留字体及普通图标 SVG 合集。`assets/icons/iconfont/icf_*.svg` 是可解析的逻辑路径，生成时仍按 manifest 写原名称及路径，运行 `scripts/embed-icons.cjs` 并用 `--check` 核对。不要因为安装目录没有单个 SVG 就换用其他图标。需要交给外部工具的独立文件可用 `node scripts/lib/general-icons.cjs --extract icf_system_search.svg ./search.svg` 导出到新路径。
安装包把系统与通用图标、文件图标、高清玻璃 PNG 和移动业务图标按类合并。仍按清单写原始相对路径，禁止在业务 HTML 中直接加载 packed-*.js。玻璃图标只取 `glass-manifest.json` 的 `png` 路径，保留透明留白，不使用旧版 PNG 或玻璃 SVG 代替。交付前执行上述内嵌及复查。外部工具需要单个文件时，按需提取，例如 `node scripts/lib/general-icons.cjs --extract assets/icons/glassicon/png/account.png ./account.png`，输出路径须为新文件。不要直接复制整套图标。

毛玻璃 / Effect Icon 必须优先使用 `assets/icons/glassicon/png/` 下已渲染完成的高清 PNG，按 `references/icons/glass-manifest.json` 的 `png` 字段查找。网页展示、宫格入口及后续页面生成均遵循此规则；保留完整透明画布与留白，按组件尺寸等比显示，不裁切、不改色。SVG 仅作源资产，旧版根目录 PNG 不再用于页面展示。

## 组件

按钮页签切换后核对未选背景，胶囊和矩形均按尺寸选色，L4 Medium 用 Background/Background，L5 Small 用 Background/Container。股票概念、板块涨跌分布查 `references/components/stock-concept/rules.md`。

组件资料按 `inventory.json`（定位、状态、待确认项）→ `mapping.json`（写法与用法，结构见 `references/components/MAPPING.md`）→ `rules.md`（为什么这样用）→ `schema.json`（完整尺寸与状态矩阵）的顺序按需读取。存在未关闭的 audit 待确认项时在产出中标注；inventory 的 `status.pending` 由 `python3 scripts/sync-inventory.py` 从各 audit.md 生成，改动审计后重新运行。原型代码使用基座类（如 `.gj-m-button`），组件内图标一律取自图标库，颜色跟随组件文字色。未登记的组件不自行编造样式，按“待确认”处理。组件规则或写法调整时，`rules.md`、`mapping.json` 与基座 CSS 同步修改，不只改页面私有样式；`mapping.json` 的 `templates`（无模板时为 `markup`）是写法的唯一来源，预览站拼装函数与页面模式由它渲染；改模板后运行 `node scripts/build-markup.cjs`，再运行 `node scripts/check-mapping.cjs`。在 Figma 中新建或改名组件、或在审计中给出命名建议时，按 `references/figma-naming.md`：普通组件用 `xx_xx`，不带 `/`；单元放在 `组件名_item/单元名` 下。

## 已确认的底部导航生成约束

以下默认顺序用于新建或已授权调整导航的任务；参考原型局部替换按PR-034保留既有导航关系，不借此重排入口。生成底部导航时，若包含代表系统默认进入页面的主要入口（如“主页”“Home”“首页”“工作台”），必须放在第一项，即最左侧。若包含当前用户个人信息、账户或个人主页入口（如“我的”“账户”“个人中心”），必须放在最后一项，即最右侧；按业务语义识别。入口数量、权限或其它入口顺序变化后仍须满足。默认主要入口最左，个人入口最右，其余入口按业务优先级稳定排列在中间。按实际默认页面识别主入口，不因候选名称创建多个主入口；没有此类入口时不额外创建。详细规则见 `references/components/tabbar/rules.md`。

## 基础 Token 按需读取

需要生成 H5 代码时，先读 `references/tokens/token-contract.md`，按统一包 `references/tokens/gj-b2b-mobile.tokens.json` 的明确映射调用 `assets/styles/gj-b2b-mobile-tokens.css`。源数据更新后执行 `python3 scripts/build-tokens.py` 和 `python3 scripts/validate-tokens.py`；不手改编译产物。

涉及阴影、背景模糊或 Effect Styles 时，先读 `references/tokens/effects.md`，再查 `styles.json` 的 `effectStyles`；引用核对范围见 `references/tokens/effects-audit.json`。

先读 `references/tokens/USAGE.md` 判断来源等级与限制，再按任务读取 `colors.json`（原始色板、语义色与别名）、`typography.json`（完整文字样式）、`dimensions.json`（间距与圆角）或 `styles.json`（渐变和通用效果）。遇到同名样式、业务稿差异或缺失值时查 `references/tokens/pending-confirmation.md`。当前 Figma 变量只有 `Mobile` 模式；H5 宽度分档以 `references/h5-sizing-and-adaptation.md` 为准，不臆造其他主题或设计值。

H5 实现以 `references/quick-reference.md` 为起点，细节以 `references/h5-sizing-and-adaptation.md` 为准；Token JSON 中的 px 是 Figma 原始数值。页面级间距使用该文档的九档阶梯；页面、卡片层级与元素间距优先使用其中“语义间距”的 `--space-<token>` 变量（源数据 `references/tokens/spacing-semantic.json`）并按校验规则自查；多列排布参考该文档的“栅格”（`--ds-grid-*`），组件内部尺寸按 Figma 实例还原。控件高度依 `references/h5-control-sizing.md` 选档，已绑定 `control-*` 的节点使用同名 CSS 变量；除不缩放项外，其他设计尺寸写入页面代码前按设计值 ÷ 100 换算为 rem。不要把 MCP 返回的示意 px 样式直接交付。

H5 中西文跟随系统字体，不把 Figma Text Style 中记录的具体字体家族直接写入字体栈；保留样式的字重、字号、行高和字间距。数字样式使用 GJTypeDisplay（`assets/fonts/`，已由 Token CSS 的 `@font-face` 加载，失败时回退系统字体）；授权已确认，可随包分发、无使用限制（2026-10-20）。 同一字体家族、同一字号的不同字重默认保持相同行高，详见字体 Token 用法。

## 数字字体的场景选择

先读 `references/tokens/numeric-font-usage.md`。组件已规定是否使用数字字体时，以组件规则为优先。其它场景：股票代码、基金代码、金融产品代码，以及独立呈现的重要数据、金额、价格、百分比、涨跌幅等字段优先使用 GJTypeDisplay；文章、卡片标题、摘要、标签、“为您找到 x 条信息”等文本内数字及日期不优先使用数字字体，随所在文本使用系统字体，不拆出数字单独套用。

## 生成后自检

- **日常组件库维护**使用本端[随包基线和增量入口](scripts/ui-acceptance/README.md)，暂停扩展检查维度。在当前 Skill 根目录运行 `node scripts/ui-acceptance/incremental.cjs <受影响的组件ID或端内文件路径...>`，按影响范围复测页面、宿主和原有状态。可先加 `--list` 查看范围。已知输入稳定时加 `--stable` 复用有效的个人实测，存疑时用 `--force`。纯说明修改只检查文档与链接。历史对照不计作本次实测，待核不计通过，不自动替换基线。新生成页面、双页走查及交付仍走下方原流程。

- **统一验收入口**。先按任务选择范围，咨询跳过浏览器，快速预览用 `quick`，修复用 `repair`，交付用 `delivery`，双页走查用 `review`。运行 `node scripts/verify-page.cjs <被测页> --task delivery --generated`（--generated 只用于新生成的本地 H5），双页改用 `--task review --reference <原型页>`。多状态及增量复验见 [共用验收说明](scripts/ui-acceptance/README.md)。增强入口已调用下列原有页面自动检查，同范围只跑一次，保留未覆盖的专项、交互及人工检查。待确认、未验证与通过分列。

按 `references/generation-verification.md` 验收，只对实际产出的页面与可运行状态作结论；无法运行或没有来源的项目列为“未验证/待确认”，不写成已通过。

- **自动检查**：`node scripts/verify-page.cjs <页面> --task delivery --container <h5|webview|miniprogram>`，新生成的本地 H5 原型加 `--generated`，响应式任务默认375 / 420 / 320 / 768，涉及600/960分栏时补断点两侧；固定画幅按原业务画幅及窄外层窗口验证，并在桌面宽窗口核对画幅不变（PR-034）；阻断项（溢出、字号 < 10、缺可访问名称、非登记图标、资源加载失败等）必须为 0，提示项逐条判断。
- **Tabs组合**：检查连续区域的业务从属、同级权重和唯一实心组，单层及多层、卡片内外分别检查文字/线/胶囊间距、视觉高/实际点击行/护栏；横滚中实测命中边缘、邻层不误触、选中可见及键盘/锚点联动，不能只查44伪元素。
- **交互实测**：逐个触发页面支持的选择、输入、浮层、异步状态，在各状态下复查；弹层关闭后焦点回到触发控件。
- **人工核对**：逐条对照 `page-rules.md`：卡片层级（PR-016）、间距按视觉边缘只算一次（PR-007 / 013）、组件选档与标签风格（PR-001 / 002 / 005 / 009 / 012）、操作位置与顶部区域高度（PR-017 / 018）、收起摘要紧凑，允许多行的对象头按实际宽度排标签（PR-020）、空状态居中（PR-015）、左右并列信息优先等行且避免右侧更多行（PR-024，核对窄屏与长值）；参考画幅/列数/滚动/固定区/主要交互逐项对照（PR-034），补查内部信息关系、完整变体的实际部件位置、计算字号/行高/字重/颜色及截断状态，以及真实换行原因（PR-036/037/038），填写组件内部结构差异表；自动检查不替代结构验收；导航与容器、信息层级。 图表分层高度（PR-022）：默认绘图166不等于整卡上限，检查空详情与导航热区是否撑高布局。
- **金融数字**：行情、金额等数值用 `font-variant-numeric: tabular-nums`，以实际字体检查宽度与刷新跳动。
- **最终页面视觉验收**（PR-029 / PR-039）：按交付方式打开最终 HTML 并核对截图。检查指标值和图标实际可见，实测指标区到独立操作行的视觉间距。
- **图层来源**（PR-039）：核对组件变体和实际业务属性、颜色与样式 Key、计算值及表达式差异；未知引用和未声明组件逐项处理。图层 JSON 通过不替代 Figma 绑定后的读回核验。
- **交付报告**：用 generation-verification.md 的模板，写明实测宽度、操作与结果、待确认与未验证项。

## 缺失信息与资料扩展

每个“待确认”项写明问题、已查询的链接/节点/文件及其结果、对当前产出的影响。不得编造 Token 名称或数值、组件属性、交互行为、接口和业务数据；临时示意内容须明确标注。

后续获得真实组件规则和页面模式后，再按实际内容存入 `references/` 的聚焦文件，并在本入口补充按需读取入口。新增文件要记录来源、适用平台、确认状态及与实现代码的关系；不创建空白目录、索引或占位文件。

## 维护基座、模板与预览站（所有维护者共用）

- **登记组件 Key 的范围**：用户要求登记某个组件时，以该组件在预览导航中的分类为单位，结合组件清单核对主项和所有子项，登记分类内全部独立 Figma 母版及其变体。逐个核对节点 ID、组件集或主组件 Key、变体 Key 与属性组合。仅为用法示例或布局组合的条目标明其来源，缺失或无法核实的项目单列。汇报按分类给出覆盖项和待核实项。

- **登记组件内图标**：按 [图标登记约定](references/icons/USAGE.md#组件内图标的-figma-登记) 分别记录实际绑定 `boundComponent` 和已核验的共享母版 `libraryComponent`，区分默认继承与显式替换。

- **维护源优先**：技能维护与发布以用户指定的原始源仓库为准，安装到`.codex/skills/`的目录仅是运行副本。必须先在源目录合并改动、重建并验证，再按变更文件清单同步到安装副本；不得只改安装目录，也不得将安装目录整包覆盖源仓库。源与副本不一致时先比较共同基线并保留源目录的新改动，有冲突先说明。同步后核对源/副本哈希；`.git`、依赖、过程资料及业务项目不随副本同步。

- **移动端发版约定**：`package.json` 的 `version` 是唯一版本号来源。版本使用 `X.Y.Z`，移动端仓库为 `https://github.com/qzhang8365-lgtm/GJ_B2B_Mobile`；Release Tag 为 `vX.Y.Z`，ZIP 为 `gj-b2b-mobile-design-skill-vX.Y.Z.zip`，包内顶层目录同名（去掉 `.zip`）。Tag、文件名、包内 `package.json` 的版本必须一致。包内必须含 `SKILL.md`、`package.json`、`scripts/check-update.sh`，不含 `.git`、`node_modules`、`.update-check`。经确认后执行既有发布流程，上传对应 ZIP 并将 Release 设为 Latest；更新脚本不读取 `preview/downloads`。

改基座 CSS、组件模板、Token，或新增 / 修改组件页、模式页、端到端示例时，统一按以下规矩，不另起写法：
- **同一来源**（page-rules PR-025，限本次授权替换范围，不扩展为整页组件重做）：组件外观只来自基座与 mapping 模板；页面只写布局、组合与 Token 文字样式。缺的能力补进基座 + mapping + rules，不在页面改写 `.gj-m-*`，不自己画卡片、标签、按钮、导航栏、列表行。
- **预览站不用 fetch / XHR**：数据经 `preview/_data/*.js` 用 `<script>` 引入（双击打开也能看）。
- **改完重新生成**：模板 → `node scripts/build-markup.cjs`；基座 → `python3 scripts/build-docs-controls.py`、`python3 scripts/build-preview-data.py`；Token → `python3 scripts/build-tokens.py`（会连带预览数据）。并更新引用处的 `?v=` 版本号。
- **交付前检查**：`node scripts/check-mapping.cjs`、`node scripts/check-preview-source.cjs`（阻断项为 0）；生成页面另按上文“生成后自检”跑 `verify-page.cjs`。`build-release.py` 打包前会自动校验生成产物。
- **不增加包体**：验证截图、过程记录放在 `planning/` 或本地，不放进 `references/`、`assets/`、`preview/`。

## 组件预览页的审计展示规则

设计源待确认、审计编号与差异处理记录不展示在组件网页上；保留于本地audit.md、schema与inventory。需要用户确认的项目通过当前聊天逐条给出问题、当前处理及建议，由用户逐个关闭；关闭后将已确认结论沉淀为组件规则。预览页仅展示组件结构、状态、用法、交互和面向使用者的规范。

图标资源更新后运行 `python3 scripts/sync-icon-resources.py` 和 `python3 scripts/build-preview-data.py`；按需重新执行已有原型的 `embed-icons.cjs`，同步字体二进制与引用缓存版本。兼容资源来源见图标审计，不删除旧 delete-fill（F080）；其 Figma 来源已确认为节点 `5396:3700`。
