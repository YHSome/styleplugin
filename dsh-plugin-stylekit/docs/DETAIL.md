# 样式库(StyleKit styles)

在会话顶栏的「对话 / 轨迹 / 统计」旁增加一个「样式」页签,用于浏览 StyleKit 的设计风格库,查看每个风格的预览、适用场景与规则,并把选中的风格提示词一键发进当前对话。

## 功能

- **样式页签**:注册在 `conversation.view` 插槽,id 为 `stylekit`,order 50,排在 对话(0)/轨迹(10)/统计(40) 之后,与内置页签共用同一套选中偏好持久化。
- **风格库**:内置 151 种设计风格(极简 24、现代 43、复古 25、表现 59)。每张卡片显示该风格的官方封面预览图、中文名、英文名、两行简介与最多 3 个关键词;悬停时封面轻微放大并提亮。
- **检索与筛选**:顶部搜索框按名称、英文名、slug、简介与关键词做子串匹配;分类按钮在「全部 / 极简 / 现代 / 复古 / 表现」之间切换;标题右侧实时显示命中数量(带 `aria-live`)。本次会话内切换页签后回到样式页,搜索词、分类与打开的详情仍保留。
- **查看详情**:点击卡片任意位置进入详情页,自上而下是:**真实 showcase 截图**、实时示例页直达条、完整简介、分类与配色色值、**适合场景**(关键词胶囊)、**设计重点**(`doList`)与**注意事项**(`dontList`)并排两栏、**设计哲学**(`philosophy` 原文)、配色色板、设计规则全文。顶部「返回风格库」回到网格,「立即使用」在详情页顶部同样可用。
- **真实 showcase 动效预览**:详情页顶部播放该风格 Showcase 页面的入场动画——由本仓库 `pnpm run build` 产物经 Playwright 逐页抓取 14 帧并合成多帧 WebP(700px 宽、q45、循环播放),放进插件 `assets/shots/`,通过宿主包资源路由按需加载;加载失败自动退回封面图。这是真实页面渲染出来的画面,不是设计稿,但它是录制结果:可以看动效,不能在里面点击交互。
- **实时示例页**:详情页的直达条给出该风格在 StyleKit 官网的 Showcase 地址(`https://www.stylekit.top/styles/<slug>/showcase`),提供「打开示例页」(新窗口)与「复制链接」两个动作。
- **立即使用**:把「风格名 + 该风格的完整硬性规则 + 一句等待指令」写入输入框但**不发送**,同时把该风格记为「使用中」——卡片置顶并加高亮描边与标记,样式页顶部和输入框下方各出现一行「样式已更新 · <名称>」,可展开查看完整提示词,也可清除。用户补上自己的需求后一次发送即可。规则文本取自 StyleKit 每个风格的 `aiRules`,不做删改。

## 行为说明

- 应用样式本身不产生任何消息,也不写系统提示词:提示词只留在输入框里,随用户下一次发送进入对话,按普通用户消息参与上下文与计费。
- 只在输入框为空时写入提示词;输入框里已有内容时不覆盖,「样式已更新」那一行会说明提示词未放入。
- 提示词结尾要求模型「确认收到并记住风格,先不要开始设计」,等用户在下一条消息里说明要做哪个界面。这样一次点击不会先烧掉一轮没有需求的生成。
- 发送沿用输入框的既有提交流程。若已有一条消息正在提交,按钮临时禁用并显示「提交中」;这不覆盖"模型正在生成回答"的阶段,此时点击会按宿主的忙时策略排队发送。
- 点「立即使用」不会覆盖输入框里已有的内容:输入框为空时写入提示词,非空时保持原样并只在「样式已更新」那一行说明。- 打开详情不会发送任何消息,只有「立即使用」会提交。
- 空白会话(还没有任何消息)不显示视图页签,这是会话外壳的既有行为,与「轨迹」「统计」一致;发送第一条消息后页签出现。
- 关闭 Coding Tools 时外壳只隐藏「轨迹」,「样式」页签保持可用。
- 窄窗口或右侧栏展开时,页签行会按可用宽度裁剪,「样式」可能被收进页签行末尾的「…」菜单,这是宿主对全部 View 的统一处理。

## 视觉与动效

容器、边框与文字取自宿主主题 token(`--dsw-alias-bg-base`、`--dsw-alias-bg-layer-2`、`--dsw-alias-border-l1`、`--dsw-alias-border-l2`、`--dsw-alias-label-primary`、`--dsw-alias-label-secondary`、`--dsw-alias-brand-primary`、`--dsw-alias-state-warn-primary`),随浅色/深色主题切换。卡片以描边而非填充建立层次,与宿主管理型列表一致;内容区最大宽度 1040px 居中。封面图与色板属于风格内容,不是界面配色。

动效只有两处,均遵守 `prefers-reduced-motion: reduce`:卡片悬停时封面 `scale(1.03)` 并提亮;详情页主视觉是录制的 showcase 动画,16 帧覆盖入场过程,最后一帧停留 2.6 秒再循环,避免快速循环造成的闪烁感。动画加载失败时退回封面图与它的缓慢漂移动效。

**动效预览的边界**:StyleKit 仓库只为极少数风格提供了真实动画素材(`public/images/styles/launch-keynote/frames` 的 96 帧画面、`public/video/*` 的两段视频),其余 147 个风格只有一张封面 SVG。因此详情页的"动"是封面上的展示动效,不是该风格真实交互的录屏;要变成真动图,需要为每个风格另外录制或生成素材。

**为什么示例页不是内嵌 iframe**:官网 Showcase 响应头同时带 `X-Frame-Options: SAMEORIGIN` 与 CSP `frame-ancestors 'self'`,浏览器会拒绝把它嵌进任何其他来源的页面(包括本插件的 `127.0.0.1` 页面),而 `X-Frame-Options` 无法由嵌入方绕过。改用本仓库源码自行渲染并截图,得到的就是同一页面的真实画面,且不依赖外网与对方的安全策略。

**截图怎么来的**:`app/styles/[slug]/showcase/page.tsx` 是 `force-static` 页面,只依赖 `lib/styles` 的本地数据;`pnpm run build` 之后用本地 `next start` 起站点,Playwright 逐页以 `waitUntil: 'commit'` 打开 1280×800 页面,预热 120ms 后连拍 16 帧(约 1.2–2 秒,覆盖入场动画),逐帧缩到 700px 宽后合成的多帧 WebP 落到 `assets/shots/<slug>.webp`,最后一帧的显示时长设为 2600ms。合成的中间步骤走 GIF 再转 WebP,因为该 sharp 版本 `join` 直接输出 WebP 会把帧垂直堆叠。录制只在构建期使用 Next,插件运行时完全不依赖 `.next`。重新抓取:

```bash
pnpm run build
node_modules/.bin/next start -p 3399
SHOT_CHROME="<已安装的 chrome.exe>" node dsh-plugin-stylekit/scripts/shoot-showcase.mjs http://127.0.0.1:3399
```

资源路由的引用形式是 `plugins/<package>/assets/<path>`:包名按 `packageAssetReference` 原样保留(`@local/stylekit-styles` 的斜线不编码),只有 `assets/` 以下的路径段做百分号编码。实测 `GET /plugins/@local/stylekit-styles/assets/shots/gallery-dark.webp` 返回 `200 image/webp`,伪造路径返回 `404`。

## 预览图与体积

预览图取本仓库 `public/styles` 下每个风格的官方封面(151 个 SVG + 4 个 JPEG),构建时去掉 XML 声明、注释与多余空白后以 `data:` URI 内联进 `client.js`,因此页签不请求任何网络资源,也不依赖宿主的 `/plugins` 资源路由。

代价是 `client.js` 约 2.0 MB,其中约 1.12 MB 是封面数据、约 0.55 MB 是规则文本,其余是简介、设计重点、注意事项与设计哲学。选择内联的原因:宿主的包资源路由(`/plugins/<package>/assets/...`)要求 `package.json` 暴露 `"./assets/*"`,而 manifest 变更只在 Loader entry 重新开始时生效,等于每次改动都要重启宿主;内联让插件更新后刷新页面即可见。

## 数据来源

风格名称、简介、分类、色板、关键词与规则文本提取自本仓库 `lib/styles` 的风格注册表:名称等字段原名直取,`aiRules` 在生成的 JSON 里以 `rules` 存放,`cover` 转成内联预览图;适合场景取 `keywords`,设计重点取 `doList`,注意事项取 `dontList`,设计哲学取 `philosophy`(每项最多 8 条 / 8 个)。生成时校验规则非空、封面文件存在且类型受支持。仓库更新风格后重新生成 `client.js` 即可同步:

```bash
node_modules/.bin/tsx dsh-plugin-stylekit/scripts/build-styles.ts
node dsh-plugin-stylekit/scripts/emit-client.mjs
```
