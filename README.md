# ginskiff-admin-web

Ginskiff Admin 的前端。基于 [vue-pure-admin](https://github.com/pure-admin/vue-pure-admin) 脚手架：Vue 3、Vite 7、Element Plus、TypeScript、Pinia。

配套后端在同级目录 `ginskiff-admin`。

## 环境

Node `^20.19.0` 或 `>=22.13.0`，包管理器必须用 pnpm（`>=9`）。

先启动后端 `ginskiff-admin`（默认 `http://127.0.0.1:9801`）。

```bash
pnpm install
pnpm dev
```

开发地址 http://127.0.0.1:8848 。开发环境是 hash 路由，页面形如 `/#/system/users`。`/api` 由 Vite 代理到 `http://127.0.0.1:9801`。

默认账号 `admin` / `admin123`，登录需要图形验证码。

## 页面

| 路径 | 说明 |
| --- | --- |
| `/dashboard` | 工作台 |
| `/system/users` | 用户 |
| `/system/roles` | 角色 |
| `/system/menus` | 菜单 |
| `/system/departments` | 部门 |
| `/system/permissions` | 权限 |
| `/system/apis` | 接口映射 |
| `/system/login-logs` | 登录日志 |
| `/system/op-logs` | 操作日志 |
| `/system/runtime-logs` | 系统日志 |

侧栏菜单由 `GET /api/auth/profile` 下发，不写死。系统管理增删改查按 Pure Admin 写法：`index.vue` + `form.vue` + `utils/hook.tsx`。

接口约定与后端一致：`{code, message, data, trace_id}`，`code === 0` 为成功。

## 脚本

```bash
pnpm dev           # 开发
pnpm build         # 生产构建
pnpm build:staging # staging 构建
pnpm preview       # 预览构建结果
pnpm typecheck     # tsc + vue-tsc
pnpm lint          # eslint / prettier / stylelint
```

## 配置

| 文件 | 说明 |
| --- | --- |
| `.env` | 本地端口 `VITE_PORT`（默认 8848） |
| `.env.development` | 开发：hash 路由、`VITE_PUBLIC_PATH=/` |
| `.env.production` | 生产：h5 路由。部署时需把所有路径回退到 `index.html` |
| `vite.config.ts` | 开发代理 `/api` → `127.0.0.1:9801` |

改后端地址时，改 `vite.config.ts` 里的 `server.proxy["/api"].target`。

## 目录

```text
src/api            请求封装
src/views/dashboard  工作台
src/views/system     系统管理页面
src/layout           布局
src/router           静态路由与动态路由注册
src/store            Pinia
src/components       ReDialog、ReIcon、PureTableBar 等
build/               Vite 插件与构建工具
```
