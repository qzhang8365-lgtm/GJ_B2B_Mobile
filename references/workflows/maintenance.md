# 移动端 Skill 维护

本页的命令和代码路径相对 Skill 根目录。在源码工作区维护原文件，安装包中的合并文档由打包器生成。纯说明修改检查内容、链接及涉及的依赖。仅改业务实例时不据此修改共享规范。

## 增量验收

- **日常组件库维护**使用本端[随包基线和增量入口](../../scripts/ui-acceptance/README.md)，暂停扩展检查维度。在当前 Skill 根目录运行 `node scripts/ui-acceptance/incremental.cjs --summary <受影响的组件ID或端内文件路径...>`，按影响范围复测页面、宿主和原有状态。可先加 `--list` 查看范围。已知输入稳定时加 `--stable` 复用有效的个人实测，存疑时用 `--force`。纯说明修改只检查文档与链接。历史对照不计作本次实测，待核不计通过，不自动替换基线。新生成页面、双页走查及交付仍走[入口](../../SKILL.md)的交付和验收流程。

## 来源、组件与模板

- **维护源优先**：技能维护与发布以用户指定的原始源仓库为准，安装到`.codex/skills/`的目录仅是运行副本。必须先在源目录合并改动、重建并验证，再按变更文件清单同步到独立安装版和插件内副本；不得只改安装目录，也不得将安装目录整包覆盖源仓库。源与副本不一致时先比较共同基线并保留源目录的新改动，有冲突先说明。同步后核对源/副本哈希；`.git`、依赖、过程资料及业务项目不随副本同步。

设计方对产出的修改意见：先改页面；判断是否适用于同类场景，适用的写入 `page-rules.md`（新编号），涉及组件的同步更新组件 `rules.md`、`mapping.json` 与基座。

后续获得真实组件规则和页面模式后，再按实际内容存入 `references/` 的聚焦文件，在 SKILL.md 或对应任务章节补充按需读取路径。新增文件要记录来源、适用平台、确认状态及与实现代码的关系；不创建空白目录、索引或占位文件。

组件修改要同步 `rules.md`、`mapping.json` 和基座 CSS。组件审计后运行 `python3 scripts/sync-inventory.py`。新增、改名及命名建议按[命名规则](../figma-naming.md)，普通组件用 `xx_xx`，单元放在 `组件名_item/单元名` 下。维护组件或生成脚本后执行 `node scripts/figma-coverage.cjs`，查逐例明细可加 `--json`。

- **登记组件 Key 的范围**：用户要求登记某个组件时，以该组件在预览导航中的分类为单位，结合组件清单核对主项和所有子项，登记分类内全部独立 Figma 母版及其变体。逐个核对节点 ID、组件集或主组件 Key、变体 Key 与属性组合。仅为用法示例或布局组合的条目标明其来源，缺失或无法核实的项目单列。汇报按分类给出覆盖项和待核实项。

- **登记组件内图标**：按 [图标登记约定](../icons/USAGE.md#组件内图标的-figma-登记) 分别记录实际绑定 `boundComponent` 和已核验的共享母版 `libraryComponent`，区分默认继承与显式替换。

## 构建与检查

改基座 CSS、组件模板、Token，或新增 / 修改组件页、模式页、端到端示例时，统一按以下规矩，不另起写法：
- **同一来源**（page-rules PR-025，限本次授权替换范围，不扩展为整页组件重做）：组件外观只来自基座与 mapping 模板；页面只写布局、组合与 Token 文字样式。缺的能力补进基座 + mapping + rules，不在页面改写 `.gj-m-*`，不自己画卡片、标签、按钮、导航栏、列表行。
- **预览站不用 fetch / XHR**：数据经 `preview/_data/*.js` 用 `<script>` 引入（双击打开也能看）。
- **改完重新生成**：模板 → `node scripts/build-markup.cjs`；基座 → `python3 scripts/build-docs-controls.py`、`python3 scripts/build-preview-data.py`；Token → `python3 scripts/build-tokens.py`（会连带预览数据）。并更新引用处的 `?v=` 版本号。
- **交付前检查**：`node scripts/check-mapping.cjs`、`node scripts/check-preview-source.cjs`（阻断项为 0）；生成页面另按上文“生成后自检”跑 `verify-page.cjs`。`build-release.py` 打包前会自动校验生成产物。
- **不增加包体**：验证截图、过程记录放在 `planning/` 或本地，不放进 `references/`、`assets/`、`preview/`。

Token 源更新后还要执行 `python3 scripts/validate-tokens.py`。不要手改编译产物。

## 组件预览页的审计展示规则

设计源待确认、审计编号与差异处理记录不展示在组件网页上；保留于本地audit.md、schema与inventory。需要用户确认的项目通过当前聊天逐条给出问题、当前处理及建议，由用户逐个关闭；关闭后将已确认结论沉淀为组件规则。预览页仅展示组件结构、状态、用法、交互和面向使用者的规范。

图标资源更新后运行 `python3 scripts/sync-icon-resources.py` 和 `python3 scripts/build-preview-data.py`；按需重新执行已有原型的 `embed-icons.cjs`，同步字体二进制与引用缓存版本。兼容资源来源见图标审计，不删除旧 delete-fill（F080）；其 Figma 来源已确认为节点 `5396:3700`。

## 版本与发布

本地版本只读 `package.json`；最新版取移动端 GitHub Releases latest。更新前核验 ZIP 内版本与 Tag，整目录替换并保留 `node_modules`，旧版备份至 `~/.cache/gj-b2b-mobile-design-skill/`。

- **移动端发版约定**：`package.json` 的 `version` 是唯一版本号来源。版本使用 `X.Y.Z`，移动端仓库为 `https://github.com/qzhang8365-lgtm/GJ_B2B_Mobile`；Release Tag 为 `vX.Y.Z`，ZIP 为 `gj-b2b-mobile-design-skill-vX.Y.Z.zip`，包内顶层目录同名（去掉 `.zip`）。Tag、文件名、包内 `package.json` 的版本必须一致。包内必须含 `SKILL.md`、`package.json`、`scripts/check-update.sh`，不含 `.git`、`node_modules`、`.update-check`。经确认后执行既有发布流程，上传对应 ZIP 并将 Release 设为 Latest；更新脚本不读取 `preview/downloads`。

## 离线预览

若存在 `preview/pages.js`，直接打开 `preview/index.html` 进行离线预览，使用导航切换页面。组件清单中的 `preview/…/index.html` 是逻辑路径。增量验收继续使用原页面路径或组件 ID，按单页及实际资源判定影响范围。可用 `node scripts/lib/references.cjs preview/button/index.html` 读取原页面。图片与辅助图标按原路径生成，需要单独文件时用 `node scripts/lib/general-icons.cjs --extract <原路径> <新文件路径>` 按需提取。业务页面使用原有资源归档和内嵌流程，不复制预览合集。开发测试用例在源码工作区运行。

## 组件查询回归

`node scripts/lib/references.cjs --help` 查看查询参数。源码与安装版共用读取器，派生结果只供定位。完整组件资料用 `--component button --full`，审计原文按逻辑路径另查。按单一变体选 Key 前核对命中数、组件集、属性、业务条件和待核项。零命中时不能用默认态替代。

变更读取器、清单或变体结构后运行 `node --test scripts/tests/component-query.test.cjs`。两端各自可离线运行。同步核对另一端同名查询脚本与用例，检查源码和精简包返回值一致。
