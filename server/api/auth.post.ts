import { createError, readBody, setCookie } from 'h3'

export default defineEventHandler(async (event) => {
  console.log('🔐 [AUTH API] ========== 开始处理认证请求 ==========')
  console.log('🔐 [AUTH API] 请求方法:', event.method)
  console.log('🔐 [AUTH API] 请求路径:', event.path)
  
  try {
    const body = await readBody<{ username?: string; password?: string }>(event)
    console.log('📥 [AUTH API] 接收到的请求体:', JSON.stringify(body, null, 2))
    
    const config = useRuntimeConfig()
    console.log('⚙️ [AUTH API] 环境变量检查:')
    console.log('  - ADMIN_USERNAME 是否存在:', !!config.adminUsername)
    console.log('  - ADMIN_USERNAME 值:', config.adminUsername)
    console.log('  - ADMIN_PASSWORD 是否存在:', !!config.adminPassword)
    console.log('  - ADMIN_PASSWORD 长度:', config.adminPassword?.length)
    
    if (!config.adminUsername || !config.adminPassword) {
      console.error('❌ [AUTH API] 环境变量未配置！')
      throw createError({
        statusCode: 500,
        statusMessage: '服务器配置错误：管理员账号未设置',
        message: '管理员账号未配置，请设置环境变量 ADMIN_USERNAME 和 ADMIN_PASSWORD'
      })
    }

    console.log('🔍 [AUTH API] 开始验证凭据...')
    console.log('  - 提交的用户名:', body.username)
    console.log('  - 期望的用户名:', config.adminUsername)
    console.log('  - 用户名匹配:', body.username === config.adminUsername)
    console.log('  - 密码匹配:', body.password === config.adminPassword)

    if (body.username === config.adminUsername && body.password === config.adminPassword) {
      console.log('✅ [AUTH API] 凭据验证通过！')
      console.log('🍪 [AUTH API] 设置 Cookie...')
      
      setCookie(event, 'auth_token', 'authenticated', {
        httpOnly: false,  // 改为 false 让客户端可以读取（调试用）
        secure: false,    // 开发环境改为 false
        maxAge: 60 * 60 * 24, // 24小时
        path: '/',
        sameSite: 'lax'
      })
      
      console.log('🍪 [AUTH API] Cookie 设置完成')
      console.log('📤 [AUTH API] 返回成功响应')
      
      return { success: true }
    } else {
      console.log('❌ [AUTH API] 凭据验证失败')
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized',
        message: '账号或密码错误'
      })
    }
  } catch (error: any) {
    console.error('💥 [AUTH API] 发生错误:', error)
    console.error('💥 [AUTH API] 错误堆栈:', error.stack)
    throw error
  } finally {
    console.log('🔐 [AUTH API] ========== 认证请求处理结束 ==========')
  }
})
