## 1.0.6 (2026-12-01) — 到期积分排期（按到期先后）

- 参考 AutoClaw 实现 Loomy 到期积分排期：按北京 00:05 每日重置到期时间先后展示排期队列（`dsm-loomy-exp-queue`），高亮最近到期条目、倒计时与对应账号，支持一键切号与展开/收起。
- 账号池新增 `prioritizeExpiring`（优先消耗先到期积分）开关与 `按先到期重排` 按钮；路由调度开启后优先消费即将过期的每日赠送积分。
- 账号行、积分明细弹窗与输入框底部胶囊同步展示今日到期倒计时与最近到期提示。

## 1.0.5 (2026-12-01) — 简洁紧凑积分样式与全局 UI 一致性

- 参考 CodeArts 紧凑样式重构账号与积分视图：合并账号列表与积分总览，单行展示优先级序号、账号切换、池健康徽标、今日签到状态与 `可用 X 积分 ▾` 胶囊按钮。
- 新增账号积分明细气泡弹窗（Portal）：点击积分胶囊展开总可用积分、今日赠送积分进度条（含北京 00:05 重置时间）、永久积分进度条与单号快捷签到。
- 优化多账号故障转移池工具栏（开关/自动签到/自动领任务实时生效）与输入框底部胶囊明细（展示今日/永久积分构成与池合计）。

## 1.0.4 (2026-12-01) — 模型拖拽排序

- 参考 CodeArts 模型页：模型列表支持整行拖拽排序，拖拽手柄、落点高亮（before/after）、拖拽中透明度反馈。
- 新增 `modelOrder` 配置：保存后立即同步 DSH 模型发现与 adapter 列表；快照、可见模型、DSH 模型选择器统一按自定义顺序展示。
- 拖拽放置自动保存模型顺序并保留当前未保存的可见/图片/推理/上下文配置；保存栏与放弃修改同步处理排序状态。

## 1.0.3 (2026-12-01) — 官方 Logo

- 从本机 Loomy 桌面客户端 `resources/app.ico` 提取官方 256x256 图标，替换插件图标 PNG 与设置页/侧边栏内联 SVG。
- 侧边栏、设置页头、插件市场统一显示 Loomy 官方标识（mono 模式自动灰度）。

## 1.0.2 (2026-12-01) — 秒开与会话稳定性深度优化

- 秒开：服务端内存快照缓存（fast=1 零上游请求），客户端 stale-while-revalidate 先渲染后补全；apply() 与后台定时器预热完整快照。实测热缓存命中 1ms。
- 连接池：新增 src/transport.mjs（undici Keep-Alive 长连接池 + 代理支持），降低 TCP/TLS 握手抖动。
- 错误契约：LlmError 标准错误码 + providerRetryPolicy()（指数退避重试），正确触发上下文压缩 / 图片卸载 / 多账号故障转移。
- 流式自愈：识别流内 json.error、CRLF 与尾帧刷新、空闲看门狗与断流检测。
- 账号池健康：熔断冷却、跨日重置、模型繁忙避让、/pool/sweep 与 /pool/reset。
- 模型目录：修复回退锁死，过滤纯视频模型，GET /api/v1/models 实测远程目录 11 个对话模型。

## 1.0.1 — DSH connector installability fixes

- 修复客户端包重复 `__ModuleLoader__.load` 包装，保证 DSH 只识别一次注册。
- 设置页改走 DSH `slots.inject('settings.section', …)`，与官方连接器一致。
- 校验脚本加入单包装、导出符号、注册 id、`dsh.client` 与入口产物检查；补充安装说明。

## 1.0.0 — DSH connector

- 原地改造为 `dsh-connect-loomy`：Cordis/DSH 插件契约、设置页、HTTP 路由、账号池、模型目录、积分/签到。
- 复用 Loomy 已验证上游模块与协议约束，保留官方 UA、追踪头、非流式转本地 SSE。

# 更新记录

> 每个版本一节，**一条一行**，说用户能感知的变化。
> 格式与发布流程见 [magpie-plugin-scaffold](https://github.com/MYCF711/magpie-plugin-scaffold) 的 [UPDATING.md](https://github.com/MYCF711/magpie-plugin-scaffold/blob/main/UPDATING.md)。

## 0.1.8 — 2026-11-25

**修好「测试返回 200 但 dsh/codex 无法会话」：上游 SSE 对非官方客户端一字不回，插件改走非流式并本地合成流**

- 根因（真账号 + curl 实测）：`stream: true` 打到 `https://loomyad.xunfei.cn/api/v1/chat/completions` 时 30~70 秒**零字节**（四个账号、多个模型、带与不带追踪头都一样，curl 直接报超时），而同样的请求 `stream: false` 20~150 秒正常返回 JSON —— 这段 SSE 只对官方桌面客户端放行。面板「测试」走非流式所以显示 200；dsh/codex 走流式，于是一直等到断开。
- 现在插件在发送前把 `stream: true` 改写成 `stream: false`（并去掉只对流式有意义的 `stream_options`），上游回 JSON 后本地合成 OpenAI 流式帧（role → reasoning_content → content → finish_reason → `[DONE]`，见新增的 `src/stream.mjs`）。上层调用方拿到的仍是标准 SSE。
- 上游迟迟不回响应头时（宽限 8 秒），插件先交出 SSE 并每 10 秒发一个 `: keep-alive` 注释帧，客户端不会因为「久等无字节」先断开；上游到了再把内容补进同一条流。
- 连接层偶发 TLS EOF（同号实测 5 秒断连一次）会先重试一次，避免一次抖动就被记成「该模型服务暂时不可用」。
- 早到的 4xx/5xx 仍按 HTTP 错误原样交回（401 照旧走二次确认），不会被包装成假的 200 流。
## 0.1.7 — 2026-11-23

**修掉「插件确认登录已过期」的误标：一次 401 不再等于永久失效，且成功一次就自动清除红字**

- 判定改成二次确认（`src/signin.mjs`）：同一个 session 首次认证失败只记「疑似」，仍然返回
  `signIn: "kept"`（宿主什么都写，账号不会被标红）；相隔 ≥15 秒的第二次失败才判 `expired`。
  因果：宿主 `noteSignIn` 只认 `expired`/`renewed`，回了 `kept` 不会清除已写入的 `expired`，
  被标的账号还会被凭证维护永久跳过（余额冻结 + 「更新失败 · N 小时前更新」），而实测里
  18:12 查询成功、18:13 一次 401 被标、20:03 同一个 session 签到全部成功 —— 显然没失效。
- 自愈：任一链路（余额/签到）成功时，若凭据里还留着 `agent2apiSignIn: "expired"`，
  把它改写成 `"renewed"` 并写回，宿主据此清掉红字与「需要重新登录」，维护流程恢复。
- 认证失败先重试一次（`src/api.mjs` 的 `AUTH_RETRY_DELAY_MS = 400`）：上游偶发的 401
  不会直接冒到账号页；重试仍失败才进入疑似/确认流程。
- `provider.models()` 的过期判据收窄：原先是 `/401|403|登录|失效/` 正则兜底（普通 401 也算过期），
  现在只认插件自己的 `signIn: "expired"` 且经过二次确认 —— 这是误标的第二个来源。
- 疑似阶段会写一条 warn 日志「积分查询疑似认证失败（等待二次确认，暂不标记过期）：<status> <message>」，
  排障时能看出是「抖动」还是「真失效」。
## 0.1.6 — 2026-11-22

**组头徽标从「N 份」改为「N 积分」**

- `credits[]` 两行补 `unit: "积分"`：组徽的 compact 判定（`credit-expiry.ts` 的
  `amountsOf`）只把**带单位**的行相加成「即将过期 N 积分」；缺 unit 的行退化成
  「即将到期 N 份」。0.1.5 的行没有 unit，所以组头显示成了份数口径。

## 0.1.5 — 2026-11-22


**WorkBuddy 式积分倒计时：每日赠送积分的剩余部分会亮「7天 N」徽标与到期倒计时**

- `usage.credits[]` 的每日行加 `expireAt` = 下一个北京时间 0 点（epoch 毫秒**数字**），
  并去掉 `daily: true`。语义正当：每日积分的**剩余部分**在 0 点真实失效（重置回满），
  这是事实陈述；而 `daily: true` 会让界面写「每日重置」并把该行排除出倒计时
  （`ui-shared/credit-expiry.ts` 的 `expiringCreditOf` 明确排除 daily 行）。
- 界面效果与 WorkBuddy 同款：余额格「7天 N」徽标、弹层顶「即将过期 N」「今天到期 N（1 份）」、
  每日行「X 小时后到期」、组头「即将过期 N」。过期后徽标消失，下次查询自愈。
- `accountFeatures` 补申报 `creditExpiry: true`（倒计时口径能力位）。
- 宿主镜像已透传 `expireAt`（`reports.mjs` 白名单）与 `credit_expiry`（`models.mjs`），
  无需重编镜像。

## 0.1.4 — 2026-11-22

**账号页改为「可用 N 积分」单行读数 + 积分明细弹层（不再渲染三行进度条）**

- `usage` 不再公开 `windows`（公开非空 windows 会让前端走「分窗口额度」三行进度条格）；
  内部保留 `_windows` 仅供 `exhausted()` 路由热路径。
- `balance` 改为数字、`unit: "积分"`、`credits[]` 两行（永久积分 / 每日赠送积分）。
- 宿主侧需 `reports.mjs` 透出 `unit`/`credits`/`availableView`、`models.mjs` 透出 `credit_detail`
  （镜像 `agent2api:usage-popup-20261122` 已含）。

## 0.1.3 — 2026-11-22

**显示名改为「Loomy · zp」**

- `PROVIDER_NAME` / `package.json` 的 `magpie.name` / `registry-entry.json.name` 同步改为
  「Loomy · zp」；宿主 loader 同日补丁：插件自报名含「 · 」时不再追加「· Magpie」后缀
  （镜像 `agent2api:loomy-zp-20261122`）。

## 0.1.2 — 2026-11-22


**agent2api 自建分支：provider 名改为「Loomy（自建）」，从 0.1.29 分叉后独立版本号**

- 包名 `agent2api-plugin-loomy`（原 `magpie-plugin-loomy-auth`），provider id 沿用宿主分配的 `loomy-plugin`，
  装在生产上接管了原 Magpie 版的账号记录。
- 与上游 0.1.29 的差别只有三处：①`src/usage.mjs` 的 `compute()` 增加 `balance`（数字）/ `unit: "积分"` /
  `credits[]`（永久积分 + 每日赠送积分）②`index.mjs` 的 `auth` 申报 `accountFeatures: { creditDetail: true }`
  ③`PROVIDER_NAME` 改为「Loomy（自建）」。
- 余额因此按「可用 N 积分」单行读数 + 「积分明细」弹层渲染（永久积分 / 每日赠送积分两行，每日那行标「每日重置」）。
  宿主侧需要 `reports.mjs` 透出 `unit`/`credits` 与 `models.mjs` 透出 `credit_detail`（镜像 `agent2api:sms-credits-20261122` 已含）。

## 0.1.29 — 2026-11-20

**跟上 2026-11-20 的上游变化：Spark-X2.6 不再免费；补齐「转云端 agent」的排障判据**

- `Spark-X2.6` 从「限时免费 x0.0」变成 **x2.5 收费**，并且成了上游默认模型
  （`is_default_model` / `is_default_small_model`）。静态兜底表原本把它标成
  `free: true`，会让 magpie 的 Free-first 路由把它当零成本优先派发 —— 用户以为免费却在烧积分。
  现在只有 `spark-x` 还是 `x0.0`。
- 目录里不再列出 `spark-x` / `MiniMax-M3` / `Kimi-k2.6` / `qwen-3.8-max` / `mimo-v2.5`，
  但它们**仍可调用**（同一天逐个实测 200），静态表继续保留，只在兜底时出现。
- 文档补了这次「转云端 agent」的实测结论（`docs/internals.md`「2026-11-20 上游变化」+
  `AGENTS.md` 坑表第 20 条）：**没有新客户端**（`latest.yml` 仍 0.9.39）、**没有新端点**
  （`/api/v1/agent/*` 全 404）；随机 503 的 body 是
  `{"error":{"type":"no_provider_error","metadata":{"provider_name":"venus"}}}`，
  是上游可调度实例为 0，不是鉴权；工具调用照常可用（`finish_reason: tool_calls`），
  基础模型也没有 Loomy 人设（它自称讯飞星火），所以没有官方提示词需要剥离。

## 0.1.28 — 2026-11-18

**聊天请求补齐官方客户端的追踪头（挂起 / 首字极慢 / 504 延迟未开始）**

- 逆向官方客户端 0.9.39（`app.asar` 的 `electron/utils/request-headers.js` 与 `electron/llm/llm-completion.js`）：`/chat/completions` **必带** `traceparent`，官方源码注释原文是「缺 traceparent 时会挂死直到超时」
- 现在按官方取值补齐 `traceparent` / `ChatId` / `MsgId` / `TurnId` / `InvokeOrigin` / `X-Loomy-Request-Purpose` / `loomy-version`；`ChatId` 由 magpie 会话 id 派生，同一会话跨轮稳定
- 本插件自己造的 `x-loomy-session` 不再发往上游（官方客户端没有这个头），只用来推导 `ChatId`
- ⚠ 这是**协议对齐**，不会让上游拥塞变快：2026-11-18 同时段实测 `deepseek-v4-flash-1017` 首字 12~144 秒（历史中位数 4~5 秒），而 GLM-5.3-Flash 26 秒、MiniMax-M3 15 秒 —— 503「该模型服务暂时不可用」的直接来源仍是 Loomy 侧 1017 后端容量

## 0.1.27 — 2026-11-15

**今日额度恢复成「N / M 积分」；DeepSeek 菜单只留固定快照**

- **DeepSeek 只给 dated 的 `deepseek-v4-flash-1017`**：静态兜底表与实时目录都不再提供未固定的裸名 `DeepSeek-V4.1-Flash` —— 裸名不写快照日期，不能用来承诺固定版本；现在菜单里的 DeepSeek 只请求 dated 1017，不再把未固定裸名当作 1017 选项
- **流水几千条的长账也能推出今日上限**：翻流水改成每页 50 条（100 条时上游回的是一份不含当天记录的旧快照，插件永远看不到今天的扣分），并且翻到「早于本业务日的 daily 扣分」就提前收尾，不必翻完 80 多页；卡片与账号列表从「今日上限未知」回到可读的「N / M 积分」占比
- **提前收尾不误判**：只有「已看到本业务日的 daily 扣分」和「本页出现早于本业务日的 daily 扣分」同时成立才认定完整 —— credit 行、永久池、缺日期行、未来日期行都不参与停页判据，避免把昨天的旧快照当成「今日消耗 0」（上限被当成余额、金额归零，还会被写回一整天），也避免少算今天的花费
- **翻满 6 页仍拿不全就如实标 partial**：继续显示「今日上限未知」，不编一个数出来 —— 宁缺毋谎

## 0.1.26 — 2026-11-08

**带图请求不再整轮 400 失败**

- 实测 8 个对话模型 × 两种图片投递形态：`image_url` data URI 只要落到讯飞自研后端（spark / dashscope）就**整条 400**（`请求有误，请重试；若多次出现请更新应用版本` / `暂不支持该图片格式`），而 `<image_base64>` 文本标记在**全部 8 个模型**上都 200
- 预改写判据从「只有 deepseek 系」改为**只认实测吃不下的那一批**：minimax / qwen-3.8-max / qwen3.8-flash / kimi / spark- / auto（大小写不敏感，`group/` 前缀也算）；**deepseek 移出清单**（实测它接受 `image_url`，同图 `prompt_tokens` 219 对标记形态的 102，且把图文本化正是把 token 放大到撞爆上下文的原因），GLM 与 mimo 同样保留原生视觉
- **兜底**：模型名没命中判据、却仍因图片格式回 400 时，把同一个 body 转成标记形态**本地重发一次**（只一次，重发也失败就返回第二次的结果）；重发后的响应带排障头 `x-loomy-image-retry: 1`
- 重发判据**锚定上游错误信封的 `error.message` 开头**，并拒绝「body 里本来就含这句文案」（用户贴报错截图/日志时会出现这种回声）与「已经含 `<image_base64>`」两种情形 —— 否则一个无关的 400 就会把大请求重发一遍、白烧一次额度
- 超大请求上那条**通用** `请求有误，请重试` 400（请求体 > 200 万字符时）也接进 too-long 通道，改写成 magpie 认得的「上下文超出长度限制」，让 agent 压缩上下文而不是整轮失败
- 长对话里开了图片的那一轮不再因为后端漂移就整个失败，用户直接看到回答

## 0.1.25 — 2026-11-05

**图标换成 Loomy 官方 logo（插件卡片 + 供应商两处都换）**

- 来源：Loomy 官网 `https://loomy.xunfei.cn/` 的 `<link rel="icon" href="/icon.png" sizes="1024x1024">`，1024×1024 原图。
- 之前用的是讯飞开放平台的 `ex` 字标（`magpie.icon`）和客户端 `app.ico` 的 256 档（`src/icon.mjs`），两个都不是 Loomy 自己的形象。
- 按原图的薄荷绿 `#72E3AD` 把透明四角填成方形，加 28% 圆角（对齐 magpie `.pm-logo` 的 10/36），缩到 256（供应商）/ 128（卡片）。
- `index.mjs` 的 `auth.icon` 与 `package.json` 的 `magpie.icon` 现在指向同一张官方图。

## 0.1.24 — 2026-11-05

**图标提亮，深色主题下不再发黑**

讯飞官方 favicon 是 `(13,53,82)` 的深蓝，放在 magpie 深色主题的 `--pill` 灰底上几乎看不见（0.1.23 截图里只剩一个影子）。现在把深蓝提到 `#60a5fa`（同色相、提亮），裁掉透明边后等比撑满 96×96，其余不变。
## 0.1.23 — 2026-11-05

**卡片图标内嵌官方图；`magpie.summary` 补上（按语言的对象）**

- 图标原来是指向 `raw.githubusercontent.com` 的 URL，大陆网络下拉不到、卡片经常空着；
  现改官方 60×60 图等比放到 128×128 透明画布内嵌为 data URI（3.7 KB），不依赖网络。
- `magpie.summary` 新增 `{"zh": …, "en": …}`（151 B / 153 B，上限 300）。yetone/magpie#394
  的 `ownSummary` 读 `map[string]string`，之前没有这个字段，卡片上没有任何一句话。


## 0.1.22 — 2026-11-04

**出站 UA 全部换成官方客户端 UA（同步脚手架 0.3.10 的坑表第 38 条）**

- 上游网关按 `<product>/<version>` 形态识别「第三方客户端」，命中即回
  `403 {"error_code":"TM.00000001","error_msg":"网络繁忙，请稍后重试"}`；而 magpie 给插件宿主
  的 UA 固定是 `magpie/<version>`，插件不显式覆盖就原样透传，同样命中
- 本仓库所有打上游的出站点改为显式带**官方客户端** UA；不再出现 `<包名>/<版本号>`、
  `node`、`Bun/…` 或截断的 Mozilla
- 新增 `scripts/check-ua.mjs`（`npm run check:ua`，0 = 合规）、`AGENTS.md` 坑表第 17 条、
  `CHECKLIST.md` 的 UA 勾选项

**错误出口对齐 ERROR-CODES.md（CI「供应商插件规定」判的两条 R2 / R8）**

- 本地额度闸那记 429 的 `code` 从自造的 `insufficient_points` 改成词表里的
  `rate_limited`（429 · 可退避 · 换号有救），错误体补 `status: 429`。词表外的码宿主不认识，
  等于既不退避也不换号
- 请求**没拿到响应**时不再一律 502：20 秒超时 → `504 upstream_timeout`，断连/拒连/DNS →
  `503 upstream_unavailable`。502 表示「上游给了明确的错误体（业务错误）」，落在这里
  宿主会既不退避也不换号，把一个「重试就好」的错误直接摔给用户
- 词表收敛到 `src/constants.mjs` 的 `ERROR_CODES`，新增 `tests/error-codes.test.mjs`
  锁住 R2 / R8 / R9（76 条测试全过）

## 0.1.21 — 2026-10-31

- **显示名迁移到 `magpie.name`**：`package.json` 的 `name` 改回 ASCII slug `magpie-plugin-loomy-auth`（bun 依赖键，避免 `plugin update` 报 `unrecognised dependency format`）；卡片标题由 `magpie.name: "讯飞 Loomy"` 提供（magpie 0.1.2404 的 `magpie.name` 修复）
- provider 名保持 `讯飞 Loomy`；`registry-entry.json` 的 `name` 同步，`package` 仍是 npm 包名
## 0.1.20 — 2026-10-31

- **卡片显示名改为「讯飞 Loomy」**：按新约定写成 `<中文> <English>`，英文部分照厂商官方写法 `Loomy`；provider 的 `name` 同步改，市场条目的 `name` 也同步。官方站点（https://loomy.xunfei.cn/）的标题与 description 只写「Loomy」，中文部分是厂商名「讯飞」，没有独立中文产品名
- **npm 包名仍是 `magpie-plugin-loomy-auth`**：`publish:npm` 在发布瞬间注入，仓库里的 `name` 只负责显示

## 0.1.19 — 2026-10-30

- **「内容太长了」不再整轮失败**：上游回 `400 内容太长了，请精简输入或开启新对话`，而 magpie 的 `tooLongRe` 中文只认 `上下文(长度)?(超|过长)` 与 `超(过|出)…上下文` —— 一个「上下文」都没有，于是被当普通错误冻结账号、组里其它成员一次没被问、整轮会话直接失败。现在在 `chatFetch` 里把这句话改写成 `上下文超出长度限制`，其余字段与状态码原样，magpie 据此判定「该压缩上下文」而不是失败
- **`npm test` 在 Node 24 上跑不起来**：`node --test tests/` 会把目录当模块路径解析 ⇒ `MODULE_NOT_FOUND`。改成 `node --test tests/*.test.mjs`（68 条全过）

## 0.1.18 — 2026-10-28

- **修正文档里的错误说法**：AGENTS 与 CHECKLIST 都写着「本仓库没有 .github/workflows ⇒ Release 手工建」，实际本仓库**有** `release.yml` —— 推 tag 后 workflow 自动建 Release。上一版发布时 `release.mjs` 打出「交给 release.yml」才暴露出来

## 0.1.17 — 2026-10-28

- **AGENTS 新增「零、magpie 升级时：只看稳定版」** —— magpie 有「更新渠道：每个版本 / 稳定版」，用户默认跑稳定版。两渠道实测差 **400 多个版本**（每版本 0.1.1763 / 稳定版 0.1.1327），但插件相关的契约字段**一条不差** ⇒ 追每版本几乎全是白跑。判断依据只有一条：**稳定版版本号变了**才需要重新同步

## 0.1.16 — 2026-10-28

- **新增 `AGENTS.md`** —— 给 AI 执行者的入口：按「你在哪一步」给阅读顺序，外加本仓库 15 条会静默出错的坑（症状 → 判据 → 出处）。核心那条就是本插件存在的理由：`usage` 不上报 `used` 会让**被用空的号以「满额」排队首**
- **新增 `CHECKLIST.md`** —— A 表 13 项代码交付前（含 usage 三态、签到 outcome 六值、热路径端点、刷新节流），B 表发版前七步
- [README](./README.md) —— 顶部加指路三行；发布是七步，`git push` 只是第 4 步
- [CHANGELOG](./CHANGELOG.md) 与 `publish-npm.mjs` 里的脚手架链接从旧名 `magpie-plugin-template` 改为 `magpie-plugin-scaffold`
- `package.json` 的 `files` 补上这两份，否则 npm 包里没有它们

## 0.1.15 — 2026-10-27

- **插件不再写 magpie 自己的缓存** —— 删掉 `src/self-register.mjs` 与 index 里的调用：`~/.cache/magpie/plugin-market.json` 属于 magpie，每次加载都去改它等于把 registry 条目盖掉
- **卡片标题与文案改由 registry 条目承担** —— 提交到 `magpie-community/plugins` 的条目是唯一受支持的做法
- 其余行为（登录、模型、积分、签到）**一行未动**，凭据形状不变，不用重新登录

## 0.1.14 — 2026-10-26

首次留档。0.1.5–0.1.13 是同一天的连续迭代，没有分开记 —— 下面这些是这个插件**现在**
给用户的东西：

- **两种积分池分开上报** —— 今日池参与路由，永久池只显示不参与；空号不会再以「满额」的姿态排在队首
- **签到一次做完三件事** —— 刷新今日额度、领 10,000 新手任务积分、兑换邀请码，全部幂等
- **免费模型按厂商口径判定** —— 不靠「倍率是 0」猜
- **邀请码只判断「这个号是否已被邀请过」** —— 不做多余判断
- **256px 图标** —— 卡片上不再是糊的
- **README 重写** —— 开头给数字、功能一条一行、安装放最后、参考源逐条列出
- **新增 `CHANGELOG.md`**，并让推 tag 自动生成 GitHub Release
- **仓库里的 `name` 改成 `Loomy`** —— 卡片标题就是包名（`plugins/package.json` 的依赖键由包内 `name` 决定），改这里才永久生效：`add` / `update` 不会再把它重置回 `magpie-plugin-loomy-auth`
- **新增 `publish-npm.mjs`** —— npm 上的包名仍是 `magpie-plugin-loomy-auth`（registry 不接受含大写的新包名）；发布改用 `npm run publish:npm`，别再裸跑 `npm publish`

## 更早

未留档 —— `git log --oneline` 是唯一的记录。
