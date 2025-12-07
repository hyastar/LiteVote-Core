import { initDb } from '../utils/db'

/**
 * Nitro 插件：在服务器启动时初始化数据库
 * 这个插件会在 Nitro 服务器启动时自动执行
 */
export default defineNitroPlugin(async (nitroApp) => {
  console.log('🔧 [INIT-DB] 开始初始化数据库...')
  
  try {
    await initDb()
    console.log('✅ [INIT-DB] 数据库初始化成功')
  } catch (error) {
    console.error('❌ [INIT-DB] 数据库初始化失败:', error)
    // 不抛出错误，允许服务器继续启动
    // 在实际使用数据库时会再次尝试连接
  }
})

