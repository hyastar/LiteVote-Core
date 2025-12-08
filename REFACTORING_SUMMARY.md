# 数据库重构总结

## ✅ 重构完成

项目已成功重构，将数据库初始化逻辑从 `useDb()` 中分离，并使用 Nitro 插件在服务器启动时自动初始化。

## 主要变更

### 1. `server/utils/db.ts`
- ✅ 移除了所有表结构初始化代码
- ✅ `useDb()` 现在只负责创建和返回数据库客户端实例
- ✅ 新增 `initDb()` 导出函数，包含所有初始化逻辑

### 2. `server/plugins/init-db.ts` (新建)
- ✅ 创建了 Nitro 插件
- ✅ 在服务器启动时自动调用 `initDb()`
- ✅ 包含错误处理，不会阻止服务器启动

### 3. API 文件验证
所有 API 文件已正确重构为异步操作：

- ✅ `server/api/vote.post.ts` - 使用 `await db.execute()` 和 `await db.transaction()`
- ✅ `server/api/votes.get.ts` - 使用 `await db.execute()`
- ✅ `server/api/admin/polls/index.ts` - 使用 `await db.execute()` 和 `await db.transaction()`
- ✅ `server/api/admin/polls/[id].ts` - 使用 `await db.execute()` 和 `await db.transaction()`

## 代码模式对比

### 之前 (better-sqlite3 - 同步)
```typescript
const db = useDb()
const result = db.prepare('SELECT * FROM polls WHERE id = ?').get(id)
const rows = db.prepare('SELECT * FROM polls').all()
db.prepare('INSERT INTO polls (title) VALUES (?)').run(title)
```

### 现在 (LibSQL - 异步)
```typescript
const db = await useDb()
const result = await db.execute({ sql: 'SELECT * FROM polls WHERE id = ?', args: [id] })
const row = result.rows[0]
const rowsResult = await db.execute({ sql: 'SELECT * FROM polls', args: [] })
const rows = rowsResult.rows
await db.execute({ sql: 'INSERT INTO polls (title) VALUES (?)', args: [title] })
```

### 事务对比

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
  await tx.execute({ sql: 'INSERT INTO ...', args: [...] })
  await tx.execute({ sql: 'UPDATE ...', args: [...] })
})
```

## 文件结构

```
server/
├── api/
│   ├── admin/
│   │   └── polls/
│   │       ├── [id].ts      ✅ 已重构
│   │       └── index.ts      ✅ 已重构
│   ├── auth.post.ts         (不使用数据库)
│   ├── vote.post.ts         ✅ 已重构
│   └── votes.get.ts         ✅ 已重构
├── plugins/
│   └── init-db.ts           ✅ 新建 - Nitro 插件
└── utils/
    └── db.ts                 ✅ 已重构 - 分离初始化逻辑
```

## 验证清单

- [x] 所有 `db.prepare()` 调用已移除
- [x] 所有 `.run()`, `.get()`, `.all()` 调用已替换为 `await db.execute()`
- [x] 所有事务已改为异步 `await db.transaction(async (tx) => ...)`
- [x] `useDb()` 不再包含初始化逻辑
- [x] `initDb()` 函数已导出
- [x] Nitro 插件已创建并正确配置
- [x] 所有文件通过 lint 检查

## 下一步

1. **安装依赖**：
   ```bash
   pnpm install
   ```

2. **配置环境变量**：
   在 `.env` 文件中设置：
   ```env
   TURSO_DATABASE_URL=libsql://your-database.turso.io
   TURSO_AUTH_TOKEN=your-auth-token
   ADMIN_USERNAME=your-admin-username
   ADMIN_PASSWORD=your-admin-password
   ```

3. **测试运行**：
   ```bash
   pnpm dev
   ```
   
   启动时应该看到：
   ```
   🔧 [INIT-DB] 开始初始化数据库...
   ✅ 默认投票数据已创建 (如果表为空)
   ✅ 数据库初始化完成
   ✅ [INIT-DB] 数据库初始化成功
   ```

4. **部署到 Vercel**：
   - 在 Vercel 项目设置中添加环境变量
   - 部署项目

## 注意事项

- ✅ 数据库初始化在服务器启动时自动执行
- ✅ 如果初始化失败，服务器仍会启动（错误已捕获）
- ✅ 所有数据库操作都是异步的，必须使用 `await`
- ✅ `lastInsertRowid` 是 `bigint`，需要转换为 `number`
- ✅ 查询结果通过 `result.rows` 访问

