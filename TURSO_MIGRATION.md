# Turso (LibSQL) 迁移指南

## 迁移完成 ✅

项目已成功从 `better-sqlite3` 迁移到 Turso (LibSQL)，可以在 Vercel 等无服务器环境中部署。

## 主要变更

### 1. 依赖更新
- ❌ 移除：`better-sqlite3`, `@types/better-sqlite3`
- ✅ 新增：`@libsql/client`

### 2. 数据库客户端 (`server/utils/db.ts`)
- 使用 `createClient()` 创建 Turso 客户端
- 从环境变量读取 `TURSO_DATABASE_URL` 和 `TURSO_AUTH_TOKEN`
- 所有数据库操作改为异步

### 3. API 文件重构
所有 API 文件已从同步操作改为异步操作：
- `server/api/vote.post.ts`
- `server/api/votes.get.ts`
- `server/api/admin/polls/index.ts`
- `server/api/admin/polls/[id].ts`

## 环境变量配置

在 `.env` 文件或 Vercel 环境变量中设置：

```env
TURSO_DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your-auth-token
```

### 获取 Turso 凭证

1. 访问 [Turso 官网](https://turso.tech/)
2. 创建账户并创建数据库
3. 在数据库设置中获取：
   - Database URL (格式：`libsql://xxx.turso.io`)
   - Auth Token

## 本地开发设置

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

创建 `.env` 文件：

```env
TURSO_DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your-auth-token
ADMIN_USERNAME=your-admin-username
ADMIN_PASSWORD=your-admin-password
```

### 3. 运行开发服务器

```bash
pnpm dev
```

## Vercel 部署

### 1. 在 Vercel 中设置环境变量

在 Vercel 项目设置中添加：
- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`

### 2. 部署

```bash
vercel deploy
```

## API 变更说明

### 查询操作
**之前 (better-sqlite3):**
```typescript
const result = db.prepare('SELECT * FROM polls WHERE id = ?').get(id)
```

**现在 (LibSQL):**
```typescript
const result = await db.execute({
  sql: 'SELECT * FROM polls WHERE id = ?',
  args: [id]
})
const row = result.rows[0]
```

### 批量查询
**之前:**
```typescript
const rows = db.prepare('SELECT * FROM polls').all()
```

**现在:**
```typescript
const result = await db.execute({
  sql: 'SELECT * FROM polls',
  args: []
})
const rows = result.rows
```

### 插入操作
**之前:**
```typescript
const result = db.prepare('INSERT INTO polls (title) VALUES (?)').run(title)
const id = result.lastInsertRowid
```

**现在:**
```typescript
const result = await db.execute({
  sql: 'INSERT INTO polls (title) VALUES (?)',
  args: [title]
})
const id = Number(result.lastInsertRowid) // 注意：需要转换为 number
```

### 事务操作
**之前:**
```typescript
const transaction = db.transaction(() => {
  db.prepare('INSERT INTO ...').run(...)
  db.prepare('UPDATE ...').run(...)
})
transaction()
```

**现在:**
```typescript
await db.transaction(async (tx) => {
  await tx.execute({
    sql: 'INSERT INTO ...',
    args: [...]
  })
  await tx.execute({
    sql: 'UPDATE ...',
    args: [...]
  })
})
```

## 注意事项

1. **异步操作**：所有数据库操作现在都是异步的，需要使用 `await`
2. **类型转换**：`lastInsertRowid` 是 `bigint`，需要转换为 `number`
3. **结果访问**：查询结果通过 `result.rows` 访问，每个 row 需要通过属性名访问
4. **事务**：事务回调函数必须是 `async`，所有操作都需要 `await`

## 测试清单

- [ ] 本地开发服务器可以正常启动
- [ ] 可以创建投票
- [ ] 可以编辑投票
- [ ] 可以删除投票
- [ ] 可以投票
- [ ] 投票统计正确显示
- [ ] IP 限制正常工作
- [ ] Cookie (VID) 限制正常工作

## 故障排除

### 错误：`TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must be set`
- 检查环境变量是否正确设置
- 确保 `.env` 文件在项目根目录

### 错误：连接超时
- 检查网络连接
- 确认 Turso 数据库 URL 和 Token 正确
- 检查防火墙设置

### 错误：表不存在
- 数据库会自动初始化表结构
- 如果表不存在，检查初始化 SQL 是否正确执行
- 查看控制台日志中的错误信息

