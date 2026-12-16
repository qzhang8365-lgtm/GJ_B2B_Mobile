# Tabs 组件检索表

在 Figma 中搜 `Tabs_Group` 找整组，搜 `Tabs_Item` 找单项。按组件集 Key 与节点 ID 定位。旧名称仅供追溯，原始采集快照 source.json 保留原文。

| 用途 | 当前组件集 | 原名 | 变体数 |
|---|---|---|---|
| 纯文字单项 | [Tabs_Item/Text](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/?node-id=2385-11824) | 新增 | 15 |
| 纯文字组合 | [Tabs_Group_Text](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/?node-id=2385-12137) | 新增 | 15 |
| L2 光标单项 | [Tabs_Item/Indicator_L2](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/?node-id=58-682) | tabs_item/primary_tab | 8 |
| L2 光标组合 | [Tabs_Group_Indicator_L2](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/?node-id=58-722) | Primary_tabs | 4 |
| L3 光标单项 | [Tabs_Item/Indicator_L3](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/?node-id=161-7863) | tabs_item/secondary_tab | 2 |
| L3 光标组合 | [Tabs_Group_Indicator_L3](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/?node-id=161-7882) | Scondary_tabs | 5 |
| 胶囊按钮 | [Tabs_Group_Button_Round](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/?node-id=161-7956) | ButtonTab_round | 8 |
| 矩形按钮 | [Tabs_Group_Button_Rectangle](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/?node-id=161-8141) | ButtonTab_rectangle | 8 |
| 分段控制 | [Tabs_Group_Segmented](https://www.figma.com/design/KCpwE2Lh1yCGQ86y8ckYFN/?node-id=179-1417) | Segmented_Control | 30 |

## 新增及修改规范

- 整组使用 `Tabs_Group_类型` 或 `Tabs_Group_类型_形状`，保持顶层平铺。单项使用 `Tabs_Item/类型`，只允许一个斜杠，统一收进 Tabs_Item 文件夹。每段采用 PascalCase。组合按相同类型查找单项。原 Primary 对应光标 L2，原 Secondary 对应光标 L3。旧拼写 Scondary_tabs 与 Secondary_tabs 均可从 mapping.json 的 componentAliases 反查。
- Level 表示规格等级，Depth 表示业务嵌套层次。Emphasis 是按形态、规格与上下文判断的视觉强调程度，仅用于选型说明，不添加变体轴。Round 与 Rectangle 只表示形状，Medium 实心，Small 描边。
- 新增属性使用 ItemCount 表示整组项数，ShowCount 与 CountText 表示业务数量，ShowBadge 表示通知。旧组件 Count 或 count 仍指项数。保留既有属性键、变体 Key 和 H5 data-kind，避免影响调用方。
- 新增单项统一采用 State（Default、Selected、Disabled），内部图层按用途命名 Label、CountText、Badge、Indicator。仅创建需要的图层。

## 当前选用方式

纯文字搜 Tabs_Group_Text，选 Level 与 ItemCount，再展开嵌套项设置 Label 与 State。光标搜 Tabs_Group_Indicator_L2 或 Tabs_Group_Indicator_L3，默认左对齐，等分仅作可选布局，沿用原 Count、count 和嵌套状态属性，选中项仅保留一个。按钮按形状选 Round 或 Rectangle，再选 Medium 实心或 Small 描边。
