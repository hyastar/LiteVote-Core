import { getCookie } from 'h3'

export default defineEventHandler((event) => {
  const path = event.path || event.node.req.url || ''
  
  console.log('🛡️ [AUTH MIDDLEWARE] 请求路径:', path)
  
  // 只处理 API 请求，不拦截页面路由
  if (!path.startsWith('/api/')) {
    console.log('⏭️ [AUTH MIDDLEWARE] 非 API 请求，跳过')
    return
  }
  
  const publicPaths = [
    '/api/auth',
    '/api/votes',
    '/api/vote'
  ]

  // 公开接口
  if (publicPaths.some(p => path.startsWith(p))) {
    console.log('✅ [AUTH MIDDLEWARE] 公开接口，允许访问')
    return
  }

  // 需要认证的接口
  const protectedPaths = ['/api/admin']
  const needsAuth = protectedPaths.some(p => path.startsWith(p))

  if (needsAuth) {
    console.log('🔒 [AUTH MIDDLEWARE] 受保护接口，检查认证...')
    const token = getCookie(event, 'auth_token')
    console.log('🍪 [AUTH MIDDLEWARE] auth_token:', token)
    
    if (!token || token !== 'authenticated') {
      console.log('❌ [AUTH MIDDLEWARE] 认证失败，拒绝访问')
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized'
      })
    }
    
    console.log('✅ [AUTH MIDDLEWARE] 认证通过')
  }
})
