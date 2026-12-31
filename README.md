# 国金 B 端设计 Skill（移动端）

**v1.1.1 · 2026-12-30**　合并组件样式覆盖、CSS 类差异识别和单色图标变量交付规则，保留页签文案及固定区域验收要求。完善表单、日历、标题、时间轴和信息行的导入结构。

生成带样式覆盖的 HTML 前，请在安装目录执行 `npm ci --include=dev` 和 `npx playwright install chromium`。静态生成按导入画幅离线测量。插件需要支持 `data-figma-style-overrides` 才能将这些字段应用到实例。


面向国金内部员工使用的 B 端移动产品（H5 / 小程序）的设计系统 Skill。它把 Figma 移动端规范中的 Token、组件、页面模式，以及设计审查沉淀下来的页面生成规则整理成 AI 可读取的资料，用于生成高保真原型、检查已有页面和辅助组件选型。

- 设计源：[【移动端】新版 B 端设计规范（Figma）](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN)
- 设计基准：375 × 812 逻辑画板，按屏宽换算 rem 适配，320–359 宽度单独兜底
- 不适用：PC 端页面、面向消费者的产品、推断真实前端组件库 API

## 独立安装后的增量验收

在本端 Skill 根目录执行 `npm ci --include=dev` 和 `npx playwright install chromium` 准备验收依赖。运行 `node scripts/ui-acceptance/incremental.cjs --check` 核对随包基线，使用 `node scripts/ui-acceptance/incremental.cjs --list tag` 查看受影响页面，去掉 `--list` 开始复测。无需安装另一端。个人报告和缓存保存在安装目录之外，详见[共用验收说明](scripts/ui-acceptance/README.md)。

## 快速开始

1. 解压发布包，保持目录结构不变。
2. 把整个目录放到 AI 工具或工作区可读取的位置；支持自定义 Skill 的工具直接挂载该目录。
3. 让 AI 从 `SKILL.md` 开始读取，例如：

   ```text
   先读取「[本目录]/SKILL.md」，为内部员工生成「[页面名称]」移动端原型，运行在[小程序原生 / H5 / web-view]。
   角色是[角色]，核心任务是[任务]，业务数据是[数据]。不清楚的业务信息标记待确认。
   ```

4. 交付前在 375、420、320、768 宽度实际运行并触发交互，按 `SKILL.md`「生成后自检」核对。

更多 Prompt 示例与验收清单见规范站「使用指南」。

## 目录结构

```text
国金B端设计skill（移动端）/
├── SKILL.md                 入口：适用范围、读取顺序、生成流程与生成后自检
├── README.md                本文件
├── references/              AI 读取的设计依据
│   ├── page-rules.md        页面生成规则（PR-xxx），选组件、定尺寸前先查
│   ├── patterns/            7 种页面模式（page-pattern-metadata.json + 各模式 .md）
│   ├── components/          51 个清单条目：inventory.json + 每个组件的 rules / schema / mapping / audit
│   ├── tokens/              颜色、字体、间距、圆角、效果 Token 与调用约定
│   ├── icons/               图标索引与 manifest
│   └── h5-*.md              H5 尺寸适配、控件尺寸、卡片圆角、小屏兜底
├── assets/                  原型资源
│   ├── styles/              Token CSS 与 gj-m-* 组件基座
│   ├── icons/               通用图标、毛玻璃 PNG、文件图标、动效
│   ├── images/              空状态插图、Logo、示例图
│   └── fonts/               数字字体 GJTypeDisplay
├── preview/                 人工浏览与验收的规范站
├── planning/e2e/            只依据 Skill 生成的端到端示例页面与缺口记录（仓库与规范网站上，不进发布包）
└── scripts/                 构建、校验与打包脚本
```

## 查看规范站

直接双击打开 `preview/index.html` 即可（`file://` 下数据与图标都能正常显示）；也可以在本目录下起静态服务：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000/preview/
```

预览站不用 fetch 读文件：页面数据通过 `<script>` 引入 `preview/_data/*.js`，由 `python3 scripts/build-preview-data.py` 从 `references/` 的 JSON 与基座 CSS 生成。改了 Token、分割线 source、基座 / 控制面板 CSS 里的图标或动效 JSON 后要重跑；`--check` 校验一致性并禁止预览站出现 fetch / XHR，发布脚本会自动执行。

端到端示例：`http://localhost:8000/planning/e2e/index.html`（只在仓库里，发布包不带）。

## 内容概览

| 类别 | 内容 |
| --- | --- |
| 基础规范 | 语义颜色与色板、文字样式、九档间距与语义间距、圆角、阴影与渐变 |
| 组件 | 51 个清单条目，覆盖导航、数据展示、输入、反馈等；原型统一使用 `gj-m-*` 类 |
| 页面模式 | 工作台首页、列表 + 搜索 / 筛选、详情 + 底部操作、分组表单提交、日历 + 记录时间轴、批量处理列表、登录 |
| 页面生成规则 | 设计方逐页审查沉淀的规则，优先于单个组件规则 |

## 重要约定

- **页面生成规则优先**：生成或检查页面时先查 `references/page-rules.md`，再查组件 `rules.md`。
- **资源可追溯**：图标只用 `assets/icons/` 中登记的资源；未登记的组件不自造样式，标为待确认。
- **运行容器**：小程序原生页面由容器提供导航与输入行为；H5 / web-view 只自绘宿主未提供的必要导航，含输入框时 viewport 加 `maximum-scale=1`。
- **原型不是工程 API**：`gj-m-*` 基座与示意类名只用于原型，真实项目的组件、属性与事件以实际代码为准。
- **审计不上网页**：组件的待确认项与审计记录保存在各组件 `audit.md`，不在规范站展示。

## 维护

| 场景 | 命令 |
| --- | --- |
| 修改 Token 源数据后 | `python3 scripts/build-tokens.py` 和 `python3 scripts/validate-tokens.py` |
| 修改组件审计后 | `python3 scripts/sync-inventory.py`（更新 inventory 的待确认项） |
| 修改组件基座 CSS 后 | 同步修改 `preview/phone-stage.js` 中的样式版本号，避免浏览器使用旧样式 |
| 修改组件 mapping 的 templates 后 | `node scripts/build-markup.cjs`（用模板示例更新 markup，打包 `assets/scripts/gj-m-templates.js`） |
| 修改组件基座、mapping、预览页或 kit.js 后 | `node scripts/check-mapping.cjs`（mapping 片段可渲染、类名存在于基座；预览页与示例用到的写法都已收录进 mapping） |
| 生成页面后 / 需要复制到 Figma 前 | `node scripts/embed-icons.cjs <页面>`（把用到的图标 SVG 和图片写进页面，图标由 CSS 遮罩换成内嵌 SVG、图片换成页面内数据、内阴影描边换成 border，Figma 网页导入才能保留图标、文件图标与组件描边；默认在页面顶部加手机状态栏示意，交付真实 H5 代码时加 `--no-statusbar`；改写同一份文件。导入前在电脑上安装 `assets/fonts/` 里的 GJTypeDisplay，数字字体才能保留） |
| 页面验收 | `node scripts/verify-page.cjs <页面> --task delivery --container h5`，仅新生成的本地 H5 原型加 `--generated`。其他任务按 `SKILL.md` 分流 |
| 发布新版本 | 见下方「发布」 |

新的设计审查意见：先修改页面，再判断是否适用于同类场景，适用的写入 `page-rules.md`（新编号，写明场景、做法、原因、避免与来源），并同步组件规则与基座。

## 维护源与安装副本

本项目以移动端 Git 仓库根目录作为维护与发布源目录。`.codex/skills/` 中的同名技能是安装后的运行副本，不能作为唯一修改或发布入口。

维护顺序：比较当前源文件与已安装副本 → 在源目录合并并重建 → 从源目录执行组件、页面及规则验证 → 按本次变更清单同步验证后的正式文件到安装副本 → 核对版本及文件哈希。不同源内容不得整目录覆盖；冲突时先说明，源仓库已有的新改动必须保留。`planning/`、本地截图、`.git`、`node_modules`、构建过程目录和已交付业务页面不复制到安装目录；发布包差异（如安装副本隐藏端到端入口）按既有打包约定保留。

## 发布

与 PC 端一致：仓库 [qzhang8365-lgtm/GJ_B2B_Mobile](https://github.com/qzhang8365-lgtm/GJ_B2B_Mobile) 存放规范网站与 Skill 源文件；发布包手动上传为 GitHub Release 附件；规范网站总览页的「下载 Skill 包」链到 Release 附件地址。

1. 改 `package.json` 的 `version`，在下方「版本」表加一行。
2. `python3 scripts/build-release.py <版本>`：校验后在 `dist/` 生成 `gj-b2b-mobile-design-skill-v<版本>.zip` 与 `release.json`，同时更新 `preview/_data/release.js`（总览页的下载地址、文件数与体积）。
3. 提交并推送（`dist/` 不进仓库）。
4. GitHub 上新建 Release，标签 `v<版本>`，上传 `dist/` 里的 zip。附件名必须与 `release.json` 的 `file` 一致，下载地址为 `https://github.com/qzhang8365-lgtm/GJ_B2B_Mobile/releases/download/v<版本>/<file>`。
5. 规范网站由 Netlify 从仓库部署（发布目录为根目录、无构建命令）；根目录 `index.html` 跳转到 `preview/index.html`。不要改用 `_redirects` 的 200 重写：规范站用相对路径，地址停在根路径时样式与图标会加载失败。

发布包内容：SKILL.md、package.json、package-lock.json、README.md、references、assets、preview、scripts；不带端到端示例与过程文档（`planning/`）、截图与核对记录。包内规范站的「页面模式」页会隐藏端到端示例区块并说明去处。

## 版本

| 版本 | 日期 | 说明 |
| --- | --- | --- |
| v1.1.1 | 2026-12-30 | 页签文案覆盖与固定区域防遮挡验收补丁 |
| v1.1.0 | 2026-12-29 | 同步 30 个 Figma 文字样式和 267 个变量 Key，统一 HTML 导入标记，增加独立增量验收、离线预览和精简安装包。 |
| v1.0.3 | 2026-12-16 | 12 月 17 日补充指标分层、跨记录共享列宽、分行对齐与长值处理规则。更新 Metric 预览的规格矩阵、缺省示例、三种对齐、同级与主次布局、趋势和交互演示。 新增股票概念色块与交互预览，补齐 L1–L5 页签规格矩阵、推荐搭配和多层间距规则。调整底部弹窗主标题、图表刻度和锚点，完善金融数据层级、筛选、缺省状态、参考画幅保留及图层来源校验。 |
| v1.0.2 | 2026-10-29 | 新增 AI 对话底部输入框（单行、模式、展开、录音滚动波形、识别中）；新增 220 员工端业务组件（章节标题、客户标签、待办、客户动态 / APP 触达卡片、任务步骤条、分享面板），可供其它业务复用或做变体；新增业务图标清单（AI 发送、220 员工端、分享渠道）；图标资源同步为 382 个。 |
| v1.0.1 | 2026-10-22 | 增加升级自检与自动更新；发布包补齐 package.json、校验版本一致性，保留用户依赖并将备份放入 ~/.cache。 |
| v1.0.0 | 2026-10-20 | 首个发布包：48 个组件、7 个页面模式、页面生成规则 PR-001～PR-035、规范站；生成页面后用 `embed-icons.cjs` 内嵌图标、图片、描边并加手机状态栏（支持 Figma 网页导入）；端到端示例只在仓库与规范网站。 |
