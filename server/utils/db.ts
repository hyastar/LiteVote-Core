import { createClient, type Client } from '@libsql/client'

let _db: Client | null = null

/**
 * 获取数据库客户端实例
 * @returns LibSQL Client 实例
 */
export const useDb = async (): Promise<Client> => {
  if (_db) return _db

  const url = process.env.TURSO_DATABASE_URL
  const authToken = process.env.TURSO_AUTH_TOKEN

  if (!url || !authToken) {
    throw new Error('TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must be set in environment variables')
  }

  _db = createClient({
    url,
    authToken
  })

  return _db
}

/**
 * 初始化数据库表结构
 * 创建所有必需的表和索引，如果表为空则插入默认数据
 */
export const initDb = async (): Promise<void> => {
  const db = await useDb()

  // 定义所有需要创建的表和索引
  const initStatements = [
    // 1. polls 表：投票主题
    `CREATE TABLE IF NOT EXISTS polls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      chart_type TEXT DEFAULT 'pie',
      status TEXT DEFAULT 'active',
      ip_vote_limit INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    
    // 2. poll_options 表：投票选项
    `CREATE TABLE IF NOT EXISTS poll_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      poll_id INTEGER NOT NULL,
      label TEXT NOT NULL,
      count INTEGER DEFAULT 0,
      color TEXT,
      display_order INTEGER DEFAULT 0,
      FOREIGN KEY (poll_id) REFERENCES polls(id) ON DELETE CASCADE
    )`,
    
    // 3. votes 表：投票记录（IP限制）
    `CREATE TABLE IF NOT EXISTS votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      poll_id INTEGER NOT NULL,
      option_id INTEGER NOT NULL,
      ip_address TEXT NOT NULL,
      vid TEXT,
      voted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (poll_id) REFERENCES polls(id) ON DELETE CASCADE,
      FOREIGN KEY (option_id) REFERENCES poll_options(id) ON DELETE CASCADE
    )`,
    
    // 创建索引
    `CREATE INDEX IF NOT EXISTS idx_poll_options_poll_id ON poll_options(poll_id)`,
    `CREATE INDEX IF NOT EXISTS idx_votes_poll_id ON votes(poll_id)`,
    `CREATE INDEX IF NOT EXISTS idx_votes_option_id ON votes(option_id)`,
    `CREATE INDEX IF NOT EXISTS idx_votes_ip ON votes(ip_address)`,
    `CREATE INDEX IF NOT EXISTS idx_votes_vid ON votes(vid)`,
    
    // 兼容旧表结构（如果存在）
    `CREATE TABLE IF NOT EXISTS options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      count INTEGER DEFAULT 0
    )`,
    
    `CREATE TABLE IF NOT EXISTS vote_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vid TEXT NOT NULL,
      ip TEXT,
      option_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`
  ]

  // 执行所有初始化语句
  for (const statement of initStatements) {
    try {
      await db.execute({
        sql: statement,
        args: []
      })
    } catch (error) {
      // 忽略已存在的表/索引错误
      const errorMsg = String(error)
      if (!errorMsg.includes('already exists') && !errorMsg.includes('duplicate')) {
        console.warn('Database initialization warning:', error)
      }
    }
  }

  // 如果 polls 表为空，创建默认投票
  const pollCountResult = await db.execute({
    sql: 'SELECT count(*) as count FROM polls',
    args: []
  })
  
  const pollCount = (pollCountResult.rows[0]?.count as number) || 0
  
  if (pollCount === 0) {
    const pollResult = await db.execute({
      sql: 'INSERT INTO polls (title, description, chart_type, status, ip_vote_limit) VALUES (?, ?, ?, ?, ?)',
      args: ['2025 年度前端框架投票', '选出你最喜欢的前端框架', 'pie', 'active', 1]
    })
    
    const pollId = Number(pollResult.lastInsertRowid)
    
    const defaultOptions = [
      ['Vue.js', '#3b82f6', 1],
      ['React', '#8b5cf6', 2],
      ['Svelte', '#ec4899', 3]
    ]
    
    for (const [label, color, order] of defaultOptions) {
      await db.execute({
        sql: 'INSERT INTO poll_options (poll_id, label, count, color, display_order) VALUES (?, ?, ?, ?, ?)',
        args: [pollId, label, 0, color, order]
      })
    }
    
    console.log('✅ 默认投票数据已创建')
  }
  
  console.log('✅ 数据库初始化完成')
}
