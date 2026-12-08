# Skill Ark · AI 技能方舟

> **自托管 AI Skills 技能矩阵记忆库 · 网页密码保护在线导入 · Windows 开发环境一键装机面板**

换新电脑或重装系统时，开发者最常遇到两个痛点：
1. **记不清旧电脑在各个 AI 编程工具（CC Switch / Codex / Claude Code / Antigravity / Cursor / WorkBuddy 等）里都装过哪些好用的 Skill，以及每个 Skill 具体是做什么的**；
2. **新电脑需要重新安装一套开发环境与效率工具**。

**Skill Ark（AI 技能方舟）** 用一套零废话的科技蓝图泳道界面解决这两个问题，并将 **AI Skills 库** 与 **Windows 装机软件** 清晰拆分为两个独立模块：一条命令即可把旧电脑提取出来的全部常用 Skill 整船迁移至新电脑，平时看到新 Skill 也能直接在网页端通过密码验证上传收录。

---

## 界面预览

### 1. AI Skills 科技蓝图泳道主页（用途与新电脑导入一眼明了）

![AI Skills 技能矩阵主页](./docs/screenshots/01-skills-matrix.png)

### 2. 在线密码保护导入 · `SKILL.md` 全文查阅 · 独立装机软件清单

| `SKILL.md` 详情与单包命令 | 管理员密码鉴权在线导入新 Skill |
| :---: | :---: |
| ![Skill 详情与单条命令弹窗](./docs/screenshots/02-skill-detail.png) | ![密码保护导入新 Skill 弹窗](./docs/screenshots/03-import-modal.png) |

### 3. 独立 Windows WinGet 开发环境装机清单

![DevSetup 装机软件清单](./docs/screenshots/04-devsetup-packages.png)

---

## 功能亮点

- **自动扫描提取本机 AI Skills（`npm run extract`）**：
  - 纯 Node.js 跨平台实现（无需安装 Python），一键扫描本机 `~/.cc-switch/skills`、`~/.codex/skills`、`~/.gemini/config/skills`、`~/.claude/skills`、`~/.cursor/skills`、`~/.workbuddy/skills`、`~/.qoder/skills` 与 `~/.agents/skills`。
  - 自动解析每个 `SKILL.md` 元数据，打包单技能 `.zip` 与全量合集包，生成新电脑一行导入脚本。
- **科技蓝图泳道卡片 & 秒级检索**：
  - 按能力领域自动归类至虚线泳道与分色节点卡，一眼看清每个 Skill 的核心用途与已启用软件标签。
  - 点击卡片即可在线阅读完整 `SKILL.md` 指令原文与文件清单，支持 `/` 快捷键聚焦搜索与深色/浅色双主题切换。
- **网页端在线导入新 Skill（服务端 `scrypt` 密码鉴权）**：
  - 支持在浏览器内直接 **拖入 `.zip` 压缩包**、**选择整个本地 Skill 文件夹** 或 **直接粘贴 `SKILL.md` 文本**。
  - 内置 `crypto.scrypt` 时间恒定密码比对与单 IP 防暴破限流，防止公网未授权上传；导入后自动合入线上合集压缩包，新电脑执行一键命令时即包含最新导入项。
- **独立 Windows WinGet 装机软件清单**：
  - 内置 17 项常用开发工具与 AI IDE 的精确 `winget` / `msstore` 包 ID，支持单条命令一键复制或下载批量安装脚本（也支持放入自定义 `DevSetup.exe` 图形安装器）。

---

## 3 步快速开始

### 1. 安装依赖并启动演示环境

项目已内置 10 个纯净示例 Skill 与 17 项开源装机软件目录，克隆后可直接预览：

```bash
git clone https://github.com/zhumengyu313/skill-ark.git
cd skill-ark
npm install
npm run seed-demo
npm run dev
```

### 2. 提取你自己电脑上的全部真实 AI Skills

在装有你日常 AI 编程工具的电脑上执行：

```bash
# Linux / macOS
PUBLIC_BASE_URL="https://skills.example.com" npm run extract

# Windows PowerShell
$env:PUBLIC_BASE_URL="https://skills.example.com"
npm run extract
```

执行后会自动扫描你本机的各个 AI 工具技能目录，更新 `public/packages/` 下的压缩包、`src/data/catalog.json` 以及 `public/install-skills.ps1`。

### 3. 构建生产包并启动带密码鉴权的一体化服务

```bash
npm run build

# 启动一体化服务（同时托管前端静态页面与 /api 在线导入接口）
IMPORT_ADMIN_PASSWORD="your-strong-password" npm run api
```

浏览器访问 `http://localhost:8790` 即可体验完整功能（含右上角 `🔒 + 导入新 Skill`）。

---

## 部署到线上服务器

### 方式一：Docker Compose 一键部署（推荐）

```bash
cp .env.example .env
# 编辑 .env 修改 IMPORT_ADMIN_PASSWORD 与 PUBLIC_BASE_URL
docker compose up -d --build
```

容器默认在 `8790` 端口同时提供前端静态站点与 `/api/*` 导入接口，通过 `volumes` 持久化网页新导入的 Skills 数据。

### 方式二：Nginx + Node.js (PM2) 部署

1. 将构建产物 `dist/` 上传至服务器站点目录（如 `/var/www/ai-devsetup-hub`）。
2. 使用 PM2 守护运行 `server/skill-api.mjs`：
   ```bash
   SKILL_API_HOST=127.0.0.1 \
   SKILL_API_PORT=8790 \
   SKILL_WEB_ROOT=/var/www/ai-devsetup-hub \
   IMPORT_ADMIN_PASSWORD="your-strong-password" \
   pm2 start server/skill-api.mjs --name ai-skill-api
   ```
3. 参考仓库根目录下的 [`nginx.example.conf`](./nginx.example.conf) 配置静态站点与 `/api/` 反向代理（注意屏蔽 `/api-data` 静态直访并开启 `charset utf-8;`）。

---

## 在新电脑上一键导入

部署上线后，在任意新 Windows 电脑打开 `Windows PowerShell` 运行一行命令即可还原全部常用 AI Skills：

```powershell
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; irm "https://skills.example.com/install-skills.ps1" | iex
```

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
