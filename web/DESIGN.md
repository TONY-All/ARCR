# ARCR.cc 设计规范（ARC 设计语言版）

> 状态：**草案，待确认**（见文末「待确认问题」）。确认前只改文档，不大规模改代码。
>
> 来源：`ARC-UI-Design-System-2026-12-04` 设计资料包（下称「资料包」，其中 `GUIDELINES.md` / `README.md` 是唯一视觉依据）。
> 本文把资料包的规则落到 ARCR.cc 现有的 Next.js 16 + Tailwind 4 架构上，并写明每类组件的视觉规则。
> 资料包里的数值以 1920×1080 游戏画布为准；本文给出的是**网页实际取值**。凡是资料包没有、为本站补充的规则，标【本站】。

---

## 0. 定位与边界

ARCR.cc 是**非官方社区站点**。只借鉴设计语言（色彩关系、形状、字体气质、动效节奏、交互分级），**不带入任何游戏资产**：

| 资料包内容 | 本站处理 |
|---|---|
| 色值、字号、圆角、间距、时长等数值 | ✅ 直接采用（数值不是美术资产） |
| Prompt / Urbanist / Barlow / JetBrains Mono 字体 | 这四套本身是 SIL OFL 开源字体；**不使用资料包里从游戏包取出的 `.ttf`**，如采用则从 Fontsource 安装（见第 3 节与待确认问题 2） |
| 图标（`icons/`，游戏 UI 贴图） | ❌ 不用。继续使用仓库已有的 Material Symbols Rounded（Apache-2.0），按本规范的尺寸和颜色规则着色 |
| 物品格底图、九宫格投影、品牌标、纹理（`textures/`） | ❌ 不用。物品格、投影全部用 CSS 重画 |
| 加载画面、地点插画（`backgrounds/`） | ❌ 不用。首页首屏改用纯 CSS 的几何背景（第 9.2 节） |
| 界面音效（`audio/`） | ❌ 不用，本站不加音效 |
| 悬停流光的 171 色标渐变（取样自游戏贴图 `T_UI_TrailGradient`） | ❌ 不照搬。本站自绘 6 色标渐变，只保留「外扩 4、2px、滚动彩带」的结构（第 6.4 节） |
| 品牌四色斜线（PioneerBrand1–4）、游戏 Logo 样式 | ❌ 不用，避免被误认为官方站。站点标识继续用 ARCR 自有字标 |

页脚免责声明保留，且必须写明「非官方、与 Embark Studios 无关」。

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
| 物品格 | 76 × 76（96），间距 8 | |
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

- **渐变【本站自绘】**：`#090C19 → #5B1890 → #A65BFF → #2FD8FF → #F9EEDF（长段）→ #090C19`，6 个色标，不使用游戏贴图取样值。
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
| `--ar-dur-fast` | 250ms | 菜单、提示、页签滑块、通知淡入 | `medium1` |
| `--ar-dur-standard` | 300ms | 面板、抽屉、弹窗入场；列表错峰总长 | `medium2–4` |
| `--ar-dur-swap` | 500ms | 内容交叉淡化 | `long*` |
| `--ar-ease-standard` | `cubic-bezier(.333, 0, .667, 1)`（smoothstep） | **唯一缓动** | 全部 `ease-md3-*` |
| `--ar-ease-emphasis` | `cubic-bezier(.333, 1.1, .667, 1)` | 仅用于 0.8 → 1 的缩放强调 | — |

`lib/motion.ts` 的弹簧预设（`md3Spatial*`、`springSnappy`、`springSheet` …）全部改为补间：`{ duration: 0.3, ease: [0.333, 0, 0.667, 1] }`，导出名保持不变，调用方不改。**底部抽屉的手势甩动（`springMomentum`）保留弹簧**，因为它承接的是手指的速度，不是装饰性回弹。

### 7.2 规则

1. 没有弹性、没有回弹、没有过冲。
2. 位移只走单轴：内容从下方上浮（最多 24px【本站：资料包 100px × 0.8 在网页上太远】），抽屉从所在边缘滑入。
3. 透明度只在 0 与 1 之间变化；常驻半透明用透明度令牌，不做动画。
4. **路由切换瞬切**，不做整页淡入淡出；目标页的区块可以错峰入场（每项延迟 50ms，最多 6 项）。
5. 高频反馈（悬停）不做位移或缩放。
6. 退场 = 入场镜像，时长取入场的 2/3。
7. `prefers-reduced-motion`：关闭入场位移、错峰、流光滚动、新内容脉动、加载转圈旋转（改为透明度呼吸）；抽屉和弹窗改为直接出现。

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
- `Select` 触发器同输入框，右侧 20 的下拉箭头；弹出列表同 Menu（8.7）。
- 顶栏搜索入口：胶囊、`c-layer-2` 底、左侧搜索图标、右侧 `⌘K` 键帽。

### 8.5 选择控件 `Switch` / `Checkbox` / `Radio` / `Slider` / `RangeSlider`

- **Switch**：52×32 → 默认档 42×26；轨道关 `c-control`、开 `c-fg`；旋钮蓝黑（开）/ 米白（关，亮色反转）；轨道内有 ✕ / ✓ 小图标；100ms 线性。
- **Checkbox**：18 方框、圆角 4、1.5px `c-line`；选中 `c-fg` 底 + `c-bg` 对勾。
- **Radio**：18 圆、1.5px `c-line`；选中 `c-fg` 外圈 + 8 实心点。
- **Slider**：4 高轨道 `c-track`、圆角 4；已选段 `c-fg`；手柄 16 圆、`c-fg` 底、聚焦时流光。数值气泡用 Mono。
- 设置面板里的开关行用「设置行」样式：胶囊行高 44、`c-field` 底 + 1px `c-line`，名称在左、开关在右，行距 8。

### 8.6 页签与分段 `Tabs` / `SegmentedButton` / `ConnectedButtonGroup` / `ButtonGroup`

- **Tabs**：高 32、Urbanist 700 全大写；未选中 `c-fg-muted`，悬停 `c-fg`，**选中 `c-fg` 字 + 2px `c-fg` 胶囊框**，选中框在页签间滑动（250ms smoothstep）。不加流光、不用下划线。
- **SegmentedButton / ConnectedButtonGroup**：整组外框 1px `c-line` 胶囊；选中段 `#CEC1B0` 底 + 蓝黑字 + 对勾；段间 1px 分隔。
- 支持键盘左右切换（现有行为保持）。

### 8.7 菜单 `Menu` / 下拉

- 深色浮层：`c-layer-3` 底、圆角 8、1px `c-line-faint`、4px 暗晕；内边距 4。
- 菜单项高 36、圆角 4、`ar-details`；悬停 / 键盘高亮 `c-layer-4` 底；选中项左侧 2px 琥珀竖条 + `c-fg`。
- 入场：透明度 0→1 + 纵向 4px 位移，150ms（替代 MD3 的 scaleY 展开）。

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
| `Tooltip` | 简版：米白小卡、圆角 4、`ar-caption`，4px 暗晕；150ms 淡入 |

键帽（快捷键提示）：高 24、圆角 4、Urbanist 700；页面上浅底深字（暗色）/ 深底浅字（亮色）；卡片和按钮里黑底米白字。

### 8.9 进度与加载 `LinearProgress` / `CircularProgress` / `LoadingIndicator` / `ArcrLoader`

- **线性进度**：高 6、圆角 3；轨道 `c-track`，填充 `c-fg`（默认）或 `positive`（进度语义）；不定进度为一段 30% 的填充块匀速往返。
- **圆形进度**：线宽 4、填充 `positive`、轨道 `#A4A5AA × 0.6`。
- **加载指示**（替代 MD3 的变形多边形 `md3-loading.css`）：自绘的「三段弧」转圈，`c-fg × 0.4`，2.1s 一圈，匀速。`generate-md3-loading-shapes.mjs` 及其产物停用。
- **ArcrLoader**（整页加载）：页面底色 + 居中的 ARCR 字标 + 下方线性不定进度；退场 200ms 淡出。

### 8.10 列表与杂项 `List` / `ListItem` / `Divider`

- 列表行高 44（两行 56），悬停 `c-layer-2` 底，选中 `c-layer-3` 底 + 左侧 2px 琥珀竖条；行间 1px `c-line-faint`。
- `Divider`：1px `c-line`（米白卡片内 `#CEC1B0`）。

### 8.11 物品格（新增）

物品列表、配装槽、选择器里的物品用 ARC 物品格表示：
- 76×76、圆角 8，CSS 画：深色底 `#0F1524`，底部 40% 渐变混入稀有度色 22%，1.5px 稀有度色内描边；中心图标 56（暂用 Material Symbols 或占位图）；底栏 20 高，左类别图标、右数量 `×N`（Mono）。
- 悬停 = 流光；选中 = 2px `c-fg` 外框。
- 空槽：透明底 + 1px `c-line`，中心 `#606676 × 0.4` 的加号。

### 8.12 Patterns

| 组件 | 外观 |
|---|---|
| `PageHeader` | 眉标（`ar-h6` 琥珀）+ `ar-h2` 标题 + `ar-body` `c-fg-subtle` 描述；右侧放动作按钮；下方 1px `c-line-faint` |
| `SectionCard` | 区块头：眉标 + `ar-h3`，右侧 `s` 尺寸 tonal 按钮；内容放在 `filled` 面板里 |
| `Banner` | 深色面板 + 左侧 4px 语义色竖条（info `c-fg` / warning `highlight` / error `negative` / success `positive`）+ 24 图标 |
| `ErrorState` / `EmptyState` | 居中；48 图标圆底 `c-control`；`ar-h4` 标题 + `ar-body` 说明 + 一个按钮 |
| `LoadingState` | 加载指示 + `ar-caption` 说明 |
| `LoadMore` | 全宽 tonal 按钮 + 已加载计数（Mono） |
| `PageContainer` | 见 5.2 |

---

## 9. 外壳与版式

### 9.1 外壳结构（结构不变，只换皮）

保留「顶栏 + 左侧栏 + 内容 + 筛选栏」的结构和全部断点行为（侧栏可收起、移动端抽屉；筛选 ≥1600 常驻 / 中屏侧滑 / 窄屏底部抽屉；`FilterTabHandle` 唯一入口）。

| 部件 | 外观 |
|---|---|
| `MainNavbar` | 全宽顶栏，游戏式渐隐背板（6.3）；左：收起侧栏钮 + ARCR 字标；中：搜索胶囊；右：快捷键 / 设置圆钮。去掉现有的浮动玻璃胶囊 |
| `Sidebar` | 深色玻璃面板 `c-panel-glass` + 模糊 4，右侧 1px `c-line-faint`；分组标题 `ar-h6` `c-fg-muted`；导航项高 40、胶囊、Urbanist 700 全大写（中文不大写）；未选中 `c-fg-muted` → 悬停 `c-fg`；**选中 `c-fg` 字 + 2px `c-fg` 胶囊框**（与页签同语言）；「预留模块」改为右侧小号 `c-fg-muted` 标签。收起态只显示 24 图标，选中态为 2px 圆框 |
| `FilterDrawer` | 常驻态：深色面板 `c-layer-1`，左侧 1px `c-line-faint`；侧滑态：SideSheet 样式；底部抽屉：BottomSheet 样式。分组标题用设置分组样式（文字 + 横线） |
| `FilterTabHandle` | 8.1 的 Fab |
| `Breadcrumb` | `ar-caption` 全大写，`c-fg-muted`，分隔符为 1×12 竖线；当前页 `c-fg` |
| `MainFooter` | 顶部 1px `c-line`；左：字标 + 免责声明（`ar-details` `c-fg-muted`）；右：链接组；底部版本号 Mono |
| `ScrollToTop` | IconButton `filled` |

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
| 5 外壳 | AppShell、MainLayout、MainNavbar、Sidebar、FilterDrawer、FilterTabHandle、Breadcrumb、MainFooter、ArcrLoader、ScrollToTop |
| 6 页面 | 首页、items、loadout、四个预留模块、design-system、about、leave、404、error |
| 7 验收 | 三语 × 两种主题 × 四档宽度 × 键盘 / 减少动效 / hydration；`npm run lint`、`npm run build` |

---

## 待确认问题

1. **配色**：保留 MD3 动态配色与 12 个种子色，还是改为 ARC 固定配色？浅色和深色都保留吗？
   - 建议：**改为 ARC 固定配色，保留暗色（默认）+ 亮色 + 跟随系统**。资料包已有完整的亮色角色色，且对比度都达标；种子色会和「琥珀唯一强调色」冲突。设置面板里的「主题色」一组移除，对应的三语文案删除。
2. **字体**（三选一，均为 SIL OFL，可商用、可自托管）：
   - **A（建议）**：Prompt + Urbanist + Barlow + JetBrains Mono。与资料包一致，最贴近游戏气质；从 Fontsource 安装，不用游戏包里的字体文件。latin 子集 woff2 合计估算 150–200 KB。
   - **B**：Barlow Condensed（标题）+ Barlow（正文、按钮）+ JetBrains Mono。家族更少、更轻（估算约 100 KB），窄体标题更「战术」，但和游戏的圆润几何标题差异明显。
   - **C**：Saira（标题）+ Inter（正文）+ IBM Plex Mono。与游戏明显区分开，正文可读性最好，但 ARC 的辨识度最弱。
3. **组件命名**：
   - **建议：在 `components/md3/` 里就地改造**，保留文件名、导出名和 props，所有调用方不动；全部完成后，可选地再做一次纯机械的目录改名（如 `components/ui/`，同步改生成脚本的扫描路径）。
   - 备选：新建 `components/arc/` 再逐步迁移（两套并存期较长，调用方要改两次）。
