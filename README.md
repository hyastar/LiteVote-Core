# LiteVote-Core

一个基于 Nuxt 的轻量级投票系统。

## 环境配置

在开始之前，请先配置环境变量：

1. 复制 `.env.example` 文件为 `.env`：
```bash
cp .env.example .env
```

2. 编辑 `.env` 文件，设置管理员登录凭据：
```env
ADMIN_USERNAME=your_username
ADMIN_PASSWORD=your_secure_password
```

**重要**：`.env` 文件已添加到 `.gitignore`，不会被提交到版本库，请妥善保管您的凭据。

## Setup

安装依赖：

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
