# dsh-connect-loomy — Loomy（讯飞聚合）agent platform 连接器

在 agent platform / DSH 中直接使用讯飞 Loomy 聚合服务：账号池、会话/短信登录、模型目录、积分与签到。

## 功能

- 复用已验证的 Loomy 上游协议（官方 UA、traceparent、非流式转本地 SSE、今日/永久积分语义）。
- DSH 插件契约：`name` / `inject` / `Config` / `apply`，向 `loomy` provider 注册适配器与模型发现。
- 设置页：导入 session、读取桌面登录态、短信登录、账号池切换、模型列表、日志、签到。
- HTTP 接口：`/plugins/dsh-connect-loomy/*`（status、accounts、sms、models、usage、checkin、logs）。
- 凭据脱敏：所有设置页/接口返回账号的 session 均为 `[redacted]`。

## 安装

### 从本地源码安装

```bash
# 先构建 lib/；link/local 安装不会执行 prepare，lib/ 缺失会被 DSH 拒绝加载
npm run build
npm run verify:entries

# <profile> 用实际 profile 名，例如 desktop
dsh plugin --profile <profile> add ./plugins/dsh-plugin-loomy
```

安装后重启/刷新 DSH，使客户端 bundle 与 Cordis 插件注册生效。

### 从已发布包安装

```bash
dsh plugin --profile <profile> add dsh-connect-loomy
```

npm 包已包含 `lib/` 构建产物，不需要在本地再构建。验证某个安装副本：

```bash
node scripts/verify-entry-artifacts.mjs < installed-plugin-dir >
```

## 构建与校验

```bash
npm run build
npm test
npm run typecheck
npm run verify
```

打包优先使用 esbuild；未安装时回退到同工作区 `dsh-connect-workbuddy/node_modules/tsdown`（Rolldown）。

## 上游协议注意

- `usage` 必须上报今日池 `used`，永久池作为 `aside` 仅供显示；两池皆空时合成 `used: 100`。
- 签到 outcome 仅可为 claimed/done/ineligible/inactive/captcha/failed。
- 聊天请求必须带 traceparent/ChatId/MsgId/TurnId 等追踪头；`stream:true` 由插件改写为非流式并本地合成 SSE。
- DeepSeek 仅保留 dated `deepseek-v4-flash-1017`，不放会漂移的裸别名。
- 上游 503 `no_provider_error` / openresty 504 表示容量或网关问题，不是鉴权失败。

## 迁移说明

本目录由 magpie 插件 `agent2api-plugin-loomy` 原地改造为 DSH 连接器；原 `src/*.mjs` 上游协议模块保留，
外层 DSH 契约与客户端位于 `src/*.ts` 和 `src/client/index.tsx`。

## 仓库

- GitHub: https://github.com/zp-innovation/dsh-connect-loomy
