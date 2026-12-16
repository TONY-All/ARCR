# ARCR.cc 设计规范（ARC 设计语言版）

> 状态：**已确认（2026-12-04）**：ARC 固定配色，保留暗色（默认）+ 亮色 + 跟随系统；字体方案 A；在 `components/md3/` 里就地改造。
>
> 来源：`ARC-UI-Design-System-2026-12-04` 设计资料包（下称「资料包」，其中 `GUIDELINES.md` / `README.md` 是唯一视觉依据）。
> 本文把资料包的规则落到 ARCR.cc 现有的 Next.js 16 + Tailwind 4 架构上，并写明每类组件的视觉规则。
> 资料包里的数值以 1920×1080 游戏画布为准；本文给出的是**网页实际取值**。凡是资料包没有、为本站补充的规则，标【本站】。

---

## 0. 定位与边界

ARCR.cc 是**非官方社区站点**。

> **2026-12-10 放宽**：用户决定按同人和社区资料站的通行做法，**允许直接引用官方游戏资产**，前提是署名并附免责声明。理由是站点要做全物品 3D 预览、地图 3D 和物品图鉴，这些内容离不开游戏资产。下表按「内容」和「界面外壳」两类区分。

**内容资产：允许引用**

用于展示游戏资料本身，例如图鉴、地图、3D 预览、资讯配图。

| 资产 | 处理 |
|---|---|
| 物品、武器、外观的图标（UI 贴图） | ✅ 用于物品格、列表、详情、提示框 |
| 3D 模型与贴图（物品、武器、敌人、地图） | ✅ 只在网页查看器里在线展示压缩后的版本，**不提供下载入口**，也不打包原始资产 |
| 地图底图、地形、POI 插画、加载画面 | ✅ 用于地图页和资讯配图 |
| 游戏内文本：名称、描述、台词、字幕 | ✅ 以国服简体中文原文为准 |
| 游戏截图、官方宣传图 | ✅ 注明来源 |
| 界面音效（`audio/`） | ✅ 维持 2026-12-06 的决定：只用 `cue-*.mp3`，默认静音，见第 14.10 节 |

**界面外壳：保持本站自有设计**

这是设计选择，不是禁令。

| 资料包内容 | 本站处理 |
|---|---|
| 色值、字号、圆角、间距、时长等数值 | 直接采用 |
| 字体 | 用 Fontsource 的开源版本（SIL OFL），不用游戏包里的 `.ttf` |
| 外壳图标（导航、按钮） | 继续用 Material Symbols Rounded，保持统一 |
| 物品格底图、九宫格投影 | 继续用 CSS 绘制；物品格里显示的物品图标可以用游戏图标 |
| 悬停流光 | 继续用自绘 6 色标渐变（第 6.4 节） |
| **站点标识** | **只用 ARCR 自有字标**。游戏 Logo 和品牌四色斜线可以出现在资讯配图等内容里，但不能用作站点标识、导航或页头装饰，避免被误认为官方站 |

**署名与免责（必须）**
- 页脚免责声明写明四点：
  - 非官方，与 Embark Studios 无隶属关系；
  - 游戏名称、商标及引用的游戏素材（图标、模型、贴图、地图、文本、音效）版权归 Embark Studios 及各自权利人所有；
  - 素材只用于资料介绍与展示；
  - 权利人如有异议，请联系我们删除。
- 3D 查看器和地图页角落常驻一行小字署名：「模型 / 地图素材 © Embark Studios」。
- 「关于」页写明联系方式和处理删除请求的流程。

---

## 1. 设计原则

1. **深色场景，米白信息。** 默认暗色：页面底是蓝黑 `#090C19`，信息载体是暖米白 `#F9EEDF` 的文字与卡片。米白卡片上一律用深色字。
2. **琥珀色只给最重要的一个动作。** 每屏最多一个琥珀主按钮（`#FFBC13`）；其余用米白反差、深色、幽灵样式。
3. **形状只有圆角矩形和胶囊。** 按钮、输入框、页签、设置行是半高圆角的胶囊；卡片 8、面板 12。**不用直角、不用斜切、不用 MD3 的形状变形（press morph）。**
4. **悬停用流光，不换色。** 可点击的块悬停时在外侧 4px 出现 2px 滚动彩带，瞬间出现、瞬间消失，底色和字色不变。导航页签、列表行例外：只改文字或底色。
5. **分量靠字重和字号，不靠颜色。** 标题、按钮、页签、标签对拉丁字母全大写；中文靠粗细两档与字号。
6. **几乎没有投影。** 层次靠底色明暗与 1px 描边；只有浮层（菜单、提示框）带一圈 4px 柔和暗晕。
7. **动效克制。** 只有一种缓动（smoothstep），没有弹簧和回弹；位移只走单轴；路由切换瞬切，动感来自目标页的入场。
8. **稀有度色是数据，不是装饰。** 灰 / 绿 / 蓝 / 品红 / 黄 / 橙只表示物品等级，并且总是配文字（等级名或数字）。

---

## 2. 色彩

### 2.1 色板（固定，不随主题变）

| 变量 | 色值 | 名称 | 用途 |
|---|---|---|---|
| `--ar-primary` | `#F9EEDF` | 暖米白 | 暗色下的文字、米白卡片 |
| `--ar-secondary` | `#090C19` | 蓝黑 | 暗色下的页面底、卡片上的正文 |
| `--ar-tertiary` | `#2E3241` | 深灰蓝 | 控件底（圆形图标钮、开关关闭轨道） |
| `--ar-secondary-dark` | `#606676` | 冷灰 | 1px 描边；卡片上的次要文字 |
| `--ar-secondary-mid` | `#A4A5AA` | 中灰 | 深底上的弱化文字 |
| `--ar-secondary-light` | `#CEC1B0` | 暖灰米 | 卡片内分隔线、选中态底 |
| `--ar-secondary-pale` | `#EBDECB` | 浅米 | 深底上的次级文字、卡片内信息块 |
| `--ar-complementary` | `#FFBC13` | 琥珀 | **唯一强调色**：主按钮、计时、新内容标记 |
| `--ar-positive` | `#3F92AC` | 青蓝 | 正向反馈、进度（注意不是绿色） |
| `--ar-negative` | `#FF3026` | 红 | 错误、危险 |
| `--ar-negative-dark` | `#BA1A1A` | 深红 | 亮色下的错误文字 |
| `--ar-highlight` | `#FD4B10` | 橙红 | 警示高亮（不和 negative 并列表意） |

### 2.2 稀有度

样例数据 `tier` 为 1–5，按游戏规则映射（注意 tier 1 Common 用灰色）：

| tier | 名称 | 底色 | 色块上的字 | 类名 |
|---|---|---|---|---|
| 1 | Common | `#6C6C6C` | 米白 | `ar-rarity-1` |
| 2 | Uncommon | `#26BF57` | 蓝黑 | `ar-rarity-2` |
| 3 | Rare | `#00A9F2` | 蓝黑 | `ar-rarity-3` |
| 4 | Epic | `#CC3099` | 米白 | `ar-rarity-4` |
| 5 | Legendary | `#FFC600` | 蓝黑 | `ar-rarity-5` |
| 6 | Amplified（预留） | `#E88629` | 蓝黑 | `ar-rarity-6` |

稀有度不随主题变；任何出现稀有度色的地方同时写出名称或等级数字。

### 2.3 角色色（随主题变）

组件与页面**只引用角色色**，不直接写色板。暗色取值 = 游戏原样；亮色取值来自资料包的亮色主题（资料包标为网页补充）。

| 角色 | 暗色 | 亮色 | 用途 |
|---|---|---|---|
| `--ar-c-bg` | `#090C19` | `#F9EEDF` | 页面底 |
| `--ar-c-fg` | `#F9EEDF` | `#090C19` | 正文、标题、选中页签 |
| `--ar-c-fg-subtle` | `#EBDECB` | `#3B4050` | 次级正文、长段落 |
| `--ar-c-fg-muted` | `#A4A5AA` | `#606676` | 说明、未选中页签、占位符 |
| `--ar-c-accent-text` | `#FFBC13` | `#8A5A00` | 琥珀色文字（眉标）；亮色下加深到 5.2:1 |
| `--ar-c-line` | `#606676` | `#CEC1B0` | 1px 描边、分隔线 |
| `--ar-c-line-faint` | 米白 × 0.2 | 蓝黑 × 0.12 | 弱分隔 |
| `--ar-c-panel` | 蓝黑 × 0.8 | `#EBDECB` | 深色面板 |
| `--ar-c-panel-glass` | 蓝黑 × 0.6 | 米白 × 0.72 | 玻璃面板（配模糊） |
| `--ar-c-card` / `-card-edge` | `#F9EEDF` / 无 | `#FFFCF7` / `#CEC1B0` | 米白卡片；亮色下纸白 + 1px 内描边 |
| `--ar-c-control` / `-control-fg` | `#2E3241` / `#CEC1B0` | `#CEC1B0` / `#090C19` | 圆形图标钮、开关关闭轨道 |
| `--ar-c-contrast` / `-contrast-fg` | `#F9EEDF` / `#090C19` | `#090C19` / `#F9EEDF` | 反差按钮 |
| `--ar-c-ghost` | 米白 × 0.4 | 蓝黑 × 0.08 | 幽灵按钮底 |
| `--ar-c-field` | 蓝黑 × 0.6 | `#FFFCF7` | 输入框、设置行 |
| `--ar-c-track` | 米白 × 0.6 | 蓝黑 × 0.12 | 进度条轨道 |
| `--ar-c-bar-fade` / `-bar-band` | 近黑 / 黑 × 0.6 | 米白 × 0.97 / 米白 × 0.6 | 顶栏渐隐背板 |
| `--ar-c-scrim` | 蓝黑 × 0.92 | 米白 × 0.92 | 图上叠字的遮罩起点 |

**分层阶梯【本站】**：资料包只有「页面底 / 面板 / 控件」三档，本站的筛选栏、侧栏、列表需要更细的层次，所以在页面底与 Tertiary 之间按米白混入比例补 4 档（亮色反过来混入蓝黑）：

| 角色 | 暗色 | 亮色 |
|---|---|---|
| `--ar-c-layer-1` | bg 混 4% fg | bg 混 3% fg（≈ `#F1E6D8`） |
| `--ar-c-layer-2` | bg 混 7% fg | bg 混 6% fg |
| `--ar-c-layer-3` | bg 混 10% fg | bg 混 9% fg |
| `--ar-c-layer-4` | `#2E3241`（Tertiary） | `#CEC1B0`（SecondaryLight） |

### 2.4 表面上下文【本站】

米白卡片（以及亮色下的深色反差块）上的文字颜色要整体反转。做法是给这类容器加 `data-surface="card"`，在容器内**重新声明角色色**（`--ar-c-fg` → 蓝黑、`--ar-c-fg-muted` → `#606676`、`--ar-c-line` → `#CEC1B0` …）。子元素继续写同样的角色类，自动得到正确的颜色，不必逐个改。

### 2.5 与现有 MD3 语义类的映射（迁移层）

现有页面大量使用 `bg-surface-container`、`text-on-surface-variant` 等 Tailwind 语义类（`text-on-surface-variant` 144 处、`text-on-surface` 88 处、`text-primary` 53 处 …）。第 2 阶段先把这些 `--md-sys-color-*` 变量**改为指向 ARC 角色色**，全站立即换肤，页面代码不动；之后在第 3–6 阶段逐个组件、逐页改写成 ARC 的写法。

| MD3 角色 | → ARC 角色 |
|---|---|
| `surface` / `background` | `c-bg` |
| `surface-container-lowest` / `-low` / （默认）/ `-high` / `-highest` | `c-bg` / `c-layer-1` / `c-layer-2` / `c-layer-3` / `c-layer-4` |
| `surface-card` | `c-layer-1`（数据页里的「卡片」默认是深色面板，米白卡片要显式选用，见 8.2） |
| `on-surface` / `on-surface-variant` | `c-fg` / `c-fg-muted` |
| `outline` / `outline-variant` | `c-line` / `c-line-faint` |
| `primary` / `on-primary` | 琥珀 `complementary` / 蓝黑 |
| `primary-container` / `on-primary-container` | 琥珀 × 0.14 / `c-accent-text` |
| `secondary` / `on-secondary` | `c-contrast` / `c-contrast-fg`（焦点环、反差块） |
| `secondary-container` / `on-secondary-container` | 选中态：`#CEC1B0` / 蓝黑（两种主题相同，取自游戏「选中按钮」） |
| `tertiary` 系列 | `positive` 青蓝及其 × 0.16 底 |
| `error` 系列 | `negative`（亮色文字用 `negative-dark`）及其 × 0.16 底 |
| `warning` / `success` 系列 | `highlight` / `positive` |
| `inverse-surface` / `inverse-on-surface` | `c-contrast` / `c-contrast-fg` |
| `scrim` | 见 6.1 |

---

## 3. 字体

### 3.1 家族（以方案 A 为准，待确认）

| 角色 | 字体 | 字重 | 用途 |
|---|---|---|---|
| Display | **Prompt** | 900 / 700 | H1–H3、弹窗标题、页面标题 |
| UI | **Urbanist** | 900 / 700 / 500 | H4–H6、按钮、页签、标签、导航 |
| Body | **Barlow** | 500 / 600 / 700 | 正文、说明、表格 |
| Mono | **JetBrains Mono** | 700 | 数字：计数、重量、计时、快捷键 |
| 中文 / 日文 | 系统字体栈（沿用现有按 `data-ui-locale` 切换的 PingFang / 微软雅黑 / Hiragino / Noto Sans CJK） | 400 / 700 两档 | 汉字、假名、全角标点 |

- 字体用 Fontsource 自托管（与仓库现有的 `@fontsource-variable/roboto-flex` 同一做法），只装 latin 子集；Roboto Flex 移除。
- **中文只有两档字重**：500 → 400，600 / 700 / 900 → 700。用 `@font-face` 声明一个只有 400、700 两个字面的 `ARCR CJK` 家族（`local()` 指向系统字体），避免可变字体把 900 渲染成 Black。
- 日文页沿用现有日文字体栈；中文页的全角标点（？！：（））按资料包建议优先取 JP 字形（居中）。

### 3.2 文字层级

资料包按 1920 画布给字号，网页按 0.8 缩放并取整（`--ar-scale`，见 5.1）。下表是默认档（0.8）的实际 px：

| 角色 | 字体 / 字重 | 字号 | 行高 | 大写 | 替换现有 |
|---|---|---|---|---|---|
| `ar-h1` | Prompt 900 | 43 | 1.15【本站：大标题收紧】 | ✓ | `type-display-*` |
| `ar-h2` | Prompt 900 | 32 | 1.2 | ✓ | `type-headline-l/m` |
| `ar-h3` | Prompt 900 | 26 | 1.25 | ✓ | `type-headline-s` |
| `ar-h4` | Urbanist 900 | 19 | 1.2 | ✓ | `type-title-l` |
| `ar-h5` | Prompt 700 | 16 | 1.4 | — | 标题栏标题 |
| `ar-h6` | Urbanist 700 | 14 | 1.2 | ✓ | `type-title-m/s`、眉标 |
| `ar-subheader` | Urbanist 700 | 16 | 1.2 | ✓ | 页签、导航项 |
| `ar-button` | Urbanist 700 | 16（紧凑 13） | 1 | ✓ | `type-label-l` |
| `ar-body` | Barlow 500 | 16【本站：资料包 19，正文网页偏大，取 16】 | 1.5（长文 1.7） | — | `type-body-l` |
| `ar-details` | Barlow 500 | 15 | 1.4 | — | `type-body-m` |
| `ar-caption` | Barlow 600 | 13 | 1.3 | ✓（标签内） | `type-body-s`、`type-label-m/s` |
| `ar-mono` | JetBrains Mono 700 | 跟随所在层级 | 1.32 | — | 数值、快捷键 |

规则：
- 全大写只对拉丁字母生效；**源文案保持普通大小写**，大写由样式施加（三语 i18n 文案不需要改大小写）。
- 数量写 `×10`，比例写 `2/50`，千位固定用逗号 `3,780`（不跟随浏览器语言格式化）。
- 页面上主要文字只用 `fg`；降一级 `fg-subtle`，再降一级 `fg-muted`。不要自己调透明度。

---

## 4. 形状

### 4.1 圆角阶梯

| 令牌 | 默认档 px（0.8） | 用途 | 替换现有 |
|---|---|---|---|
| `--ar-radius-xs` | 2 | 稀有度 / 类别标签 | `rounded-md3-xs` 的标签用法 |
| `--ar-radius-sm` | 4（3.2→4） | 键帽、计时、进度条、徽标 | `rounded-md3-xs` |
| `--ar-radius-md` | **8**（6.4→8，最常用） | 卡片、物品格、提示框、菜单 | `rounded-md3-sm/md` |
| `--ar-radius-lg` | 12（9.6→12） | 面板、弹窗、抽屉、大浮层 | `rounded-md3-lg/xl` |
| `--ar-radius-xl` | 28 | 大胶囊区块 | `rounded-md3-xxl` |
| 半高 | 高度 / 2 | 按钮、输入框、页签、设置行、开关、搜索框 | `rounded-md3-full`、`rounded-md3-lg-inc` |

- 圆角在缩放档之间取整到 4 的倍数（太小的圆角缩放后会显得发虚）。
- **分段卡**：上段只圆上两角、下段只圆下两角，可以上下拼接（弹窗、提示框底部数值条）。
- 去掉 MD3 的按下变形（`active:rounded-*`）和形状插值。

### 4.2 描边

| 类型 | 规格 | 用途 |
|---|---|---|
| 细描边 | 1px `c-line` | 输入框、设置行、空槽、面板、表格 |
| 弱描边 | 1px `c-line-faint` | 深底上的弱边界、列表分隔 |
| 强调描边 | 2px `c-fg`（或琥珀） | 选中页签、选中物品格、聚焦的输入框 |
| 悬停流光 | 2px 渐变，外扩 4px，圆角 = 宿主 + 4 | 可点击的块（第 6.4 节） |

---

## 5. 间距、尺寸、栅格

### 5.1 缩放档位

沿用资料包的 `--ar-scale` 思路，但只在**根上设一个值**，所有尺寸令牌都是 `calc(游戏值 × var(--ar-scale))`：

| 条件 | `--ar-scale` | 说明 |
|---|---|---|
| 默认（≥ 840px） | 0.8 | 资料包推荐的网页档 |
| < 840px（compact / medium 窗口） | 0.75 | |
| **紧凑密度开启** | 0.7 | 接管现有「紧凑密度」设置项【本站】 |

断点继续用仓库现有的 4 档（600 / 840 / 1200 / 1600），不改。

### 5.2 间距

4px 网格：4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64。Tailwind 默认间距已经是 4 的倍数，页面继续用 `gap-2`、`p-4` 等，不另建间距类。

- 卡片内边距 16 / 20；面板内边距 20 / 24；区块之间 48–64；栅格间距 16（紧凑）/ 24。
- 页面容器最宽 1440（`PageContainer wide` 为 1824 × 0.8 ≈ 1460，取 1440）；两侧留白 24，窄屏 16。

### 5.3 控件尺寸（默认档 0.8，括号内为游戏值）

| 控件 | 高度 | 说明 |
|---|---|---|
| 标签（chip、稀有度） | 20（24） | |
| 键帽 | 24（30） | 快捷键提示 |
| 紧凑按钮、排序、页签、导航项 | 32（40） | |
| **标准按钮、输入框、设置行、搜索框** | **44（56）** | |
| 顶栏 | 52（64）+ 渐隐带 | 现有 `--app-bar-h: 4rem` 改为跟随缩放 |
| 大行动按钮（首页主 CTA） | 64（80），圆角 12 | 「推进流程」的按钮用小圆角矩形，与胶囊区分 |
| 物品格 | 76 × 76（96），间距 8；物品页网格最小 92（紧凑 76） | |
| 图标 | 16 / 20 / 24 / 28 / 32 | |

触屏（`pointer: coarse`）下任何可点击元素的点击区不小于 40×40（视觉尺寸不变，用透明外扩撑大点击区）【本站】。

---

## 6. 效果

### 6.1 模糊与遮罩

| 档位 | 值 | 用途 |
|---|---|---|
| `--ar-blur-card` | 4px | 玻璃面板（顶栏、侧栏、筛选栏） |
| `--ar-blur-options` | 8px | 设置面板 |
| `--ar-blur-modal` | 10px | 弹窗、命令面板、图片预览背景 |
| `--ar-blur-fullscreen` | 20px | 全屏抽屉（移动端侧栏、底部抽屉） |

- 游戏的弹窗背景**只模糊不压暗**；网页没有 3D 场景，纯模糊在平面页面上不够分离，所以加一层 `c-bg × 0.5` 的遮罩【本站】。
- `prefers-reduced-transparency` 或不支持 `backdrop-filter` 时，玻璃面板退回不透明的 `c-layer-2`（沿用现有降级逻辑）。
- 移动端一屏最多一层 `backdrop-filter`。

### 6.2 投影

几乎没有。只有浮层（Menu、Select 下拉、Tooltip、命令面板）带一圈**向外 4px 的柔和暗晕**：`0 0 4px 0 rgb(0 0 0 / .25)`（亮色 `rgb(9 12 25 / .14)`）。MD3 的 `shadow-elev-1…5` 全部改为这一档或无。

### 6.3 顶栏背板

沿用游戏顶栏的做法：上 52px 是 `c-bar-band` 色带，整条往下 20px 线性渐隐到透明；内容滚到顶栏下方时色带加深（替代现有的 `scroll-edge`）。

### 6.4 悬停流光（自绘）

结构照资料包：在宿主外侧 4px 画一圈 2px 的环，环里是一条斜向滚动的彩带；悬停 / 键盘聚焦时**瞬间出现**（不淡入），离开瞬间消失。

- **渐变【本站自绘】**：`#090C19 → #5B1890 → #A65BFF → #2FD8FF → #F9EEDF（长段）→ #090C19`，6 种颜色（位置 0 / 0.2 深底，0.3 紫，0.4 亮紫，0.48 青，0.6–0.88 米白，1 深底），不使用游戏贴图取样值。
- **彩带在宿主自身的 UV 空间里**（与资料包 `glow-border.css` 同一几何）：方向角 −0.18 圈，一个周期正好铺满整个环框，所以不论控件宽窄，环上都只有一段紫→青→长段米白；不能用固定像素周期（宽卡片上会重复出现多段同色）。
- 周期 2s 滚动 + 3s 起伏；纯 CSS，在合成线程上跑；只在激活时启动动画。
- 宿主和祖先**不能有 `overflow: hidden`**（会把环裁掉）；需要裁图时让图片自己带圆角。
- 不加流光的：导航页签、侧栏导航项、列表行、菜单项（这些间距为 0 或太密，悬停改底色 / 字色）；禁用态。
- `prefers-reduced-motion`：彩带静止（环照常出现，作为悬停 / 焦点指示）。
- 实现为一个 React 组件无关的 CSS 类 `ar-glow` + 一个空的 `<span class="ar-glow-fx" aria-hidden>`；在 Button、IconButton、Card（可点击）、物品格、命令面板结果项里内置。

### 6.5 焦点指示

键盘焦点 = **流光 + 2px 实线 `c-fg` 环（外扩 2px）**。流光的部分色段和页面底同色，单独作为焦点指示不够稳，所以叠一圈实线【本站】。替换现有的 `focus-ring`（3px secondary）和 `[data-shortcut-focused]` 的样式。

---

## 7. 动效

### 7.1 时长与缓动

| 令牌 | 值 | 用途 | 替换现有 |
|---|---|---|---|
| `--ar-dur-micro` | 150ms | 颜色、状态切换 | `duration-md3-short*` |
| `--ar-dur-fast` | 250ms | 菜单、提示、通知淡入 | `medium1` |
| `--ar-dur-standard` | 300ms | 面板、抽屉、弹窗入场；列表错峰总长 | `medium2–4` |
| `--ar-dur-swap` | 500ms | 内容交叉淡化 | `long*` |
| `--ar-ease-standard` | `cubic-bezier(.333, 0, .667, 1)`（smoothstep） | **唯一缓动** | 全部 `ease-md3-*` |
| `--ar-ease-emphasis` | `cubic-bezier(.333, 1.1, .667, 1)` | 仅用于 0.8 → 1 的缩放强调 | — |

页签选中框和侧栏选中框不用固定时长，按资料包 `Vector2DInterpTo` 插值跟随（速度 24，约 0.15–0.2s 到位，`lib/interp.ts` + `useInterpRect`）；首次测量、窗口或密度变化、减少动态效果时直接吸附。

`lib/motion.ts` 的弹簧预设（`md3Spatial*`、`springSnappy`、`springSheet` …）全部改为补间：`{ duration: 0.3, ease: [0.333, 0, 0.667, 1] }`，导出名保持不变，调用方不改。底部抽屉拖拽未达到关闭阈值时用补间回位（0.25 s smoothstep，见 14.4 第 9 条），不再保留 `springMomentum` 弹簧。

### 7.2 规则

1. 没有弹性、没有回弹、没有过冲。
2. 位移只走单轴：内容从下方上浮（最多 24px【本站：资料包 100px × 0.8 在网页上太远】），抽屉从所在边缘滑入。
3. 透明度只在 0 与 1 之间变化；常驻半透明用透明度令牌，不做动画。
4. **路由切换瞬切**，不做整页淡入淡出；目标页的区块可以错峰入场（每项延迟 50ms，最多 6 项）。
5. 高频反馈（悬停）不做位移或缩放。
6. 退场 = 入场镜像，时长取入场的 2/3。
7. `prefers-reduced-motion`：关闭入场位移、错峰、流光滚动、新内容脉动、加载转圈旋转（改为透明度呼吸）；抽屉和弹窗改为直接出现。
8. 错峰入场统一用 `ar-enter` 工具类（`--i` 为步数，CSS 封顶 5 步）；组件里用 `arEnter(i)`（`md3/Patterns`）生成类名和样式。`PageHeader` 自带入场（眉标 0、标题 1、描述 2、动作 3），页面已自行包裹时传 `enter={false}`。只给首屏内容加，折叠线以下不加。

---

## 8. 组件视觉规则

> 对外 props 与行为契约保持兼容：下面的「变体映射」说明现有 MD3 变体名对应到哪种 ARC 外观，调用方不改代码也能得到合理结果。

### 8.1 按钮 `Button` / `IconButton` / `Fab`

- **形状**：胶囊（半高圆角）。`shape="square"` 改为圆角 8 的矩形（「推进流程」按钮）。
- **文字**：`ar-button`（Urbanist 700 全大写），图标 20。
- **尺寸**：`xs` 28 · `s` 32（紧凑）· `m` 44（标准）· `l` 56 · `xl` 64（大行动按钮，圆角 12）。默认 `s` 保持不变，所以多数调用点仍是紧凑尺寸。
- **变体映射**：

| MD3 变体 | color | ARC 外观 |
|---|---|---|
| `filled` | primary | 琥珀底 + 蓝黑字（每屏最多一个） |
| `filled` | secondary | 反差：暗色下米白底蓝黑字，亮色下蓝黑底米白字 |
| `filled` | tertiary | 青蓝底 + 蓝黑字 |
| `filled` | error | 红底 + 米白字（危险操作） |
| `tonal` | 任意 | 控件色 `c-control` 底 + `c-fg` 字（资料包 tertiary 按钮） |
| `outlined` | 任意 | 透明底 + 1px `c-line` + `c-fg` 字 |
| `text` | 任意 | 透明底 + `c-fg-muted` 字，悬停变 `c-fg`（不加流光） |
| `elevated` | 任意 | 幽灵：`c-ghost` 底 + `c-fg` 字 |
| `selected=true` | — | 选中：`#CEC1B0` 底 + 蓝黑字 + 尾部对勾 |

- **状态**：悬停 = 流光，底色不变；按下 = 无形变，底色 × 0.85 亮度 100ms；禁用 = 透明底 + `c-fg` × 0.4 字，无流光。
- **IconButton**：44 点击区里画 32 的圆；`standard` 无底、`filled`/`tonal` 为 `c-control` 圆底、`outlined` 为 1px 线圈；图标 `c-control-fg`。
- **Fab**（筛选入口 `FilterTabHandle`）：胶囊，米白反差底 + 蓝黑字 + 4px 暗晕；收缩时变 44 圆。

### 8.2 卡片与面板 `Card` / `Surface` / `SectionCard`

| 变体 | ARC 外观 | 何时用 |
|---|---|---|
| `filled`（默认） | 深色面板：`c-layer-1` 底，圆角 12 | 数据页里成组的内容、列表项容器 |
| `outlined` | 深色面板 + 1px `c-line` 内描边 | 侧栏信息块、设置分组、预留模块卡 |
| `elevated` | **米白卡片**：`c-card` 底，圆角 8，`data-surface="card"` 反转文字色 | 首页模块入口、物品详情、强调信息（一屏不宜超过一组） |

- 可点击卡片带流光，不再有悬停上浮或阴影加深。
- `Surface tone` 映射到 2.3 的分层阶梯。
- 卡片标题 `ar-h4`，正文 `ar-body`；卡片上的眉标用 `ar-h6` + `c-accent-text`（米白卡片上改用 `#8A5A00`）。

### 8.3 标签 `Chip` / `Badge`

- **Chip**：高 20、圆角 2、`ar-caption` 全大写、左右 6。
  - `assist` / `suggestion`：`c-layer-3` 底 + `c-fg-subtle` 字。
  - `filter`：未选中 1px `c-line` + `c-fg-muted`；选中 `#CEC1B0` 底 + 蓝黑字 + 对勾（与选中按钮一致）。
  - `input`：同 assist，尾部 16 的关闭钮。
  - 筛选面板里的多选标签高度用 28，便于点击【本站】。
- **稀有度标签**：新增 `rarity` 属性，三段式（类别图标 + 类别 + 稀有度）同底色、段间 2px，颜色按 2.2。
- **Badge**：琥珀底蓝黑字的胶囊，16 高，Mono 700 数字；只给「新内容 / 计数」用。
- **新内容标记**：16px 琥珀点 + 旋转弧（「预留模块」角标改用这个风格的静态版）。

### 8.4 输入 `TextField` / `Select` / 搜索框

- 胶囊，高 44，`c-field` 底 + 1px `c-line`；聚焦 2px `c-fg`，无浮动标签动画的下划线。
- MD3 `filled` 与 `outlined` 两种变体视觉统一为上述胶囊；标签（label）放在输入框上方，`ar-h6` `c-fg-muted`，不再浮动嵌在边框里（移除 `--md3-tf-label-bg` 机制）。
- 错误：1px → 2px `negative`，下方说明 `ar-caption` 红字。
- `Select` 触发器同输入框，右侧 20 的下拉箭头；弹出列表同 Menu（8.7）。放进选项行时用 `appearance="inline"`：不画胶囊，只留“值 + ⌄”，字形同选项行的值，⌄ 与 ‹ › 同色同 32 方框；弹出列表右缘对齐触发器，最窄 200。
- 顶栏搜索入口：胶囊、`c-layer-2` 底、左侧搜索图标、右侧 `⌘K` 键帽。

### 8.5 选择控件 `Switch` / `Checkbox` / `Radio` / `Slider` / `RangeSlider`

- **Switch**：52×32 → 默认档 42×26；轨道关 `c-control`、开 `c-fg`；旋钮蓝黑（开）/ 米白（关，亮色反转）；轨道内有 ✕ / ✓ 小图标；100ms 线性。
- **Checkbox**：18 方框、圆角 4、1.5px `c-line`；选中 `c-fg` 底 + `c-bg` 对勾。
- **Radio**：18 圆、1.5px `c-line`；选中 `c-fg` 外圈 + 8 实心点。
- **Slider**：4 高轨道 `c-track`、圆角 4；已选段 `c-fg`；手柄 16 圆、`c-fg` 底、聚焦时流光。数值气泡用 Mono。
- 设置面板里的开关行用「设置行」样式（`.ar-option`，README 10.8）：胶囊行高 56×scale、`c-field` 底 + 1px `c-line`，名称从行左 45×scale 起笔，开关或 ‹ 值 › 在右、距行右 22×scale，行距 8。交互见 14.8。

### 8.6 页签与分段 `Tabs` / `SegmentedButton` / `ConnectedButtonGroup` / `ButtonGroup`

- **Tabs**：高 32、Urbanist 700 全大写；未选中 `c-fg-muted`，悬停 `c-fg`，**选中 `c-fg` 字 + 2px `c-fg` 胶囊框**，选中框按插值速度 24 在页签间滑动（约 0.15–0.2s，见 7.1）；窗口、密度、语言变化和减少动态效果时直接吸附。可滚动页签只横向滚到选中项，不带动页面纵向滚动。不加流光、不用下划线。
- **SegmentedButton / ConnectedButtonGroup**：整组外框 1px `c-line` 胶囊；选中段 `#CEC1B0` 底 + 蓝黑字 + 对勾；段间 1px 分隔。纯图标段的名称用 ARC 提示框显示，不用原生 `title`。
- **键盘**：左右方向键到首项或末项停住，不循环；Home/End 跳到两端。再次点击已选中的项不会重复触发 `onValueChange`。
- **`SegmentedButton activation`**：默认 `auto`（焦点移到哪项就选哪项）；`manual` 时方向键只移动焦点，Enter/空格或点击才提交，用于会触发跳转的选项。
- **`Tabs hotkeys`**：Q/E 切换上一个/下一个页签（到两端停住），页签列表带 `aria-keyshortcuts="Q E"`；两侧显示 Q/E 键帽，只在键盘模式显示（`data-hint="keyboard"`），指针点键帽也能切换，到端的键帽降到 0.4 不透明度。同一时刻只有最后挂载的一组响应。
- **锁定页签**（`locked` / `lockedReason`）：20 锁图标 + 40% 弱化文字，`aria-disabled`，仍可聚焦；提示框和 `aria-describedby` 给出原因（默认「已锁定」）；点击、方向键选择、Q/E 都不会选中它。

### 8.7 菜单 `Menu` / 下拉

- 深色浮层：`c-layer-3` 底、圆角 8、1px `c-line-faint`、4px 暗晕；内边距 4。
- 菜单项高 36、圆角 4、`ar-details`；高亮 `c-layer-4` 底；选中项左侧 2px 琥珀竖条 + `c-fg`。
- **只有一个高亮**：指针移到菜单项上会直接让它获得焦点，悬停和键盘共用同一个高亮，没有单独的悬停底色。方向键到首项或末项停住。
- 入场：只做透明度 0→1 淡入，150ms（替代 MD3 的 scaleY 展开，不再位移）。打开时播放 `UI.Sound.ContextualMenu.Open`（界面音效开启时）。

### 8.8 弹窗类

所有弹窗继续走 `useOverlay`（焦点陷阱、滚动锁定、Esc 逐层关闭、返回键只关最上层），这里只改外观。

| 组件 | 外观 |
|---|---|
| `Dialog` / `Modal` | **两段式**：上段米白卡片（`data-surface="card"`，内边距 32，标题 `ar-h3`、正文 `ar-body`），下段蓝黑按钮条（内边距 24，按钮间距 16）；圆角 12；背景模糊 10 + 遮罩。主按钮琥珀、次按钮幽灵。尺寸 `s` 480 / `m` 624（780×0.8）/ `l` 880 / `full`。内容很长的 Modal（物品详情）上段可滚动，按钮条固定在底部 |
| `SelectorModal` | 两段式；上段改为深色（`c-layer-1`），因为它是一整屏可滚动的选择列表，米白大面积会刺眼【本站】；搜索框置顶，候选项用物品格或列表行 |
| `ImagePreviewModal` | 全屏 `c-bg × 0.92` + 模糊 20；工具栏为底部居中的胶囊组（幽灵圆钮）；图片无边框，圆角 8 |
| `SideSheet` | 从右侧滑入的深色面板 `c-layer-1`，左侧 1px `c-line`，顶部标题栏（返回钮 + 竖线 + `ar-h5` 标题）；300ms |
| `BottomSheet` | 深色面板，顶部两角圆 12，拖动把手 32×4 `c-line`；手势与吸附行为不变 |
| `CommandPalette` | 顶部 15% 处居中，宽 640；搜索栏为大胶囊（高 52，`ar-h4` 输入字）；结果区深色面板；结果项高 44，键盘高亮项 `c-layer-4` 底 + 左侧琥珀竖条；底部一行键帽提示（↑↓ 选择 · ↵ 打开 · Esc 关闭） |
| `SettingsPanel` | 右侧抽屉，模糊 8；分组标题为「文字 + 横线」（`ar-subheader` + 1px 线，间距 32）；每个设置项是设置行 |
| `KeyboardShortcutsHelp` | 两段式弹窗；快捷键列表左键帽右说明 |
| `Snackbar` | 深色条（两种主题都深色）、圆角 8、1px `#606676`；屏幕顶部 10% 水平居中；纯淡入 250ms；标题 `ar-h4` 米白，小标题 `ar-caption` 中灰 |
| `Tooltip` | 简版（`.ar-tooltip--simple`，README 10.6）：米白小卡、圆角 8、内边距 12×scale / 6、`ar-caption` 全大写，最大宽 400×scale，浮层投影；150ms 淡入。物品提示框见 14.7 |

**交互补充**：
- **`TitleBar`**（`md3/TitleBar`）：浮层标题栏统一为「圆形 tonal 返回钮 → 1×24 竖线（两侧 16）→ `ar-h5` 标题 → 16×1 短线 + `ar-h6` 副标题 → 标题栏动作 → 仅键盘模式显示的 Esc 提示」。SideSheet（新增 `subtitle` / `ariaLabel`）、侧滑和底部筛选面板、手机全屏 Dialog 的头部都用它；常驻筛选栏保留收起图标。返回类按钮一律用 `UI.Sound.Button.BackExit`。
- **`Dialog` 新属性**：`role`（`dialog` / `alertdialog`）；`aria-describedby` 自动指向 `supportingText`；`equalActions` 让按钮等宽分栏（间距 24×scale，手机上纵向排列且主按钮在上）；`backAction` 在按钮条最左放幽灵「返回」钮（键盘模式带 Esc 键帽）；`escHint` 控制标题 × 旁的 Esc 提示；`initialFocus` 为 `primary`（`[data-primary]`）、`close` 或一个 ref。`Modal` 有按钮时默认显示返回钮（`showBack`），不再强制 ×。
- **`ConfirmDialog`**（`md3/ConfirmDialog`）：`role=alertdialog`，宽约 780，等宽按钮；左侧幽灵「取消」（Esc 键帽），右侧主按钮。`tone="danger"` 为红色，初始焦点落在「取消」；`primary` 初始焦点落在主按钮。`irreversible` 时正文后追加「此操作无法撤销」。它也是长按按钮在辅助技术下的回退确认框（见 14.3）。
- **筛选面板加入浮层栈**：侧滑态和底部抽屉态的 `FilterDrawer` 走 `useOverlay`（`role=dialog`、焦点陷阱、Esc 逐层关闭、返回键关闭；触屏上不锁定页面滚动，避免移动端重排闪动）；常驻态不注册。中屏遮罩加模糊 8，手机只压暗。关闭后焦点回到 Fab 或页头的筛选按钮。
- **下拉关闭**（`useSheetDragDismiss`）：底部抽屉和底部筛选面板下拉超过 min(120px, 面板高 25%) 或速度超过 500px/s 时关闭，否则 0.25s smoothstep 回位，无弹簧；只能从把手和标题行拖动（framer `dragControls`，`dragListener: false`），面板内容的指针事件不受影响；减少动态效果时禁用拖拽；把手 `aria-hidden`。`BottomSheet` 标题行常驻一个真实的关闭按钮（读屏、切换控制、语音控制都可用），键盘模式下另显示装饰性的「Esc 返回」提示。
- **命令面板**：输入框为 `role=combobox`，结果为 `role=listbox` + `role=option`（不是按钮、不占 Tab 位），`aria-activedescendant` 指向当前项；↑↓ 到两端停住；底栏键帽提示只在键盘模式显示。

键帽（快捷键提示）：高 24、圆角 4、Urbanist 700；页面上浅底深字（暗色）/ 深底浅字（亮色）；卡片和按钮里黑底米白字。

### 8.9 进度与加载 `LinearProgress` / `CircularProgress` / `LoadingIndicator`

- **线性进度**：高 6、圆角 3；轨道 `c-track`，填充 `c-fg`（默认）或 `positive`（进度语义）；不定进度为一段 30% 的填充块匀速往返。
- **圆形进度**：线宽 4、填充 `positive`、轨道 `#A4A5AA × 0.6`。
- **加载指示**（替代 MD3 的变形多边形 `md3-loading.css`）：自绘的「三段弧」转圈，`c-fg × 0.4`，2.094s 一圈，匀速。`generate-md3-loading-shapes.mjs` 及其产物停用。
- **延迟出现**：`LoadingIndicator` / `LoadingState` 有 `delayMs`（默认 300，`LOADING_DELAY_MS`），300ms 内只渲染同尺寸的空占位并带 `aria-busy`，快速完成的等待不闪转圈；需要立即显示时传 `delayMs={0}`。`useDelayedFlag(active, delayMs)` 供其他组件复用。
- 不带 `value` 的 `CircularProgress` 直接渲染 `LoadingIndicator`；不带 `value` 的 `LinearProgress` 已标为弃用，普通等待改用 `LoadingIndicator`。
- 整页加载器 `ArcrLoader` 已移除（资料包 README 13 第 5 档）：页面加载用 `LoadingState`。

### 8.10 列表与杂项 `List` / `ListItem` / `Divider`

- 列表行高 44（两行 56），悬停 `c-layer-2` 底，选中 `c-layer-3` 底 + 左侧 2px 琥珀竖条；行间 1px `c-line-faint`。
- `Divider`：1px `c-line`（米白卡片内 `#CEC1B0`）。

### 8.11 物品格（新增）

物品列表、配装槽、选择器里的物品用 ARC 物品格表示：
- 1:1 按游戏还原（0.2.137.147）。控件参数来自包体：`WBP_InventoryTileWidget`（底栏 24、内边距 3/3/3）、`WBP_InventoryItemSlot`（图标 72、上移 12；描边 RoundedBox 圆角 8、宽 1；类型图标 20；数量用文字样式 Details = Barlow Medium，右内边距 2；阶级图标 20）；颜色来自字节码 `UInventoryTileWidget` / `UIInventoryUtils`：品质 1–5 依次为 RarityNone `#6C6C6C`、RarityCommon `#26BF57`、RarityRare `#00A9F2`、RarityEpic `#CC3099`、RarityLegendary `#FFC600`，0 或缺省按 RarityNone 且不画弧角；底栏 Secondary `#090C19`；描边基色 SecondaryDark `#606676`。
- 材质 `M_UI_InventoryItemTile` 只有编译后的着色器，弧角、底色染色和描边渐变按 4K 截图（`verify-shots/A5_1.png`、`B6.png`，UI 缩放 2）逐像素量取：每档品质的弧角是一个圆外、圆心左下象限内的区域（圆心/半径见 `arc-tokens.css`，拟合误差 ≤0.25 px）；底色有一层从左上方外一点（左上角上方 20 px）按角度衰减的微光和品质染色（左缘染色强度 5% / 7.5% / 15% / 31%）；描边从左下的品质色按到左下角的距离渐变到右上的 SecondaryDark。与截图对比误差多在 ±5 色阶内。
- 底栏：左为类型图标（游戏原图，Primary 着色），规则同游戏 `ResolveItemTypeIcon`：先取物品元数据的 TinyIcon（武器是弹药类型），没有就取第一个 `UI.ItemClassification.Category.*` 标签在 `DA_ItemDisplayTagMetaData` 中的图标；右为 `×最大堆叠`；有阶级的物品改为 `T_UI_Icon_System_Tiers` 的 I–V 图标（SecondaryDark）。悬停时物品图放大 1.05（`IconScalingOnHovered`）。
- 稀有度不在格子上写字，名称在提示框和详情页里给出（中文用游戏叫法：普通 / 罕见 / 稀有 / 史诗 / 传说）。
- 悬停 = 流光；选中 = 2px `c-fg` 外框。
- 空槽：透明底 + 1px `c-line`，中心 `#606676 × 0.4` 的加号。

### 8.12 Patterns

| 组件 | 外观 |
|---|---|
| `PageHeader` | 眉标（`ar-h6` 琥珀）+ `ar-h2` 标题 + `ar-body` `c-fg-subtle` 描述；右侧放动作按钮；下方 1px `c-line-faint` |
| `SectionCard` | 区块头：眉标 + `ar-h3`，右侧 `s` 尺寸 tonal 按钮；内容放在 `filled` 面板里 |
| `Banner` | 深色面板 + 左侧 4px 语义色竖条（info `c-fg` / warning `highlight` / error `negative` / success `positive`）+ 24 图标。`live`（默认 false）为 true 时才带 `role=alert/status`，静态说明不打扰读屏 |
| `ErrorState` / `EmptyState` | 居中；48 图标圆底 `c-control`；`ar-h4` 标题 + `ar-body` 说明 + 一个按钮。`ErrorState` 一定带「重试」按钮 |
| `LoadingState` | 加载指示 + `ar-caption` 说明；同样延迟 300ms 出现（`delayMs`），之前为 `aria-busy` 空占位 |
| `LoadMore` | 全宽 tonal 按钮 + 已加载计数（Mono，非实时区域）；`onLoadMore` 收到点击事件，`detail === 0` 视为键盘触发，新内容加载后焦点移到第一个新项 |

`PageHeader` 自带错峰入场，见 7.2 第 8 条。

外链确认页 `/leave` 的「留在 ARCR.cc」：有历史记录时后退；否则尝试关闭标签页，100ms 后仍未关闭就跳回首页，按钮不会失效。
| `PageContainer` | 见 5.2 |

---

## 9. 外壳与版式

### 9.1 外壳结构（结构不变，只换皮）

保留「顶栏 + 左侧栏 + 内容 + 筛选栏」的结构和全部断点行为（侧栏可收起、移动端抽屉；筛选 ≥1600 常驻 / 中屏侧滑 / 窄屏底部抽屉；`FilterTabHandle` 唯一入口）。

| 部件 | 外观 |
|---|---|
| `MainNavbar` | 全宽顶栏，游戏式渐隐背板（6.3）；左：收起侧栏钮 + ARCR 字标；中：搜索胶囊；右：快捷键 / 设置圆钮。去掉现有的浮动玻璃胶囊 |
| `Sidebar` | 深色玻璃面板 `c-panel-glass` + 模糊 4，右侧 1px `c-line-faint`；分组标题 `ar-h6` `c-fg-muted`；导航项高 40、胶囊、Urbanist 700 全大写（中文不大写）；未选中 `c-fg-muted` → 悬停 `c-fg`；**选中 `c-fg` 字 + 2px `c-fg` 胶囊框**（与页签同语言）；「预留模块」为灰色空心圆点 + 读屏文字，悬停显示提示。收起态只显示 24 图标，选中态为 2px 圆框，名称用提示框显示在图标右侧 |
| `FilterDrawer` | 常驻态：深色面板 `c-layer-1`，左侧 1px `c-line-faint`；侧滑态：SideSheet 样式；底部抽屉：BottomSheet 样式。分组标题用设置分组样式（文字 + 横线） |
| `FilterTabHandle` | 8.1 的 Fab |
| `Breadcrumb` | `ar-caption` 全大写，`c-fg-muted`，分隔符为 1×12 竖线；当前页 `c-fg` |
| `MainFooter` | 顶部 1px `c-line`；左：字标 + 免责声明（`ar-details` `c-fg-muted`）；右：链接组；底部版本号 Mono |
| `ScrollToTop` | IconButton `filled` |

**侧栏交互**：
- 桌面侧栏是 `<nav aria-label="主导航">` 地标；移动端抽屉对话框有自己的名称，内部再放主导航 `<nav>`。收起与展开两套列表都渲染，靠 `sidebar-collapsed:` CSS 变体切换，首帧就是正确状态，不依赖 JS（`lib/sidebarState.ts` 为外部 store，`html[data-sidebar]` 为准）。
- **乐观选中**：普通左键点击导航项后，选中框立即移过去，不等路由完成；`aria-current` 仍跟随真实路径。修饰键点击（新标签打开）不触发。
- **共享滑动框**：每个列表只有一个选中框，按插值（速度 24）在项之间滑动；换页重新挂载外壳时从上一个位置接着滑。布局变化吸附，减少动态效果时直接跳到位。
- **键盘**：↑/↓ 在导航项间移动并到两端停住，Home/End 跳到两端；Tab 仍可逐项到达。
- 移动端抽屉和遮罩退场 0.2s smoothstep。

### 9.2 页面

| 页面 | 版式 |
|---|---|
| 首页 | **首屏**：无插图（不能用游戏美术），改为 `c-bg` 上的 CSS 几何背景——低对比度的 32px 网格 + 一道从右上斜下的琥珀细光带 + 底部渐隐到页面底；左侧 `ar-h1` 标题、`ar-body` 描述、一个琥珀大按钮 + 一个幽灵按钮。**模块目录**：米白卡片（elevated）网格，预留模块用深色面板 + 「预留」标记区分。**架构说明 / 状态卡**：深色面板。区块顺序自定义功能保留 |
| `/items` | 页头 + 搜索胶囊 + 结果计数；列表 / 网格两种视图：网格用物品格，列表用列表行（稀有度标签 + Mono 数值列）；详情 Modal 用两段式 + 物品详情卡样式（标签 → 名称 → 描述 → 数据行 → 底部数值条） |
| `/loadout` | 6 个槽位用物品格（空槽样式）；总重 / 回收价值用深色面板 + Mono 大数字；选择槽位打开 SelectorModal |
| 四个预留模块 | 页头 + 深色虚线框（1px dashed `c-line`）的「预留」占位面板 + 筛选 / 结构检查器入口；不加数据 |
| `/design-system` | 改为 ARC 组件陈列：色板、角色色、文字层级、按钮全变体、表单、弹窗、物品格、动效样例；保留现有的交互实验区 |
| `/about` | 文章版式：正文最宽 720，右侧吸顶目录（≥1200） |
| `/leave` | 居中两段式卡片：上段米白（目标地址用 Mono 显示），下段按钮条「继续前往」（反差按钮，不用琥珀——外链不是推进动作）+「返回」 |
| 404 / 错误页 | 居中：大号 Mono 状态码（`c-fg-muted`）+ `ar-h2` 标题 + 说明 + 返回按钮 |

---

## 10. 图标

- 继续使用 `@material-symbols/svg-400/rounded`（圆角风格与本规范一致），经现有的生成脚本按需抽取；新增图标后必须跑 `npm run generate:md3`。
- 单色，颜色取 `currentColor`；尺寸只用 16 / 20 / 24 / 28 / 32。
- 选中态不再切换「填充版」图标（MD3 习惯），选中靠框和字色表示；`activeIcon` 属性保留但默认不用。
- 圆形图标底（如空状态、设置钮）用 `c-control`。

---

## 11. 主题与设置（取决于待确认问题 1）

- 主题状态继续用 `<html data-theme="dark|light">`，首帧前的阻塞脚本保留；默认暗色。
- 角色色只有一套暗色、一套亮色（2.3），**不再由种子色生成**。
- 「主题光标」：光标颜色固定为米白 / 蓝黑（随主题），不再随种子色变化。
- 「紧凑密度」：切换 `--ar-scale`（5.1）。
- 「显示未实装内容」：行为不变。
- 「界面音效」：新增，默认关，存 `arcr-ui-sound`（14.10）。设置面板的交互形态见 14.8。
- `<meta name="theme-color">` 改为 `#090C19`（暗）/ `#F9EEDF`（亮）。

---

## 12. 无障碍

| 文字 | 暗色（底 `#090C19`） | 亮色（底 `#F9EEDF`） |
|---|---|---|
| 正文 `fg` | 17.0 | 17.0 |
| 次级 `fg-subtle` | 14.7 | 9.0 |
| 弱化 `fg-muted` | 7.9 | 5.0 |
| 琥珀文字 `accent-text` | 11.6 | 5.2 |
| 米白卡上的深色字 | 17.0 | 19.0（纸白卡） |
| 琥珀按钮上的深色字 | 11.6 | 11.6 |
| 红底米白字（危险按钮） | 3.2（只满足大字号）→ 危险按钮文字用 700 字重、≥16px | 同左 |

- `c-line` 不承担信息，低于 3:1 是有意的；但输入框聚焦、选中态必须用 2px `c-fg`。
- 焦点指示见 6.5；所有图标钮有 `aria-label`；稀有度和状态不只靠颜色。
- 保持现有的语义化标签、`aria-*`、按钮不嵌套按钮、`prefers-reduced-motion` 处理。

---

## 13. 实施映射（阶段计划）

| 阶段 | 内容 |
|---|---|
| 2 token 层 | 新建 `styles/arc-tokens.css`（色板、角色色、分层、缩放、字体、圆角、时长、流光）；`md3-schemes.css` 改为「MD3 角色 → ARC 角色」的静态别名（生成脚本改写或停用种子循环）；Tailwind `@theme` 增加 `ar-*` 颜色与 `type-ar-*` 字级，旧 `type-*` 暂时指向新字级；`lib/motion.ts` 改补间；字体切换；`theme-color` 更新 |
| 3 原语 | Button、IconButton、Fab、Card、Surface、Chip、Badge、TextField、Select、Switch / Checkbox / Radio / Slider、Tabs、Segmented、ButtonGroup、Progress、Loading、List、Divider、Tooltip、Snackbar、Patterns；新增 `ar-glow` 流光与物品格 |
| 4 弹窗 | Dialog、Sheet、Menu、Modal、SelectorModal、ImagePreviewModal、CommandPalette、SettingsPanel、KeyboardShortcutsHelp |
| 5 外壳 | AppShell、MainLayout、MainNavbar、Sidebar、FilterDrawer、FilterTabHandle、Breadcrumb、MainFooter、ScrollToTop |
| 6 页面 | 首页、items、loadout、四个预留模块、design-system、about、leave、404、error |
| 7 验收 | 三语 × 两种主题 × 四档宽度 × 键盘 / 减少动效 / hydration；`npm run lint`、`npm run build` |

---

## 14. 交互规范

本章规定交互行为，视觉规则见第 6–8 章。依据是资料包 README 第 10.3/10.4/10.6–10.11、11、12、13、14、15 节和 GUIDELINES 第 8 节；网页上的取舍标【本站】。用户已确认的决定见 14.11，本轮不做的见 14.12。`useOverlay.ts` 和 `lib/searchQuery.ts` 都不在本章改动范围内。

### 14.1 输入方式与按键提示

1. 页面在 `html[data-input]` 上记录最近一次输入方式，取值为 `keyboard`、`pointer` 或 `touch`（由 `lib/inputModality.ts` 维护；首帧前的脚本按 `(pointer: coarse)` 写初值）。在可编辑元素里打字、输入法组字时不会切成 `keyboard`。
2. 键帽只用 `KeyHint` 或 `Callout`，不再手写 `<kbd>`。键帽一律设 `aria-hidden`，读屏信息由 `aria-label` 和 `?` 帮助面板提供。
3. 键帽在浅色表面上用浅色版，在卡片、胶囊和按钮里自动换成深色版。键帽到文字间距 16×scale，相邻提示间距 30×scale；深色底上整条提示的不透明度为 0.6（`.ar-callout--dim`）。
4. 显示时机：只在 `data-input=keyboard` 时显示的有页签两侧的 Q/E、浮层里的 Esc 返回、筛选胶囊上的 F、加载更多的 M、命令面板底栏。
   - 【本站】顶栏的 ⌘K 是网页上常见的入口提示，在精确指针设备上一直显示，触屏上隐藏。
   - 【本站】长按按钮（14.3）上的键帽在所有输入方式下都显示，因为长按进度画在它外圈。
5. 修饰键按平台显示：Mac 显示 ⌘ ⌥ ⇧，其他平台显示 Ctrl Alt Shift。统一用 `formatShortcutComboForDisplay`。

### 14.2 焦点导航

1. **到头停住**：页签、分段按钮、菜单、下拉框、命令面板、j/k 列表、物品网格、侧栏导航、设置选项行里的方向键，走到第一项或最后一项都停住，不循环。Home/End 跳到首项或末项。
2. **页签 Q/E**：`Tabs` 开启 `hotkeys` 后，Q/E 切到上一个或下一个页签，到两端停住。以下情况不响应：带修饰键、焦点在可编辑元素里、正在输入法组字、有模态层打开（除非页签就在最上层的模态层里）。同一时刻只有一组页签响应 Q/E。锁定的页签（锁图标，可以聚焦但不能选中）会被跳过。
   - 【本站】Q/E 暂时只在组件库里使用，不用于跨页面跳转。
3. **分段按钮的激活方式**：默认 `auto`，焦点移到哪项就选中哪项。会触发路由跳转的选择不用自动激活（界面语言已改为下拉框，见 14.8）。
4. **物品网格**：焦点已经在某个物品格上时，方向键按二维移动（↑↓ 的步长等于实际列数），到边界停住，不会自动加载更多。焦点不在格子上时，方向键用于滚动页面。每个格子仍然可以用 Tab 到达。列表视图里 ↑↓ 等同 j/k。
5. **悬停与焦点同等对待，只有一个高亮**：菜单项在指针移动时直接获得焦点；键盘模式下网格屏蔽 `:hover` 流光；列表行的悬停和焦点使用同一种底色。
6. 全局快捷键只看“有没有模态层”，不看视口宽度：有 `[aria-modal=true]` 时，单键快捷键和组合序列（`[`、`g x`）不响应，⌘K 和 `?` 仍可叠加打开。

### 14.3 点按与长按

1. 查看、切页、筛选、外链跳转这类只读或可逆的操作，一律单击。
2. 会抹掉本地状态的三个操作改用 `HoldButton` 长按确认（D2）：设置“恢复默认设置 / 重置本地状态”、配装“清空全部槽位”、首页自定义弹窗里的“恢复默认布局”。规则如下：
   - 按住 0.8 s 匀速填满；中途松开、指针移出或按 Esc，进度在 0.1 s 内退回 0；填满后下一帧清零并执行。
   - 进度画在键帽外的 40×40、r10 圆角方框上，线宽 3.5，从顶边正中顺时针走。
   - 长按按钮不小于标准按钮高 56：`size` 为 xs / s 时按 m 渲染，40×40 进度框距上下边与圆角端都留 8；标签过长时换行而不是把键帽挤出按钮，超过两行才增高。
   - 指针按下后捕获指针；触屏长按时屏蔽系统菜单和文字选择。
   - 键盘按住 Enter 或空格同样有效（忽略自动重复），松开即取消；原生 click 会被拦截。
   - 读屏等辅助技术触发的单击（`event.detail===0` 且没有按住过程）改为弹出 `ConfirmDialog`（14.4 第 8 条），确认后执行同一动作。按钮用 `aria-describedby` 说明“按住 0.8 秒以确认”。
   - 完成后弹一条结果提示条（14.5）：“已恢复默认设置”“已清空 N 个槽位”“已恢复默认布局”。**不提供撤销。**
   - 执行后焦点留在按钮上；没有可重置的内容时按钮禁用（例如设置全部为默认值、配装没有已装备的槽位）。
   - 减少动效时，按住的时长不变，进度改为分段跳变，退回为瞬时。
   - 文案写成“(按住) + 动作”，例如“(按住) 恢复默认设置”；说明文字末尾写“此操作无法撤销。”。
3. 设置的重置范围：外观与偏好的全部本地键（含 `arcr-ui-sound`）、首页模块布局、筛选面板的会话状态。重置通过 `PREFS_RESET_EVENT` 通知首页和筛选上下文同步，不依赖刷新页面。
4. 单个槽位的“卸下”属于可以再装回去的低成本操作，保持单击。

### 14.4 浮层与返回

1. **Esc 就是返回**：所有模态浮层（Dialog、Sheet、选择器、图片预览、筛选面板的侧滑和底部两种形态）都走 `useOverlay`，按层逐级关闭，浏览器返回只关最上层。≥1600 的常驻筛选栏不入栈。
2. 能离开页面的浮层（筛选面板、设置、快捷键帮助、物品详情）同步浏览器历史。浮层里会离开当前页面的链接，先关闭浮层，再用 `replace` 跳转，避免留下重复的历史记录。
3. 带 `?inspect` 等参数的页面用 `history.replaceState(history.state, …)` 同步 URL，保留浮层写入的历史标记；返回后，如果 URL 和当前状态不一致，再写回一次。
4. **标题栏**（`TitleBar`，对应 WBP_TopBarTitle）：返回圆钮（tonal 底），间隔 16，1×24 竖线，间隔 16，H5 标题，可选的 16×1 横线加 H6 副标题，最右边放操作区和 Esc 提示。侧滑面板、筛选面板和手机全屏弹窗都用它。筛选面板的副标题显示“已筛选 / 总数”。
5. **关闭入口**：有按钮条的弹窗不显示右上角 ×，在按钮条最左边放幽灵按钮“返回”，键帽 Esc 只在键盘模式下显示；没有按钮条的弹窗保留 ×。
6. **初始焦点**：确认类弹窗落在主操作上；破坏性确认落在“取消”上；选择器在精确指针设备上落在搜索框；只读详情保持现状。
7. 命令面板通过 portal 渲染，和其他浮层按打开顺序叠放，使用 combobox/listbox 语义。
8. **确认弹窗**（`ConfirmDialog`）：标题写成问句，不用“确认”二字；正文写清动作和后果；不可逆操作在末尾加“此操作无法撤销。”。按钮左边是幽灵按钮“取消”，右边是主操作，两个按钮等宽、间距 24×scale、高度为 l 档；窄屏改为纵向堆叠，主操作在上。使用 `role=alertdialog`。
9. **底部抽屉拖拽**：下拉超过 min(120, 面板高 × 25%) 或速度大于 500 时关闭；否则以 0.25 s smoothstep 补间回到原位，没有物理回弹。只能从把手或标题处拖动。
10. 【本站，沿用 6.1】遮罩保留 0.5 压暗。筛选面板的侧滑形态和 SideSheet 一样加模糊 8。

### 14.5 反馈分档

| 档 | 形式 | 用在哪里 |
|---|---|---|
| 0 | 只有结果本身变化 | 筛选、排序、切换视图 |
| 1 | 标记：`Badge` 计数或 `NewMarker` | 筛选胶囊上的“已启用 N 项”；预留模块的标记 |
| 2 | 提示条：`useSnackbar().show()` | 复制、保存、重置、清空的结果；带物品的提示条左侧放物品格 |
| 3 | 推送卡片 | 本站不用 |
| 4 | 模态弹窗 | 需要确认的阻断操作 |
| 5 | 全屏 | 不用于普通等待 |

1. **提示条**全站只有一个通道（`SnackbarProvider` 挂在 AppShell 上）：
   - 位置在顶部 10vh，水平居中，多条纵向堆叠，间距 12×scale，最多 3 条；同一个 key 去重并重新计时。
   - 默认停留 4 s；鼠标悬停或焦点在条内时暂停；带操作按钮的延长到约 8 s。
   - 提示条不进浮层栈，也不抢焦点。播报统一走 `announce()`，错误用 assertive。
2. **错误**：需要补救办法的错误用常驻的内联 Banner（`live`），不会 4 s 后自动消失。错误文案写成“事实 + 下一步”。
3. **读屏播报**：结果计数（去抖 500 ms）、加载更多、模块排序都用 `announce()`。常驻的说明性 Banner 默认不设 live 角色。
4. **焦点不丢**：按钮在忙碌时不卸载，只设 `aria-busy`。“重置”按钮点击后自己卸载时，焦点移到搜索框或结果计数标题。用键盘触发“加载更多”后，焦点移到第一个新出现的物品上。首页模块上移/下移后，焦点跟着被移动的那一行。
5. **等待**：一律用 `LoadingIndicator`，约 2.094 s 一圈，延迟 300 ms 才显示。不定态的线性进度条停用。路由的 Suspense 回退显示“外壳 + 内容区转圈”，不再使用全屏加载器。
   - 【本站，沿用 7.2(7)】减少动效时，转圈改为透明度呼吸。

### 14.6 动效补充（在第 7 章基础上）

1. **页签与导航的选中框**：按插值速度 24 滑向新位置（每帧 a = clamp(dt×24, 0, 1)，dt 上限 0.1），约 0.15–0.2 s 到位。首次测量、窗口缩放、切换密度、减少动效时直接贴到位。侧栏导航的选中框在点击后立即移动，`aria-current` 仍以真实路由为准。
2. **页面入场**：路由切换瞬切。目标页的 PageHeader 和首屏区块用 `ar-enter` 错峰入场（`--i` 序号，每档 50 ms，最多 6 档，位移不超过 24 px，沿用 7.2）。筛选、URL 参数变化、加载更多都不重播入场。
3. **侧栏折叠**：折叠状态由首帧前的脚本写入 `html[data-sidebar]`，所以跨页跳转时没有动画；只有用户主动切换时才播放宽度过渡。
4. **主题切换**：在 `<html>` 上加 `theme-switching` 300 ms，期间所有颜色属性按 250 ms 线性过渡；首次加载时不触发。
5. **其他**：开关里的 ✕/✓ 用 0.1 s 线性交叉淡化；菜单和下拉只做 150 ms 淡入，没有位移；切换网格/列表视图时新视图 0.25 s 淡入。
6. `lib/motion.ts` 删掉未被使用的 `springMomentum` 等弹簧残留，第 7.1 节已同步改为“拖拽未达到阈值时用补间回位”。

### 14.7 提示框与物品格

1. **简单提示框**（`Tooltip`）：通过 portal 定位。悬停约 400 ms 后出现，`:focus-visible` 时立即出现；按 Esc、指针移出或页面滚动时消失；用 `aria-describedby` 关联。层级在 Dialog 之上、Menu 之下，有模态层打开时隐藏。IconButton 不再使用原生 `title`。
2. **物品格**：流光只亮在 96 的物品格本身，不包括下方文字。当前被查看的物品格显示 2px fg 选中框，并设 `aria-pressed`。空槽显示对应类别的图标（不透明度 0.4），不再显示加号。
3. **物品提示框**（`ItemTooltipCard`，D3）：
   - 触发：只在 `(hover: hover) and (pointer: fine)` 上，指针在物品格上停约 300 ms 后出现；键盘聚焦（`:focus-visible` 或 j/k 的 `data-shortcut-focused`）时立即出现。触屏不出提示框。
   - 用在 /items 的网格与列表、配装槽位，以及配装选择器的候选行。
   - 外观：380×scale 宽的米白卡（README 10.6 物品变体），左右内边距 24、上 16。
   - 内容顺序按 README 10.6，只用现有字段，**不改数据结构**；没有对应字段的段（可发现于、可回收为、效果组、说明块）直接省略：
     1. 类别标签：类别图标 + 类别名 + 稀有度（`category`、`tier`，三段同为稀有度色）
     2. 名称：`names[locale]`
     3. 描述：`schemaNotes[locale]`
     4. 用途/元信息：`tags`
     5. 属性行：类别、可堆叠数、可制作（`category`、`stackSize`、`craftable`）
     6. 底部数值条：数量 ×`stackSize` / 重量 `weightKg` / 价值 `salvageValue`
   - 位置：portal 到物品格右侧，空间不够时翻到左侧或上方，并夹在视口内；`pointer-events: none`；0.3 s 淡入，减少动效时直接出现。
   - 无障碍：卡片 `role=tooltip`，物品格用 `aria-describedby` 指向它。
   - 关闭：滚动、指针移出、点击、打开任何模态层时隐藏；按 Esc 只关提示框（阻止冒泡，不清除列表焦点）。不进浮层栈，也不写历史。
   - 点击物品格仍打开现有的详情弹窗；详情弹窗内部复用同一张卡片，两处信息一致。
   - 不做宽屏吸顶详情卡（见 14.12）。

### 14.8 设置面板（D4）

1. **选项行**（`OptionRow`）：名称在左，`‹ 值 ›` 在右；整行是一个 Tab 停靠点（`role=group`），内部的 ‹ › 不单独占 Tab 停靠点。
   - ←/→ 改值，到头停住、不循环，到头那一侧的 ‹ 或 › 变暗；Home/End 跳到首项或末项；输入法组字时不响应。也可以点击 ‹ › 切换。
   - 值的变化用 polite 播报；‹ › 的 `aria-label` 写成“上一项 / 下一项：{名称}”。
   - 名称前面始终留出 8 px 的“已改动”圆点位置；值与默认值（`PREFERENCE_DEFAULTS`）不同时显示圆点，读屏读出“已修改”。
2. **颜色模式**：选项行，值依次为跟随系统 / 亮色 / 暗色，默认暗色。
3. **开关类**：紧凑密度、显示未实装内容、界面音效都放进选项行外壳，右侧是 `Switch`；← 设为关、→ 设为开，点击开关照常切换。开关的原生 `role=switch` 语义不变。
4. **界面语言**：选项行外壳里放 `Select`（`appearance="inline"`，不在胶囊里再套胶囊）。整行有悬停光效，焦点环画在整行上；点名称或空白处等同点下拉。展开列表里移动高亮不切换语言，选定一项才跳转一次路由（`setLocale` / `router.push` 行为不变）。界面语言不加“已改动”圆点。
5. 分组标题：文字到横线 32，上下 16。
6. “恢复默认设置”按钮按 14.3 长按确认，用琥珀主按钮（设置面板里唯一的操作，符合“每屏最多一个琥珀”），按钮占满整栏宽，与上方选项行同宽。没有可恢复的内容时按钮禁用，键帽随标签一起变暗，按钮下方说明“当前均为默认设置，无需恢复。”，不留一个看不出原因的灰按钮。

### 14.9 文案（补充资料包 README 第 15 节）

1. 按钮用动词开头并写出后果，不用通用的“确认 / 确定”：例如“完成”“恢复默认设置”“留在 ARCR.cc”“前往外部网站”“前往配装”。
2. 确认弹窗的标题写成问句；不可逆操作在正文末尾加“此操作无法撤销。”。
3. 错误写成“事实 + 下一步”，例如“无法连接数据源，请稍后重试。”。
4. 同名按钮在 `aria-label` 里补上对象，例如“卸下：主武器”。
5. 长按按钮写成“(按住) + 动作”。

### 14.10 界面音效（D1）

**默认静音。** 设置里的“界面音效”开关打开后才出声；状态存在 localStorage `arcr-ui-sound`（默认关，“重置本地状态”会把它清掉）。

1. **素材**：只用资料包 `audio/` 里被 `tokens.json` 的 `sound` 段引用的 `cue-*.mp3`，复制到 `public/audio/ui/`。`raw-*.mp3` 不引入，不做多段素材轮换。版权说明见第 0 节。
2. **加载时机**：开关关闭时不创建任何 `Audio` 对象或 AudioContext，也不请求音频文件。只有在开关已打开**并且**发生过用户手势（pointerdown / keydown）之后才加载和播放；打开开关这一下本身算手势。播放失败（自动播放被拒等）静默忽略。
3. **令牌**：声音标签即 README 14 的标签名（`UI.Sound.*`），倍率、并发、文件都取自 `tokens.json` 的 `sound` 段，不另造数值。没有文件的标签（如 `Button.Small.Click`）不发声。
4. **音量**：min(1, 倍率 × 2.5)，与 `ar.js` 的 `AR.gain` 一致。因此 Big（0.7）、Negative（1.3）、Message.NonCritical（0.6）都封顶为 1。
5. **并发**（同 `ar.js` 的 `play()`）：
   - `set:UI_Buttons_Latest`：所有按钮按下音共用一组，只留最新一个，新的顶掉旧的。
   - `Max1 StopOldest`（`MaxN StopOldest` 同理）：同一标签超过上限时停掉最早的。
   - `PreventNew`：同一标签在播时不再触发新的。
6. **防疲劳**：每次播放把 `playbackRate` 随机设在 0.95–1.05，并设 `preservesPitch = false`，让音高一起变化。
7. **挂载**：原语按语义默认带声音标签，由全局委托监听播放，不包装调用方的 `onClick`；个别调用点可以覆盖或关闭。键盘用 Enter/空格激活按钮或链接时播放同一个按下音（忽略自动重复）。

| 标签 | 文件 | 倍率 | 本站挂载点 |
|---|---|---|---|
| `Button.Highlight` | `cue-hover.mp3` | 0.036 | 精确指针（`(hover: hover) and (pointer: fine)`，`pointerType=mouse`）进入带流光的宿主（`.ar-glow`）时；禁用态、导航页签、列表行没有流光，所以不响；键盘聚焦不出悬停音 |
| `Button.Small` | `cue-button-small.mp3` | 0.25 | filled（非 primary）和 tonal 按钮、FAB 按下；打开“界面音效”开关时的确认音 |
| `Button.Small.Dark` | `cue-button-small-dark.mp3` | 0.25 | outlined、text、elevated 按钮和 IconButton 按下 |
| `Button.Small.DarkDouble` | `cue-submit-double.mp3` | 0.35 | `type=submit` 按钮；【本站】长按填满时（按下的那一刻不出按下音） |
| `Button.Tab` | `cue-button-tab.mp3` | 0.25 | Tabs、分段按钮、侧栏/抽屉/底栏导航项 |
| `Button.PageShift` | `cue-pageshift.mp3` | 0.25 | 加载更多（按钮与 M 键） |
| `Button.BackExit` | `cue-button-backexit.mp3` | 0.3 | 浮层的返回、关闭、取消按钮，点遮罩关闭，Esc 关闭浮层（`lib/uiSound` 在捕获阶段监听：有 `[aria-modal=true]` 时按 Esc 即播放，不改 `useOverlay.ts`；长按进行中的 Esc 被 `HoldButton` 吃掉，不出声）；浏览器后退属于导航，不出声 |
| `Button.Big` | `cue-button-big.mp3` | 0.7 | filled primary（琥珀主按钮） |
| `Button.Negative` | `cue-error-negative.mp3` | 1.3 | 只在明确的受阻逻辑点主动播放（例如 ⌘K 回车但没有结果）；禁用按钮不出声 |
| `ContextualMenu.Open` | `cue-popup-open.mp3` | 0.25 | Menu、Select 展开，⌘K 打开 |
| `Message.NonCritical` | `cue-notify-noncritical.mp3` | 0.6 | 【本站】提示条出现（README 原为局内次要公告；`PreventNew` 保证连续提示条不叠音） |

8. `Message.Critical`、`Store.*`、`Celebration.*` 的文件随 `tokens.json` 一起复制，本站暂不挂载。
9. 音效和 `prefers-reduced-motion` 互不影响。没有背景音乐，不做 README 14 第 5 条的压低混音。

### 14.11 已确认的决定（2026-12-06）

1. **D1 界面音效**：使用资料包里的 `cue-*.mp3`（只复制 `tokens.json` 引用到的文件），这是本站唯一引入的游戏衍生素材。默认静音，设置里的“界面音效”开关（`arcr-ui-sound`，默认关，随“重置本地状态”清除）打开后才出声。引擎按 README 14 与 `ar.js` 的 `play()`：标签即令牌、音量 min(1, 倍率 × 2.5)、三种并发规则、±5% 随机 `playbackRate`（`preservesPitch=false`）。开关打开且发生用户手势之前不加载、不创建音频。悬停音只在精确指针设备的流光宿主上播放。详见 14.10。
2. **D2 长按确认**：设置“恢复默认设置 / 重置本地状态”、配装“清空全部槽位”、首页“恢复默认布局”改为长按 0.8 s 确认（0.1 s 回退、键帽圆角方框进度、Enter/空格按住有效、辅助技术单击改为弹出 ConfirmDialog），完成后弹结果提示条，**不提供撤销**。详见 14.3。
3. **D3 物品提示框**：精确指针悬停约 300 ms 或键盘聚焦物品格时，在旁边显示 380 宽的米白物品提示框（README 10.6 顺序，只用现有字段，不改数据结构）。点击仍打开现有详情弹窗，触屏不变。不做宽屏吸顶详情卡。详见 14.7。
4. **D4 设置面板**：颜色模式改为“名称在左、‹ 值 › 在右”的选项行（←/→ 改值、到头停住不循环、带“已改动”圆点）；紧凑密度、显示未实装内容、界面音效三个开关放进选项行外壳；界面语言改为下拉框（现有 `Select`），选定后只跳转一次路由。详见 14.8。

### 14.12 暂缓项

- **Q/E 在真实页面上落地**（TAB-05、NAV-05）：在 /items 加分类页签会成为筛选的第二个入口，与“FilterTabHandle 是唯一入口”的约束冲突；用 Q/E 跨页面跳转容易误触。本轮只给 Tabs 组件加 hotkeys 能力，并在设计系统页演示。
- **宽屏吸顶详情卡**（DET-1）：会改变“返回键关闭详情”的语义并减少网格列数。D3 只做悬停/聚焦提示框。
- **右键菜单**（CTX-1）：会拦截浏览器原生右键，触屏长按又和抽屉手势冲突，而且需要新的菜单形态。物品提示框上线后再评估。
- **同一个键分点按和长按**（HOLD-4），以及 /items 上“按住 E 加入配装”：可发现性差；后者需要跨页的配装状态，接近于修改数据结构。
- **入场错峰回到规范的 0.1 s 一档、位移 40–100 px**（MOT-2）：7.2 已采用网页化参数（50 ms、≤24 px），本轮沿用，只把参数做成令牌。
- **面板改为 0.25 s 入场、退场与入场等长**（OVL-13）：属于 7.1/7.2 第 6 条明文规定的站内规则，收益小。
- **遮罩去掉 0.5 压暗、只做模糊**（DLG-2、OVL-14 方案 A）：6.1 已记录为站内偏离，浅色主题下只靠模糊不够分离。本轮只让 FilterDrawer 的遮罩跟 SideSheet 对齐。
- **减少动效时加载转圈完全静止**（MOT-9 后半部分）：7.2 第 7 条已规定用透明度呼吸，保留以便用户仍看得出正在加载。
- **动态“新内容”标记的实际放置**（FB-08，比如版本更新后在设置/关于入口提示一次）：要新增“上次看过的版本”状态，本轮只做 NewMarker 原语、演示和预留标记的统一。
- **“上下文更多操作”指示条**（FB-14），以及首页模块排序的“已改动”圆点：价值有限。
- **页头“筛选”按钮的去留**（OVL-17）：本轮只补 `aria-controls` / `aria-expanded`；要不要删掉、只保留右下角胶囊，以后再定。
- **“数据接口预留中”横幅可关闭并记住**（FB-13 后半部分）：需要新的持久化键，本轮只取消它的 live 播报。
- **网格改成 roving tabindex、整个网格只占一个 Tab 停靠点**（KB-4 可选项）：会改变 Tab 顺序，本轮只叠加方向键。
- **界面语言切换改用 `router.replace`**（SEG-01 可选项）：会改变“返回键回到上一种语言”的现有行为，牵涉 locale 路由约束，保持 `push` 不变。
- **/items 网格/列表视图的记忆**（SEG-02 后半部分）：写进 URL 会牵动参数同步，本轮只补 `aria-label`。
- **命令面板的历史同步**（OVL-10 的一部分）：输入频繁，用 ⌘K 开关时会和 `back()` 竞争，等设置面板和快捷键帮助开启历史同步后观察一段时间再定。
- **“装入配装”真正装备物品**（FB-09 方案 B）：要给 /loadout 新增查询参数，并核实 proxy 重定向时是否保留参数。本轮按方案 A 改名为“前往配装”。
- **禁用按钮可聚焦并播放受阻音**（AUDIO-5 完整方案）：会改变禁用控件的无障碍语义。本轮只在明确的受阻逻辑点播放 `Button.Negative`。
- **键盘聚焦时播放悬停音**（AUDIO-4 可选项）：会干扰读屏用户，本轮不做。

### 14.13 实现挂钩（基础层）

本节列出基础层提供的属性、类名与模块，供各页面接入时查阅；行为规则以 14.1–14.10 为准。

**`<html>` 上的状态属性**

| 属性 | 取值 | 维护者 | 用途 |
|---|---|---|---|
| `data-input` | `keyboard` / `pointer` / `touch` | 首帧脚本写初值（`(pointer: coarse)`），之后由 `lib/inputModality.ts`（AppShell 安装一次）维护 | 键盘专用提示、键盘模式下屏蔽 `:hover` 流光；Tailwind 变体 `input-keyboard:` / `input-pointer:` / `input-touch:`；React 里用 `useInputModality()` |
| `data-sidebar` | `collapsed` 或不设 | 首帧脚本按 `arcr-sidebar-collapsed` 写入，切换时由 `lib/sidebarState.ts` 的 `writeSidebarCollapsed()` 同步 | `globals.css` 据此推出 `--sidebar-w` 及其派生变量；Tailwind 变体 `sidebar-collapsed:` |
| `data-sidebar-animating` | 有 / 无 | `writeSidebarCollapsed(…, { animate: true })` 设约 360 ms | 只在此期间给 `[data-sidebar-pane]`（侧栏）和 `[data-sidebar-offset]`（内容列）加宽度 / 左内边距过渡；减少动效时无过渡；变体 `sidebar-animating:` |
| `class="theme-switching"` | 约 300 ms | `ThemeContext` | 只让颜色类属性（背景、文字、边框、填充、描边、阴影、轮廓色）按 250 ms 线性过渡，其他过渡与动画不受影响 |

**元素上的属性**

- `data-hint="keyboard"`：只在 `html[data-input=keyboard]` 时显示（`KeyHint` / `Callout` 的 `when="keyboard"`）。`data-hint="no-touch"`：触屏时隐藏（顶栏 ⌘K）。
- `data-ar-sound="UI.Sound.*"`：按下（pointerdown 主键，或 Enter / 空格）时播放该标签；禁用或 `aria-disabled` 的宿主不出声。`data-ar-hover-sound`（空值即 `Button.Highlight`）：鼠标 / 笔从外部进入宿主时播放，只挂在流光宿主上。`Button` / `IconButton` / `Fab` 已按 14.10 默认带上，可用 `sound` / `hoverSound` 覆盖或设 `false` 关闭。
- `data-shortcut-grid`（网格 `<ul>`）：键盘模式下屏蔽格内的 `:hover` 流光。`data-shortcut-focused="true"`、`data-glow="on"`：强制显示流光。

**CSS 类与工具类**（全部在 `src/styles/arc-tokens.css`）

- 入场：`ar-enter`（透明度 + 上移 `--ar-enter-rise`，默认 16 px；按 `--i` 错峰，每档 `--ar-enter-step` 50 ms，最多 6 档）、`ar-fade-in`（只做透明度 300 ms）。减少动效时都不播放。
- 键帽提示：`.ar-keycap`（`--dark`）、`.ar-callout`、`.ar-callout--dim`（0.6）、`.ar-callout--dark`（米白卡上）、`.ar-callout-pill`、`.ar-callout-list`（提示间距 30×scale）；`button.ar-callout` 是可点击的提示。
- 长按：`.ar-hold` 包住 `.ar-keycap`，`.is-holding`（或 `data-holding="true"`）时 0.8 s 填满，松开 0.1 s 退回，`.is-done`（或 `data-hold-done="true"`）无过渡清零；令牌 `--ar-dur-hold`、`--ar-dur-hold-rollback`，JS 侧用 `lib/motion` 的 `HOLD_MS` / `HOLD_ROLLBACK_MS`。
- 标记：`.ar-new`（16 px 琥珀点，脉动 + 旋转弧，`--ar-new-color` 可改色）、`.ar-attention`（青紫彗星描边，`--ar-attention-radius` 设圆角）。
- 提示框：`.ar-tooltip`（米白卡，自动套用卡片内的浅色角色）、`.ar-tooltip--simple`、`.ar-tooltip--item`；物品提示框各段：`.ar-tooltip__tags` > `.ar-tt-chip`（`--icon`，配 `.ar-rarity-N`）、`.ar-tooltip__title`、`.ar-tooltip__body`、`.ar-tooltip__meta`、`.ar-tt-stats`（`--effects`）> `.ar-tt-stat`、`.ar-tt-info`、`.ar-tt-section`（`__title`）、`.ar-statbar`。
- 选项行：`.ar-option`（配 `.ar-glow .ar-glow-pill`）、`.ar-option__dot`（只在已改动时渲染）、`.ar-option__name`、`.ar-option__desc`、`.ar-option__value`、`.ar-option__arrows` > `.ar-option__arrow`、分组标题 `.ar-option-header`。
- 开关图标：`.ar-switch-icons[data-checked]` > `.ar-switch-icon--off` / `--on`，100 ms 线性交叉淡化（图标上不要再加 Tailwind 过渡类）。
- 物品格：流光放在格子里（`.ar-item-tile` > `.ar-glow-fx`，格子是按钮的直接子元素），焦点框随之移到格子上；选中框用宿主的 `data-selected="true"` / `aria-pressed` / `aria-current`；空槽 `.ar-item-tile--empty` 内放类别图标（svg）即替换加号。

**模块**

| 模块 | 导出 | 说明 |
|---|---|---|
| `lib/inputModality.ts` | `installInputModality`、`getInputModality`、`subscribeInputModality`、`useInputModality` | 见上表 |
| `lib/uiEvents.ts` | `PREFS_RESET_EVENT`、`FILTERS_OPEN_FOCUS_EVENT`（`{target:'search'\|'filters'}`）、`LIST_RETURN_FOCUS_EVENT`（`{target?:'first'\|'current'}`）、`dispatchUiEvent`、`listenUiEvent`、`hasOpenModal`、`getTopModal` | 页面间解耦的 window 事件 |
| `lib/announce.ts` | `announce(text, 'polite'\|'assertive', {key, debounceMs})`、`cancelAnnouncements` | 全站唯一的读屏播报区；有模态层时移入最上层模态层 |
| `lib/interp.ts`、`hooks/useInterpRect.ts` | `createRectInterpolator`、`useInterpRect` | 选中框插值（速度 24，0.5 px 停止；首次与减少动效时直接贴到位） |
| `lib/uiSound.ts` | `playUiSound`、`useUiSoundEnabled`、`setUiSoundEnabled`、`resetUiSound`、`SOUND_TOKENS`、`installUiSoundDelegation` | 14.10；监听 `PREFS_RESET_EVENT` 自动清掉 `arcr-ui-sound` |
| `lib/sidebarState.ts` | `SIDEBAR_COLLAPSED_STORAGE_KEY`、`readSidebarCollapsed`、`writeSidebarCollapsed` | 侧栏折叠状态与 `html[data-sidebar]` 同步 |
| `contexts/SnackbarContext.tsx` | `SnackbarProvider`、`useSnackbar().show({key, label, title, tile, tone, action, duration})` / `dismiss` | 14.5 第 1 条；也从 `@/components/md3` 导出 `useSnackbar` |
| `components/md3` | `KeyHint`、`Callout`、`HoldButton`、`useHoldToConfirm`、`NewMarker`、`Tooltip`、`useTooltip`、`SnackbarCard` | `IconButton` 的 `tooltip` / `tooltipShortcut` 取代原生 `title` |

---

## 已确认的决定（2026-12-04）

1. **配色**：改为 ARC 固定配色，删除 12 个 HCT 种子色与设置里的「主题色」；保留暗色（默认）、亮色、跟随系统三种模式。
2. **字体**：方案 A——Prompt + Urbanist + Barlow + JetBrains Mono，Fontsource 自托管 latin 子集；中日文用系统字体，只用 400 / 700 两档。
3. **组件命名**：在 `components/md3/` 里就地改造，保留文件名、导出名与 props；目录暂不改名。

交互相关的决定（2026-12-06：音效、长按确认、物品提示框、设置面板）见第 14.11 节。
