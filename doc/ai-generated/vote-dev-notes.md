# Vote 前端快速上手

> 面向需要维护投票页的开发者，基于当前 `packages/vote` 代码整理。

当前工作与核验范围见[项目状态](../../PROJECT_STATUS.md)；本页保留投票应用的代码导航。

## 项目定位
- `packages/vote` 是主投票前端，负责登录后首页、问卷、角色/音乐/CP/提名投票，以及投票开始前和结束后的入口状态切换。
- 应用使用 Vue 3 + Vue Router + Apollo Client，路由基准是 `/v11/`。
- 样式体系不是 UnoCSS，而是 `vite-plugin-windicss` + `src/tailwindcss/global.postcss` 里的项目级语义类。
- 如果后续主要做前端迭代，这个包应当是优先阅读对象；`navigator` 和 `result` 更像外围站点与结果展示。

## 入口与路由
- 入口文件：`src/main/main.ts`
- 根渲染不是 `App.vue`，而是渲染 `AppRouterView.vue` 和全局消息组件 `GlobalMessages.vue`。
- 路由为手写静态配置，不是约定式路由：
  - `/`：`home/HomeEntry.vue`
  - `/user/settings`：用户设置
  - `/questionnaire`：问卷
  - `/vote/character`：角色投票
  - `/vote/music`：音乐投票
  - `/vote/couple`：CP 投票
  - `/doujin`：提名
  - `/test`：测试页

## 首页状态流转
- `home/HomeEntry.vue` 根据当前时间和登录状态在 4 个页面间切换：
  - `StartPage.vue`：投票未开始
  - `Home.vue`：未登录首页
  - `UserHome.vue`：已登录首页
  - `EndPage.vue` / `UserSettings.vue`：投票结束后的展示
- 也就是说，入口页改动通常不会只落在一个文件里：
  - 未登录入口文案和倒计时主要在 `home/Home.vue`
  - 已登录入口和主操作面板主要在 `home/UserHome.vue`
  - 总入口分流在 `home/HomeEntry.vue`
- 投票时间判断来自共享包 `@touhou-vote/shared/data/time`：
  - `start-page/lib/voteStart.ts`
  - `end-page/lib/voteEnded.ts`
- 路由守卫在 `src/main/main.ts` 中统一处理：
  - 未开始时只能进首页
  - 未登录时非首页会被拦回
  - 投票结束后大部分页面不可访问
  - 角色、音乐、CP 页面允许未完成问卷时进入并编辑草稿；作品提名仍保留前端问卷访问限制；规则和服务端闸门范围见[当前问卷指南](questionnaire-v2-notes.md#整体完成闸门维护)

## 数据层
- Apollo 初始化在 `src/graphql/index.ts`。
- GraphQL 请求地址固定为 `/v11-be/graphql`，本地开发依赖 Vite 代理。
- `useQuery` 被二次封装，默认会重置结果并主动 `restart()`，同时统一打印 Apollo 错误。
- 投票页读取“已提交投票数据”时，当前已经不再使用 `@vue/apollo-composable` 已弃用的 `useResult()`，而是直接用 `computed(() => result.value?.field ?? null)` 做结果映射。
- `typePolicies` 和 schema 生成文件位于 `src/graphql/__generated__`，代码生成配置是 `src/graphql/codegen.yml`。

## 投票选择、确认与失败恢复

- 三个部门独立等待相关候选和已提交数据。候选加载错误按角色、音乐隔离（CP 复用角色数据）；失败后页面内重试只重新获取失败部分，不清理本地草稿。
- CP 的主动方为有效成员的下标，删除其前面的成员时下标递减，删除主动方时撤销；提交时只从有效成员取主动方 ID。确认页与编辑页使用同一票位编号，包含普通和本命 CP 的理由。
- 角色本命卡在当前本命对象切换时同步输入框理由，避免沿用上一个本命的理由。
- `VoteMessageBox` 根据视口居中限高，确认列表独立滚动；三个部门的确认按钮通过 footer slot 保持可见。共享消息可通过关闭按钮或 Esc 逐层关闭，错误消息不会同时关闭下面的投票确认。
- Apollo mutation 的 `onError` 负责唯一的异常反馈，网络错误有明确文案；仅正常返回但结果不是 true 时提示提交未成功。失败不更新已提交快照，保留确认状态及草稿，单飞锁释放后可以重试。

## 登录与验证码错误提示
- 登录框与账号设置共用 `src/common/lib/aliyunCaptcha.ts`。验证码网络异常关闭 SDK 默认提示（`showErrorTip: false`），避免“网络不给力请刷新重试”的黑色提示与项目主题弹窗同时出现。
- 本次仅关闭 SDK 默认网络错误提示，保留现有验证、取消及初始化超时处理；后端错误仍通过 `popMessageText` → `GlobalMessages` → `VoteMessageBox` 显示主题提示。
- `showErrorTip` 配置见[阿里云参数说明](https://help.aliyun.com/zh/captcha/captcha2-0/user-guide/new-architecture-for-web-and-h5-client-access)。

## 首次登录与昵称

- 手机号 / 邮箱验证码登录成功后，若响应中的 `user.username` 为空，原登录弹窗进入昵称设置步骤。已有昵称的用户不经过此步骤，旧账号密码登录保持原样。
- 昵称选填；跳过时手机号使用后四位、邮箱使用邮箱本身（超出后端 64 字符存储限制时截取）。通过现有 GraphQL `updateNickname` 保存成功后才进入首页，失败可在昵称步骤重试，无需再次发码。
- 账号设置修改昵称同样使用 `updateNickname`；成功后同步响应式用户资料与本地缓存，不退出登录、不清草稿。下次登录由服务端返回已保存的昵称。
- 登录首页保留三项原艺术模块；移动端在其下方、桌面端在左侧导航底部常驻「分享我的投票」轻量入口。任一角色、音乐或 CP 部门完成后即可进入原 /vote-card 编辑器；未完成时置灰，原部门快捷入口不变。
- 新版投票卡片默认继承账号昵称（按原 PRD 卡片名称最多展示 20 个字符），「修改」只设置本次编辑的展示别名，可恢复账号昵称；旧持久化卡片别名不再读取，本命理由和二维码偏好仍保留。

## 角色 / 音乐连续选择

- 普通添加角色与曲目时，选择一项即加入现有本地投票草稿，选择框保持打开，搜索词、筛选和排序保持不变。
- 底部显示票位进度（角色和音乐均仅显示已选票数及进度条），可手动完成选择；达到部门上限自动返回投票页面。已选项仍由既有候选列表规则排除。
- 角色、音乐与 CP 候选选择框在桌面端扩大至视口宽度的 92%（最大 1440px），候选项在 1024px / 1536px 以上分别双列 / 三列，手机端保持单列。
- 角色和 CP 的候选浏览共用角色专用元数据、搜索/排序组合逻辑；三个部门共用筛选面板与名称正序（中文拼音、字母）排序、各自持有独立筛选状态；角色票位仅排除已选角色，CP 仍允许按规则重复选入同一角色。三个选择框公用弹窗容器，统一键盘焦点、Escape 关闭、焦点恢复；音乐试听按音源状态显示可操作按钮。
- 角色和 CP 的「出场正序 / 倒序」由 `src/common/lib/candidateOrder.ts` 的 `sortCharactersByOrder` 处理。先按日期排，同日保持接口作品分组顺序；同一首登作品（`workIds[0]`）内才比较 `appearanceOrder`，序号随日期一起正排或倒排。相同序号按数字候选 ID 升序，未设置的排在组末并保持原顺序。无作品时不比较序号。
- `appearanceOrder` 是角色本体的可选资料，0 有效。旧接口缺字段、null 或无效值均视为未设置。仅对筛选后的候选副本排序，不把序号写入草稿、投票提交或导出卡片，也不改变音乐排序。
- 桌面部门提供明确的开始/修改投票入口；分享卡片为辅助操作，未完成投票时直接说明条件。候选卡取消重复阴影，投票理由按钮与主提交按钮区分层级。
- 筛选条件常驻候选选择框（本命单选除外），使用原生下拉选择作品 / 专辑；分类与作品选择即时生效，重置立即恢复全部。入口显示是否已筛选，不再叠加背景模糊遮罩；排序和筛选按钮使用统一的 32px 高度及 6px 圆角。
- 投票页面的普通角色/曲目卡片自动换行，手机三列、平板四列、桌面角色最多八列和音乐六列；添加卡片始终位于下一格，票位用尽时隐藏，删除后正常补位。桌面本命卡紧凑横排，CP 每行两组、组内成员三列。本命操作位于组标题，主动方和本命采用轻量选中状态，不再使用实底红色按钮。
- 音乐封面在普通卡、本命卡及选择列表中使用圆角裁剪，保留 `object-contain` 图片比例。
- 本命选择仍为单选并立即返回，不改变投票确认或后端提交语义。
- CP 连续选择只作用于当前组合，添加组合直接进入成员选择；两位不同角色可手动完成或增加第三位，两个相同角色或三位不同角色自动关闭。已选两位不同角色后禁止重复选入第三位；关闭未完成的组合仍保留草稿，可从当前卡片继续编辑。

## 填写与提交状态

- 首页、问卷列表及编辑页、角色/音乐/CP/提名部门显示未开始、草稿、已提交、有新变动；汇总入口可显示部分已提交，无法确认云端状态时显示待核对。
- 角色、音乐、CP 与提名只比较实际投票字段，不比较头像、名称等候选元数据。打开部门时沿用既有回填查询记录云端基线；登录时仅对有本地草稿且已提交的部门合并读取云端内容，提交成功后记录实际发送的快照。提名提交后重新读取服务端原始提交快照；逐项接受、驳回与跳过以提交响应为准，已提交不代表提名通过审核。
- 问卷保存状态来自回填的已提交答案和成功提交的快照，与本地草稿独立；已提交答案满足整体门槛后才可正式提交角色、音乐和 CP 投票，浏览和编辑草稿不限于已达标用户。提交前检查已核对的正式完成状态，未达标引导到问卷总览；无法核对时由后端校验，后端拒绝复用同一提示；后端作废的最新批次仅回填为草稿，不计入已提交完成度。跨标签账号切换重新初始化状态，避免旧账号快照错误归属。
- 手机验证码输入使用数字键盘和 `autocomplete="one-time-code"`，保留前导零，获取验证码后聚焦输入框；邮箱/手机修改的验证码输入同样适用。

## 目录结构
- `src/home`：首页、登录框、用户主页、用户设置。
- `src/questionnaire`：问卷和问卷修改侧栏。
- `src/vote-character`：角色搜索、筛选、卡片、本命角色、投票数据。
- `src/vote-music`：音乐投票，结构与角色部门相近。
- `src/vote-couple`：CP 投票，包含左右角色选择和 CP 卡片。
- `src/vote-doujin`：提名编辑与展示。
- `src/common`：通用组件、导出图片、消息、候选搜索、测试辅助工具。
- `src/tailwindcss`：全局样式入口和语义化 class，如 `baseBoxRoundedShadow`。
- `src/darkmode`：暗色模式初始化。

## 导出投票结果为图片

当前三类导出模板位于 `src/vote-card/components/*VoteCard.vue`，编辑页 DOM 和导出 PNG 复用模板。统一宽度 640px、高度随实际内容增长：

- 角色：独立紧凑本命区、普通票双列横卡，中日文名及浅代表色菱形头像；无本命时最多 2×4。奇数普通票末张居中。
- 音乐：使用既有部门色 `#2563EB`，方形封面 + 曲名/专辑名双列横卡，无本命时最多 2×6。
- CP：每组占一行，本命组置顶并保留角标，成员各自使用代表色，组合使用首位成员颜色。两人/三人及主动方标识保持可见。
- 本命附言无标题，浅代表色背景、深色正文，保留换行并自然增高；关闭理由或无本命时不占高度。公共页脚链接居左、可选二维码居右。
- `representativeColor` 为角色候选接口的可空字段，缺省/非法值回退品牌红；浅色为 72% 混白。深色文字根据对比度调整。普通投票页面仍使用既有图片加载逻辑，导出模板的图片裁切由 clone 阶段保留；恢复 html2canvas 1×1 基线测量 GIF 的行内布局，避免 Windi 图片重置导致 PNG 文字下移。

> 当前主入口使用 `src/vote-card/VoteCard.vue`；以下旧版三套导出组件说明保留作维护历史参考，非当前页面入口。当前昵称规则见上文「首次登录与昵称」。

当前卡片在 `voteCardSession.ts` 补齐候选资源地址后调用 `getExportAssetUrl`，生成 PNG 前由 `prepareVoteCardImages` 验证图片确实可读取 Canvas 像素；无法读取时才使用默认图。普通网页图片可显示不代表可以导出：当前 `image.touhou.ai/i/` 返回图片但不提供 CORS 允许头，必须与旧 `asset.lilywhite.cc` 一样走同源代理。

- 当前图源 `image.touhou.ai/i/` → `/th-image-assets/i/`（开发 Vite、测试 nginx、生产 Vercel 三处对应配置）。
- 旧图源 `asset.lilywhite.cc` → `/th-assets`（同样覆盖三种环境）；`static.thwiki.cc` 在开发态使用 `/thwiki-assets`。
- 代理只用于导出，不改变普通投票候选页面的图片地址。
- 导出功能目前已经接入 `UserHome.vue` 的头像菜单，移动端和桌面端各自都挂了 3 个入口：
  - `ExportCharacterVoteImage.vue`
  - `ExportMusicVoteImage.vue`
  - `ExportCoupleVoteImage.vue`
- 这几个组件都放在 `src/common/components`，说明它们被视为跨部门的通用能力，而不是某个单一投票页私有逻辑。
- 当前实现链路基本一致：
  1. 打开 `VoteMessageBox` 预览弹层
  2. 通过 `exportVoteData.ts` 读取待导出的投票数据
  3. 数据源选择底层由 `voteDataSource.ts` 支持 `local` / `graphql` / `auto`
  4. 结合 `characterList` / `musicList` 等后端候选数据补全名称、图片、颜色
  5. 在离屏 DOM 中渲染卡片，再用 `html2canvas` 生成图片
  6. 支持预览、下载，以及在支持的浏览器中调用 Web Share API
- 当前 3 个导出组件不再保留隐藏的 GraphQL 调试开关，运行时统一遵循 `voteDataSource.ts` 的全局数据源模式；默认仍是 `auto`，也就是优先 GraphQL，失败时回退本地数据。
- 开发环境下图片 URL 会被替换到本地代理：
  - `asset.lilywhite.cc` -> `/th-assets`
  - `static.thwiki.cc` -> `/thwiki-assets`
- 这是为了让 `html2canvas` 在本地也能拿到跨域图片，不然导图很容易因为资源跨域失败。
- 已知缺少 CORS 的图源在三种环境均使用同源代理；新增图源必须同步核对导图代理和部署配置。
- 当前导出组件已经补上两类稳定性处理：
  - 预览图更新或弹层关闭时会释放旧的 `ObjectURL`
  - 分享按钮会基于 `navigator.share` 和 `navigator.canShare({ files })` 做真实能力判断
- 导出弹层底部的“保存图片 / 分享”操作区，现在要求 `previewImageUrl` 已经生成后才会显示，不再只依赖 `generating` 状态，避免出现“没有图但有操作按钮”的空状态。
- 当前导出组件在未强制勾选 GraphQL 时，会遵循 `voteDataSource.ts` 里的全局数据源模式；因此开发环境下可以直接在控制台用 `testHelper.setDataSourceMode('local')` 强制走本地测试数据。
- `voteDataSource.ts` 的 GraphQL 获取现在使用 Apollo Client 直接查询，而不是在通用工具函数里调用 `useLazyQuery`；这样点击导出按钮时不会再触发 “Apollo client with id default not found” 这类错误。
- 导出组件里重复的图片生成逻辑已经抽到两个共享模块：
  - `src/common/lib/useVoteImageExport.ts`：统一处理离屏渲染、图片等待、预览 URL 生命周期、下载和分享
  - `src/common/lib/exportAssetUrl.ts`：统一处理导图专用的图片代理 URL 改写
- 现在三份 `Export*VoteImage.vue` 主要保留各自的数据映射、配色和卡片结构，后续继续改导图时应优先复用这两个共享模块。
- 三个导出入口现在都会在生成前检查投票数据是否为空；如果本地数据和 GraphQL 数据都为空，会直接提示“我没有数据，请你先提交投票”，并中断生成，不再继续导出空白图片。
- 卡片底部不再依赖第三方在线二维码服务，而是改成静态引导样式块，只保留 `touhou.vote` 的访问提示，避免生产环境继续受在线二维码服务可用性和跨域表现影响。

## 导出功能当前限制
- 未列入导出代理的远程图片仍需图源允许 Canvas 跨域读取；真实加载失败时保留默认图和重试提示。

## 导出功能后续开发建议
1. 如果要继续迭代导出能力，优先先统一三份 `Export*VoteImage.vue` 里重复的生成、等待图片、下载、分享和 URL 代理逻辑。
2. 在补 GraphQL 导出前，先决定 UI 是否真的要暴露“数据源模式”给用户，还是只保留开发态入口。
3. 生产环境上线前，要先确认二维码资源、角色图、曲绘图在 Canvas 场景下都满足跨域要求。

## 样式与构建
- 构建配置在 `vite.config.ts`：
  - alias：`@/` 指向 `src/`，`@@/` 指向包根目录
  - 构建产物目录：`v11/assets`
  - `build` 时会生成 `dist/stats.html` 包体积报告
- 使用的主要前端插件：
  - `vite-plugin-windicss`
  - `unplugin-vue-components`
  - `unplugin-icons`
  - `@rollup/plugin-yaml`
- 开发代理：
  - `/v11-be` -> `https://touhou.ai/vote-be`
  - `/th-assets` -> `https://asset.lilywhite.cc`
  - `/thwiki-assets` -> `https://static.thwiki.cc`
- 其中图片代理额外改写了 CORS 和缓存头，说明前端开发时有跨域图片访问需求。

## 本地运行
```bash
pnpm install
pnpm vote:codegen
pnpm vote:dev
```

常用命令：
```bash
pnpm vote:build
pnpm vote:serve
```

## 常见改动点
1. 改首页状态或入口文案，优先看 `src/home/HomeEntry.vue`、`src/home/Home.vue`、`src/start-page/StartPage.vue`、`src/end-page/EndPage.vue`。
2. 改投票开放时间，不在前端硬编码，优先检查 `@touhou-vote/shared/data/time`。
3. 改登录后路由限制或问卷前置逻辑，检查 `src/main/main.ts` 的路由守卫。
4. 改导出图片功能，优先看 `src/common/components/Export*VoteImage.vue`、`src/common/lib/exportVoteData.ts`、`src/common/lib/voteDataSource.ts`。
5. 改搜索、消息弹层等跨部门能力，优先看 `src/common`。
6. GraphQL schema 变更后，需要重新执行 `pnpm vote:codegen`。

## 调试提示
- 开发环境会自动加载：
  - `src/common/lib/testHelper`
  - `src/common/lib/testErrorHandling`
- 这意味着本地调试时会附带额外的测试辅助逻辑，排查行为差异时需要先确认是否只在 `import.meta.env.DEV` 下触发。
- `testHelper` 里已经有针对导出图片的快捷测试数据提示，调试导出功能时可以优先复用。
- 如果页面资源正常、接口却异常，先检查 `/v11-be` 代理和 Cookie `credentials: 'include'` 是否符合本地环境。

## 问卷阅读入口

当前问卷的定义来源、状态引擎、解析规则、`submitPaperV2`／`getPaperV2` 和存储边界统一见[当前问卷指南](questionnaire-v2-notes.md)。
页面、首页与守卫已接入 V2；旧迁移阶段及模型说明移入[历史归档](../../docs/archive/frontend/README.md)，不作为当前待办。

## 候选拼音搜索（2026-11-08，本地实现）

角色和音乐共用输入框已更名为 `CandidateSearchInput.vue`，CP 保留自己的输入框。角色、音乐和 CP 成员选择通过 `src/common/lib/useCandidateSearch.ts` 调用共享 `packages/shared/api/candidateSearch.ts`，不再执行前端 Pinin。请求路径为 `${API_PREFIX}/api/v1/autocomplete/search`，沿用现有前缀转发；明确传入 `voteYear`，分类为 character 或 music，CP 成员使用 character。

后端按候选名称、各别名和主作品／专辑名匹配，返回全部匹配的整数 candidate IDs；hook 转成 `Set<string>`，与已经加载的候选列表求交。前端继续排除个人已选项、保留 CP 重复成员规则、作品／类别筛选和日期排序。搜索不包含音乐其他收录专辑、结果页筛选或 CP 组合推荐。

输入沿用 100ms 节流并限制 64 字符。空输入直接显示原列表且不请求；非空新输入清空旧命中，显示“正在搜索…”，当前请求失败显示“搜索失败，请修改关键词重试”。Vue watch cleanup 忽略旧响应，不增加自动重试、客户端拼音回退或结果缓存。

Python 后端用 pypinyin 与项目内匹配器，Redis 分别缓存派生语料和结果 60 秒；复用候选／作品写入的失效逻辑。第二阶段只保留 `/autocomplete/search` 的候选 ID 契约，移除旧建议契约和临时候选路径；前后端须按同一阶段配套发布及回滚。无数据库迁移和新增配置。本地单元检查和构建不代表已部署或经过浏览器交互验收。


## CP 作品筛选数据来源（2026-11-08）

`src/vote-couple/lib/workList.ts` 的作品选项、分类选项及分类标签统一来自 `voteObjectsDataSource.characterFilterMeta`，由已有角色候选接口加载。这里使用角色专属元数据，音乐独有作品不会混入 CP 筛选；不再按作品名到 `shared/data/work.ts` 查分类，也不保留静态分类兜底。

元数据加载后默认选中全部实际分类，临时条件与已确认条件仍分开，沿用确定、取消和重置流程；按作品筛选成员与 CP 允许重复成员的规则保持现状。本项无新增请求、后端接口或存储机制；回滚只需还原对应前端改动。


验证：`./node_modules/.bin/tsx --tsconfig packages/vote/tsconfig.json --test packages/vote/src/vote-couple/lib/__tests__/workList.test.ts packages/vote/src/common/lib/__tests__/candidateSearch.test.ts packages/vote/src/common/lib/__tests__/useCandidateSearch.test.ts`，5 项通过；CP 筛选代码和用例 ESLint、`pnpm --filter @touhou-vote/vote build` 通过。新增用例先复现了新作品被归入 `others`，修改后验证后端分类、角色／音乐元数据隔离，以及临时条件、确认和重置。未进行浏览器交互验收。
