<template>
  <div class="admin-page">
    <div class="admin-container">
      <div class="admin-header">
        <h1 class="admin-title">投票管理后台</h1>
        <div class="admin-actions">
          <button class="btn btn-primary" @click="showCreateModal = true">
            创建新投票
          </button>
          <NuxtLink to="/" class="btn btn-secondary">
            返回前台
          </NuxtLink>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="pending" class="loading-state">
        <Icon name="heroicons:arrow-path" class="loading-icon" />
        <span>加载中...</span>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="error-alert">
        <Icon name="heroicons:exclamation-triangle" class="alert-icon" />
        <div class="alert-content">
          <div class="alert-title">加载失败</div>
          <div class="alert-description">{{ error.message || '无法加载投票数据' }}</div>
        </div>
      </div>

      <!-- 投票列表 -->
      <div v-else class="polls-card">
        <div class="card-header">
          <h2 class="card-title">投票列表</h2>
        </div>
        
        <div class="table-wrapper">
          <table class="polls-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>投票标题</th>
                <th>图表类型</th>
                <th>状态</th>
                <th>创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="poll in polls" :key="poll.id">
                <td>{{ poll.id }}</td>
                <td>{{ poll.title }}</td>
                <td>
                  <span :class="['badge', `badge-${getChartTypeColor(poll.chart_type)}`]">
                    {{ getChartTypeName(poll.chart_type) }}
                  </span>
                </td>
                <td>
                  <span :class="['badge', poll.status === 'active' ? 'badge-success' : 'badge-gray']">
                    {{ poll.status === 'active' ? '进行中' : '已结束' }}
                  </span>
                </td>
                <td>{{ formatDate(poll.created_at) }}</td>
                <td>
                  <div class="table-actions">
                    <button class="btn btn-sm btn-secondary" @click="editPoll(poll)">编辑</button>
                    <button class="btn btn-sm btn-danger" @click="deletePoll(poll.id)">删除</button>
                    <NuxtLink :to="`/vote/${poll.id}`" class="btn btn-sm btn-ghost">预览</NuxtLink>
                  </div>
                </td>
              </tr>
              <tr v-if="polls.length === 0">
                <td colspan="6" class="empty-cell">暂无投票数据</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 创建/编辑投票的 Modal -->
      <div v-if="showCreateModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title">{{ editingPoll ? '编辑投票' : '创建新投票' }}</h3>
            <button class="modal-close" @click="closeModal">×</button>
          </div>
          <div class="modal-body">
            <PollEditor 
              :poll="editingPoll" 
              @save="handleSave"
              @cancel="closeModal"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import PollEditor from '~/components/admin/PollEditor.vue'

console.log('📄 [ADMIN PAGE] ========== Admin 页面开始加载 ==========')

// 客户端路由保护（SPA 模式需要）
definePageMeta({
  ssr: false,
  middleware: [
    async () => {
      console.log('🛡️ [ADMIN MIDDLEWARE] 开始检查认证...')
      
      if (process.client) {
        console.log('🌐 [ADMIN MIDDLEWARE] 客户端环境')
        
        const cookies = document.cookie
        console.log('🍪 [ADMIN MIDDLEWARE] 所有 Cookie:', cookies)
        
        const auth = useCookie('auth_token')
        console.log('🍪 [ADMIN MIDDLEWARE] auth_token 值:', auth.value)
        
        if (!auth.value || auth.value !== 'authenticated') {
          console.log('❌ [ADMIN MIDDLEWARE] 未认证，重定向到登录页')
          return navigateTo('/login')
        }
        
        console.log('✅ [ADMIN MIDDLEWARE] 认证通过，允许访问')
      }
    }
  ]
})

console.log('📡 [ADMIN PAGE] 开始请求投票列表...')
const { data: pollsData, pending, error, refresh } = await useFetch('/api/admin/polls')

const polls = computed(() => pollsData.value || [])

const showCreateModal = ref(false)
const editingPoll = ref<any>(null)

function getChartTypeName(type: string) {
  const names: Record<string, string> = { pie: '饼图', bar: '柱状图', line: '折线图' }
  return names[type] || type
}

function getChartTypeColor(type: string) {
  const colors: Record<string, string> = { pie: 'blue', bar: 'green', line: 'purple' }
  return colors[type] || 'gray'
}

function formatDate(dateString: string) {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function editPoll(poll: any) {
  editingPoll.value = poll
  showCreateModal.value = true
}

function closeModal() {
  showCreateModal.value = false
  editingPoll.value = null
}

async function deletePoll(id: number) {
  if (confirm('确定要删除这个投票吗？删除后将无法恢复！')) {
    try {
      await $fetch(`/api/admin/polls/${id}`, { method: 'DELETE' })
      refresh()
    } catch (error: any) {
      alert(error.data?.message || '删除失败')
    }
  }
}

async function handleSave() {
  closeModal()
  refresh()
}

console.log('📄 [ADMIN PAGE] ========== Admin 页面加载完成 ==========')
</script>

<style scoped>
.admin-page {
  min-height: 100vh;
  background: var(--gray-50);
  padding: var(--spacing-xl) 0;
}

.admin-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 var(--spacing-md);
}

.admin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-xl);
  flex-wrap: wrap;
  gap: var(--spacing-md);
}

.admin-title {
  font-size: 2rem;
  font-weight: 600;
  color: var(--gray-900);
  margin: 0;
}

.admin-actions {
  display: flex;
  gap: var(--spacing-sm);
  flex-wrap: wrap;
}

/* ============================================
   Loading & Error States
   ============================================ */
.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-2xl);
  color: var(--gray-600);
}

.loading-icon {
  width: 2rem;
  height: 2rem;
  color: var(--primary-color);
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.error-alert {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-left: 4px solid var(--error-color);
  border-radius: var(--radius-md);
  margin-bottom: var(--spacing-lg);
}

.alert-icon {
  width: 1.5rem;
  height: 1.5rem;
  color: var(--error-color);
  flex-shrink: 0;
  margin-top: 0.125rem;
}

.alert-content {
  flex: 1;
}

.alert-title {
  font-weight: 600;
  font-size: 1rem;
  color: var(--gray-900);
  margin-bottom: 0.25rem;
}

.alert-description {
  font-size: 0.875rem;
  color: var(--gray-600);
}

/* ============================================
   Card Styles
   ============================================ */
.polls-card {
  background: white;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.card-header {
  padding: var(--spacing-lg);
  border-bottom: 1px solid var(--gray-200);
}

.card-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--gray-900);
  margin: 0;
}

/* ============================================
   Table Styles
   ============================================ */
.table-wrapper {
  overflow-x: auto;
}

.polls-table {
  width: 100%;
  border-collapse: collapse;
}

.polls-table thead {
  background: var(--gray-50);
}

.polls-table th {
  padding: var(--spacing-md);
  text-align: left;
  font-weight: 600;
  font-size: 0.875rem;
  color: var(--gray-700);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border-bottom: 2px solid var(--gray-200);
}

.polls-table td {
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--gray-200);
  color: var(--gray-700);
}

.polls-table tbody tr {
  transition: background-color var(--transition-base);
}

.polls-table tbody tr:hover {
  background: var(--gray-50);
}

.polls-table tbody tr:last-child td {
  border-bottom: none;
}

.empty-cell {
  text-align: center;
  color: var(--gray-400);
  padding: var(--spacing-xl) !important;
}

.table-actions {
  display: flex;
  gap: var(--spacing-xs);
  flex-wrap: wrap;
}

/* ============================================
   Modal Styles
   ============================================ */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  padding: var(--spacing-md);
  animation: fadeIn var(--transition-base);
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.modal-content {
  background: white;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  animation: slideUp var(--transition-slow);
  overflow: hidden;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-lg);
  border-bottom: 1px solid var(--gray-200);
}

.modal-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--gray-900);
  margin: 0;
}

.modal-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  line-height: 1;
  color: var(--gray-400);
  cursor: pointer;
  padding: 0;
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  transition: all var(--transition-base);
}

.modal-close:hover {
  background: var(--gray-100);
  color: var(--gray-600);
}

.modal-body {
  padding: var(--spacing-lg);
  overflow-y: auto;
  flex: 1;
}

/* ============================================
   Responsive
   ============================================ */
@media (max-width: 768px) {
  .admin-header {
    flex-direction: column;
    align-items: stretch;
  }

  .admin-actions {
    width: 100%;
  }

  .admin-actions .btn {
    flex: 1;
  }

  .polls-table {
    font-size: 0.875rem;
  }

  .polls-table th,
  .polls-table td {
    padding: var(--spacing-sm);
  }

  .table-actions {
    flex-direction: column;
  }

  .table-actions .btn {
    width: 100%;
  }

  .modal-content {
    max-width: 100%;
    max-height: 95vh;
  }
}
</style>
