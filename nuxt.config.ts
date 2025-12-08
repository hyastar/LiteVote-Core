// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // 切换为客户端渲染模式 (SPA)
  ssr: false,

  compatibilityDate: '2024-11-01',
  future: {
    compatibilityVersion: 4
  },
  devtools: { enabled: true },
  modules: ['@nuxt/icon'],
  
  // 禁用实验性 appManifest 功能，解决 404 错误
  experimental: {
    appManifest: false
  },
  css: ['~/assets/css/fonts.css', '~/assets/css/main.css'],
  icon: {
    provider: 'server',
    serverBundle: {
      collections: ['heroicons', 'material-symbols']
    }
    // 在 SPA 模式下，客户端会自动处理图标加载
  },
  
  // Nuxt 4 优化配置 - 解决 504 Outdated Optimize Dep 错误
  vite: {
    optimizeDeps: {
      // 移除 @iconify/vue，因为 @nuxt/icon 已经处理了
      include: ['@nuxt/icon'],
      force: true // 强制重新优化依赖
    },
    server: {
      fs: {
        allow: ['..']
      }
    }
  },
  fonts: {
    provider: 'local',
    google: {
      download: false
    },
    defaults: {
      weights: [400, 700],
      styles: ['normal', 'italic']
    }
  },
  build: {
    transpile: ['vue-echarts', 'resize-detector']
  },
  
  // 运行时配置 - 仅服务端可访问
  // 必须通过环境变量配置，不提供默认值以保证安全性
  runtimeConfig: {
    adminUsername: process.env.ADMIN_USERNAME,
    adminPassword: process.env.ADMIN_PASSWORD
    // 注意：这些配置不会暴露到客户端，保证安全性
    // 请通过 .env 文件或环境变量设置 ADMIN_USERNAME 和 ADMIN_PASSWORD
  }
})
