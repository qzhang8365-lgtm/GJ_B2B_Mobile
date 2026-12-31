---
name: gj-b2b-mobile-design-system
description: 为国金内部员工使用的 B 端移动端产品生成或检查页面、组件选型与高保真原型。适用于管理、项目跟踪、表单和人事流程等移动端任务；不适用于 PC 端规范、面向消费者的产品或推断真实前端组件库 API。
---

# 国金 B 端移动端设计系统

## 工作流

按授权和交付物选路径。生成页面前确认实际容器（小程序原生、H5、web-view）、目标设备、角色、任务、数据与必测状态。优先支持 H5，原生平台专属规则须另有依据，不套用 PC 规范。

| 任务 | 读取和执行范围 | 结束条件 |
| --- | --- | --- |
| 咨询、查值、选型 | 只查本端目标规则、组件、Token 或图标 | 说明依据和边界，不做整页流程或浏览器验收 |
| 局部修改、样式覆盖 | 判定下表边界，记录基线，查受影响规则、组件和父子依赖 | `repair` 复测原画幅、状态、相邻区及保留项。无需重新选择整页模式 |
| 新建、按稿生成、布局改造 | 定画幅和保留项 → 选模式 → 查页面规则与组件 → 实现 → 验收 | 快速预览用 `quick`，正式交付用 `delivery` |
| 只读审查、双页走查 | 查与目标有关的规则，按原画幅验证。双页用 `review --reference <原型页>` | 给问题、依据、影响和建议，不擅自修改。单页不判还原一致 |
| 维护 Skill、组件库或规范站 | 直接进入[维护流程](references/workflows/maintenance.md) | 按影响范围增量验收，发布另行处理 |

修复后交付 HTML，将局部检查纳入 `delivery`，执行适用的生成、转换和正式验收。已覆盖的范围不重跑 `repair`。审查和选型不授权修改。

**升级自检**。安装版工作前默认运行一次 `bash scripts/check-update.sh`。无 Bash、断网、开发仓库或失败均继续。发现未自动升级的版本时简短提示，更新成功时重读新入口与本次所需资料，不重复自检。

## 任务边界与规则优先级

用户明确要求优先，其次是参考原型保留约束、页面与组件规则、默认适配策略。混合任务逐区域判定，已授权的调整无需再确认。

| 任务类型 | 默认允许修改 | 默认保留 |
| --- | --- | --- |
| 新建页面 | 按需求选择结构、组件与布局；未指定固定画幅的新建H5沿用响应式规则 | 用户明确的数据、流程与限制 |
| 按参考稿生成 | 用本技能组件实现参考结构；采用参考已有的固定或响应式展示模式 | 参考的画幅、区域树、字段、业务数据、导航及交互；缺失部分记录待确认 |
| 样式覆盖 / 组件替换 | 指定外观、Token和组件实现；允许不改变内部信息关系的局部适配（PR-036～038） | 画幅宽度、最大宽度、居中方式、设备外框、列数、区域顺序、字段数量、业务数据、导航关系、交互行为，以及内部行分组/同行/分区/操作位置 |
| 布局重构 / 响应式改造 | 按已授权范围调整画幅、结构、列数与断点 | 未授权变更的数据、字段、导航与交互 |

参考任务在选模式或改动前按 [PR-033、034](references/page-rules.md#pr-034-先记录参考画幅与结构再按任务范围生成并独立验收)记录原画幅、外框、最大宽度、居中、列数、滚动和固定区、导航交互，以及区域顺序、字段数据、行分组、对齐、分隔、操作位置和热区。匿名化仅替换值，不添加头像、指标、字段或装饰。生成后逐项对照，填写结构差异表。冲突先实测，再按 PR-036～038 尝试局部伸缩、已有紧凑变体或组件内滚动。只有必须越出授权范围时才说明冲突、影响与方案并请求确认，其余继续。

[移动端 Figma 规范](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/?node-id=11-1610)只读核实视觉、变量、状态和变体。业务稿确定内容流程及有证据的实例差异，通用规则冲突先核对平台、版本、节点和例外。预览站只供人工查看与验收，真实 API、行为及版本以实际前端库为准。不凭截图、其他平台或相似组件补造。无法确认时列出问题、已查证据、结果与影响，示意实现标明原型，模拟数据和交互注明范围。

## 读取组件资料

从 [library-index.json](references/library-index.json) 的 aiWorkflow 按需取路径，相对 Skill 根。禁止整读组件合集、Token 或清单。在 Skill 根用 `node scripts/lib/references.cjs` 加以下参数。

- **选组件前**按场景查 [page-rules.md](references/page-rules.md)，页面规则优先于组件 rules。合并任务、模式、组件和交付物适用条目。`pageRules` 只是线索，额外核对基座 PR-025、替换 PR-037、业务容器 PR-041、状态栏 PR-035、HTML 来源 PR-039、静态趋势图标 PR-042。
- **页面**。定模式后用 `--page list-filter,detail --phase plan` 合并实际模式。分批读 rules（`--pr` 补编号）、build、source、delivery、verify。生成前核对适用要求，已读原文不重取，变化重查。组件及专项另查。
- **查询**。`--component button,input` 批查，`--get mapping/interactionMap/disabled` 取字段，`--section "状态"` 取规则，`--where Level=Primary --where State=disabled` 筛变体。多解补条件，缺项回查或标待核。原值用 `--options`，全文用 `--full`，指纹复用等见 `--help`。
- **组件**。按[清单](references/components/inventory.json)的 scenes、notFor 和待核项定位。咨询只取相关字段。实现须查 mapping 中相关属性、交互、模板或示例、组合、页面规则、无障碍和 pending，以及 rules 使用边界。完整矩阵、变体 Key 查 schema，疑点查 audit，列明未关闭项。未登记标待确认，不自创样式。
- **原文**。同一命令可传多个原路径。无 Node 时按清单查源文件，合并包按原路径标题查 `references/components/<id>/guide.md` 和 `references/tokens/sources.md`。异常标原路径。预览按原路径或组件 ID 验收，离线打开 `preview/index.html`。

## 页面生成流程

1. **画幅与模式**。H5 代码先读[速查](references/quick-reference.md)。375×812 是 1 倍设计基准。局部替换保留原画幅和展示方式，只有未指定固定画幅的新建 H5 默认响应式。整页按[索引](references/patterns/page-pattern-metadata.json)的 howToMatch、match、notFor 选型，plan 含 common、通用约定、模式原文及状态和组件约束。仅自绘宿主未提供且业务需要的导航。`requiredOneOf` 只选其一。无匹配时按页面与组件规则组合并说明。
2. **实现**。先查前述规则与组件，按业务语义先选专用部件，再考虑通用按钮。复用 `gj-m-*` 基座与 mapping 的 `templates`（没有模板时用 `markup`），按[页面基础写法](references/components/MAPPING.md#页面基础写法)引入样式。完整保留插槽、变体和状态，分别核对图标视觉尺寸、控件占位及点击热区，禁止跨组件类比档位。按 PR-041 分离业务容器与库实例，额外装饰、分栏和间距放父层，实例样式和 Key 留在实际组件，逐层检查嵌套、固定、随内容、填充及替换后业务内容。
3. **适配与 Token**。H5 先读[Token 契约](references/tokens/token-contract.md)与[来源分级](references/tokens/USAGE.md#来源分级与边界)，按统一包 `gj-b2b-mobile.tokens.json` 的明确映射用 CSS 变量。除不缩放项外，设计 px ÷ 100 转 rem。固定画幅沿用外壳或 iframe，业务视口确为适配宽度时才用 100vw 和视口断点。间距按九档及 `--space-*`，栅格用 `--ds-grid-*`，不直接交付 MCP 示例 px。细节按需查[适配与安全区](references/h5-sizing-and-adaptation.md)、[控件](references/h5-control-sizing.md)、[圆角与容器](references/h5-radius-and-containers.md)、[320–359 小屏](references/h5-small-screen.md)。效果、渐变及待确认值按 [Token 用法](references/tokens/USAGE.md#按需读取)查源。
4. **图标与文字**。从[图标索引](references/icons/index.json)进入对应 manifest，按[图标规则](references/icons/USAGE.md#生成与交付)取适用小节，组件内随文字变色。禁止 Emoji、临时字符、手绘与未登记名称。中西文跟随系统字体，保留文字样式整套指标，同字号不同字重默认同高。涉及数字先读[场景规则](references/tokens/numeric-font-usage.md)，组件规定优先。金融数值与独立重要数据优先 GJTypeDisplay，日期与行文数字跟随正文。指标或金融数据同时读 `metric/rules.md`，指标列表按 PR-024 对齐并处理长值。

**涉及页签或导航时**先读 `tabs/rules.md` 选型矩阵与 A–I，先 Depth 再 Level，允许跳级，同级上强下弱，局部分段单独判断。默认左对齐按内容宽，不从 L2 推断等分。双层按 PR-013 用正式 layout/stack，按业务从属、切换与滚动计算，不叠加父 gap 与两层留白，不写死 82。按钮页签切换后查未选背景，L4 Medium 用 Background/Background，L5 Small 用 Background/Container。底部导航查 `tabbar/rules.md`，新建或已授权重排时已有默认主入口最左、个人入口最右，权限变化后仍核对，不凭名称增项。参考局部修改保留原顺序。股票概念和板块涨跌分布查 `stock-concept/rules.md`。

## HTML 生成与交付

写 HTML 前读 [图层来源与画幅](references/layer-export.md#生成前的来源与画幅)、PR-039 和本次命中的导入小节。声明实际平台、设计宽度、组件及子件变体、业务属性、文字与变量来源。按本端 `data-gj-component-key`、`data-gj-props` 生成映射，不手抄第二套 Key。无可靠覆盖地址时保留业务结构及原因，不写空覆盖。静态导入先冻结目标状态，交互版本继续同步动态节点。

1. 按 PR-034/035 选择状态栏。仅未指定外框或状态栏的新建验证页、原型页默认加示意。参考稿保留原状和吸顶偏移，无状态栏的原稿及真实 H5 用 `--no-statusbar`。
2. 运行 `node scripts/embed-icons.cjs <页面.html> --design-width=<实际宽度>` 并按上条传参，原参数加 `--check` 复核。此命令原地改写，页面变化后重新生成。随页交付相对路径依赖，Figma 所在电脑须安装所用数字字体。
3. 按[生成与采集](references/layer-export.md#生成与采集)用 `node scripts/export-layers.cjs <页面.html> --check --capture --viewport <宽x高>` 核验来源并采集，实际触发其他状态后分别调用 `GJLayerExport.snapshot({state: 状态名})`，核对实际值、图层来源、未解析项。重建画板时声明宽高策略并核对坐标、布局和裁切。组件实例、样式与变量均须区分浏览器、插件提取和真实 Figma 回读。

## 生成后自检

按[生成验收](references/generation-verification.md)的适用清单和报告模板逐条执行。运行 `node scripts/verify-page.cjs <被测页> --task <任务> --container <h5|webview|miniprogram>`。仅新生成的本地 H5 原型加 `--generated`。响应式默认测 375、420、320、768，分栏另测 600/960 断点两侧。固定画幅测原宽、窄外窗与桌面宽窗。按[共用计划](scripts/ui-acceptance/README.md#一份双页计划示例)显式触发并证明各适用状态，同范围不重复，保留人工及专项核对。需定位异常时加 `--summary`，按[序号](scripts/ui-acceptance/README.md#按场景查结果)查详情。

- 检查组件契约样本、提示与阻断项，交付时阻断项须为 0。实测选择、输入、异步、浮层及焦点返回。Select / DatePicker 用 `aria-controls` 关联真实面板并按规范提交。
- 核对参考结构、卡片与间距、对齐、字体和换行、热区、页签护栏、固定区占位、键盘和底部安全区。金融数字使用 `tabular-nums` 检查刷新。按实际交付方式打开最终文件核对截图，静态导入另禁脚本离线验证首尾、图标、标题、列表、趋势与底栏。
- 报告实际宽度、操作、结果及结构差异。没有来源、无法运行或没有真实回读时分别列待确认或未验证。只对已验证的页面和状态下结论。
