# 🗳️ LiteVote-Core

> 一个基于 Nuxt 4 构建的轻量级、零依赖投票系统。
> 集成 Turso (LibSQL) 边缘数据库与 ECharts 可视化，支持 Vercel 一键部署。

## ✨ 特性 (Features)

* **⚡️ 高性能架构**：基于 **Nuxt 4** (CSR/SPA) 模式开发，响应迅速。
* **☁️ 边缘数据库**：
    * 采用 **Turso (LibSQL)**，支持海量并发与边缘读写。
    * 数据持久化存储，无需维护本地文件。
* **📊 数据可视化**：
    * 集成 **ECharts**，支持饼图、柱状图、折线图多种展示方式。
    * 实时动态渲染投票结果。
* **🛡️ 安全与管理**：
    * **防刷票机制**：支持 Cookie 标识校验 + 单 IP 投票次数限制（可针对每个投票单独设置）。
    * **后台管理**：内置管理员后台，支持投票的增删改查。

## 🛠️ 技术栈 (Tech Stack)

* **框架**: [Nuxt 4](https://nuxt.com/) (Vue 3 + TypeScript)
* **数据库**: [Turso](https://turso.tech/) (@libsql/client)
* **图表**: [Apache ECharts](https://echarts.apache.org/)
* **部署**: [Vercel](https://vercel.com/)
* **样式**: Native CSS (CSS Variables + Scoped)

## 🚀 本地开发 (Local Development)

### 1. 克隆项目

```bash
git clone [https://github.com/hyastar/LiteVote-Core.git](https://github.com/hyastar/LiteVote-Core.git)
cd LiteVote-Core
````

### 2\. 安装依赖

推荐使用 `pnpm` 进行包管理：

```bash
pnpm install
```

### 3\. 配置环境变量

在项目根目录新建 `.env` 文件，填入以下配置：

```ini
# --- 数据库配置 (Turso) ---
# 请在 Turso 控制台获取 Database URL 和 Auth Token
TURSO_DATABASE_URL=[https://your-database-url.turso.io](https://your-database-url.turso.io)
TURSO_AUTH_TOKEN=your-long-jwt-token

# --- 管理员配置 ---
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_secure_password
```

### 4\. 初始化数据库

项目内置了自动初始化脚本，首次运行时会自动创建所需的表结构（`polls`, `poll_options`, `votes` 等）。

### 5\. 启动开发服务器

```bash
pnpm dev
```

访问 `http://localhost:3000` 即可看到效果。
访问 `http://localhost:3000/admin` 进入后台管理。

## 📦 部署到 Vercel (Deployment)

本项目专为 Vercel 优化：

1.  将代码推送到 GitHub。
2.  登录 Vercel，点击 **"Add New Project"** 并导入你的仓库。
3.  **⚠️ 关键步骤：配置环境变量**
      * 在 Vercel 的 `Settings` -\> `Environment Variables` 中，添加以下变量：
          * `TURSO_DATABASE_URL`
          * `TURSO_AUTH_TOKEN`
          * `ADMIN_USERNAME`
          * `ADMIN_PASSWORD`
4.  点击 **Deploy** [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/hyastar/LiteVote-Core&env=TURSO_DATABASE_URL,TURSO_AUTH_TOKEN,ADMIN_USERNAME,ADMIN_PASSWORD,NUXT_UI_THEME)。



## 📄 License

[](https://www.gnu.org/licenses/gpl-3.0) License © 2025 [hyastar](https://github.com/hyastar)

