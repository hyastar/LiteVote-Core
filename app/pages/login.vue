<template>
  <main class="login-page">
    <div class="card">
      <div class="card-inner">
        <p class="title">Login</p>
        <form class="form" @submit.prevent="handleLogin">
          <input
            v-model="username"
            type="text"
            class="input"
            placeholder="账号"
            autocomplete="username"
            required
          />
          <input
            v-model="password"
            type="password"
            class="input"
            placeholder="密码"
            autocomplete="current-password"
            required
          />
          <button type="submit" class="submit" :disabled="loading || !username || !password">
            {{ loading ? '登录中...' : 'GO' }}
          </button>
        </form>
        <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
definePageMeta({ ssr: false })

const username = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

const handleLogin = async () => {
  console.log('🚀 [LOGIN] 开始登录流程')
  console.log('📝 [LOGIN] 用户名:', username.value)
  console.log('📝 [LOGIN] 密码长度:', password.value.length)
  
  if (loading.value) {
    console.log('⚠️ [LOGIN] 已在登录中，忽略重复请求')
    return
  }
  
  if (!username.value || !password.value) {
    console.log('❌ [LOGIN] 用户名或密码为空')
    errorMessage.value = '请输入用户名和密码'
    return
  }

  const requestBody = {
    username: username.value,
    password: password.value
  }
  
  console.log('📤 [LOGIN] 准备发送请求:', JSON.stringify(requestBody, null, 2))
  
  errorMessage.value = ''
  loading.value = true
  
  try {
    console.log('🌐 [LOGIN] 调用 /api/auth...')
    const response = await $fetch('/api/auth', {
      method: 'POST',
      body: requestBody
    })

    console.log('✅ [LOGIN] 服务器响应:', JSON.stringify(response, null, 2))

    if (response?.success) {
      console.log('🎉 [LOGIN] 登录成功！')
      console.log('🍪 [LOGIN] 检查 Cookie...')
      
      // 检查 Cookie 是否设置
      const cookies = document.cookie
      console.log('🍪 [LOGIN] 当前所有 Cookie:', cookies)
      
      const authToken = document.cookie
        .split('; ')
        .find(row => row.startsWith('auth_token='))
      console.log('🍪 [LOGIN] auth_token Cookie:', authToken)
      
      console.log('🔄 [LOGIN] 准备跳转到 /admin')
      
      // 延迟一下确保 Cookie 设置完成
      setTimeout(() => {
        console.log('➡️ [LOGIN] 执行跳转...')
        window.location.href = '/admin'
      }, 100)
    } else {
      console.log('❌ [LOGIN] 登录失败 - success 为 false')
      console.log('📄 [LOGIN] 完整响应:', response)
      errorMessage.value = '登录失败，请检查账号密码'
    }
  } catch (err: any) {
    console.error('💥 [LOGIN] 捕获到错误:', err)
    console.error('💥 [LOGIN] 错误类型:', typeof err)
    console.error('💥 [LOGIN] 错误详情:', JSON.stringify(err, null, 2))
    console.error('💥 [LOGIN] statusCode:', err.statusCode)
    console.error('💥 [LOGIN] data:', err.data)
    console.error('💥 [LOGIN] message:', err.message)
    
    if (err.statusCode === 500) {
      errorMessage.value = err.data?.statusMessage || err.data?.message || err.message || '服务器错误：请检查环境变量配置'
    } else if (err.statusCode === 401) {
      errorMessage.value = err.data?.message || err.data?.statusMessage || '用户名或密码错误'
    } else {
      errorMessage.value = err.data?.message || err.data?.statusMessage || err.message || '登录失败，请重试'
    }
    
    console.log('📝 [LOGIN] 设置错误消息:', errorMessage.value)
  } finally {
    loading.value = false
    console.log('🏁 [LOGIN] 登录流程结束')
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 60px;
  background-image: linear-gradient(to left, #fd79a8, #a29bfe);
}

.card {
  background-color: #fff;
  width: 350px;
  height: 450px;
  position: relative;
  display: flex;
  border-radius: 10px;
  justify-content: center;
  align-items: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.1);
}

.card-inner {
  width: 300px;
  height: 400px;
  overflow: hidden;
}

.title {
  font-weight: 900;
  font-size: 40px;
  margin: 60px 0;
  text-align: center;
  letter-spacing: 5px;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.input {
  width: 100%;
  margin-bottom: 10px;
  outline: none;
  border: 0;
  padding: 10px;
  border-bottom: 2px solid rgb(60, 60, 70);
  font-weight: 900;
  font-size: 16px;
  background: transparent;
}

.input::placeholder {
  color: #8c8c9a;
}

.submit {
  text-align: center;
  height: 48px;
  padding: 12px;
  font-weight: 900;
  font-size: 20px;
  border-radius: 10px;
  background-image: linear-gradient(to left, #fd79a8, #a29bfe);
  color: white;
  cursor: pointer;
  border: none;
  transition: transform 120ms ease, box-shadow 120ms ease;
  margin-top: 20px;
}

.submit:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.submit:not(:disabled):hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.12);
}

.error-text {
  color: #ef4444;
  font-size: 14px;
  text-align: center;
  margin-top: 12px;
  min-height: 20px;
}
</style>
