<template>
  <div class="polls-hall">
    <!-- 背景图片层 -->
    <div 
      class="bg-layer"
      style="background-image: url('/Shiki-Ryougi.png'); background-size: cover; background-position: center; background-repeat: no-repeat;"
    >
      <!-- 背景遮罩层，增强可读性 -->
      <div class="bg-overlay"></div>
    </div>

    <!-- 内容层 -->
    <div class="content-layer">
      <!-- Page Header -->
      <div class="page-header">
        <h1 class="page-title">
          <Icon name="heroicons:check-circle" class="title-icon" />
          LiteVote 投票大厅
        </h1>
        <p class="page-subtitle">选择您感兴趣的投票项目参与投票 📊</p>
        <NuxtLink
          to="/admin"
          class="admin-link"
        >
          <Icon name="heroicons:cog-6-tooth" class="link-icon" />
          管理员入口
        </NuxtLink>
      </div>

      <!-- Loading State -->
      <div v-if="pending" class="loading-state">
        <Icon name="heroicons:arrow-path" class="loading-icon" />
        <p>加载中...</p>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="error-state">
        <Icon name="heroicons:exclamation-triangle" class="error-icon" />
        <p>{{ error }}</p>
      </div>

      <!-- Polls Grid -->
      <div v-else-if="polls && polls.length > 0" class="polls-container">
        <div class="polls-grid">
          <NuxtLink
            v-for="poll in polls"
            :key="poll.id"
            :to="`/vote/${poll.id}`"
            class="poll-card"
          >
            <div class="card-header">
              <div class="chart-type-icon">
                <Icon 
                  :name="getChartIcon(poll.chart_type)" 
                  class="icon"
                />
              </div>
              <h3 class="card-title">{{ poll.title }}</h3>
            </div>
            <p class="card-description">{{ poll.description || '暂无描述' }}</p>
            <div class="card-footer">
              <span class="chart-type-badge" :class="`badge-${poll.chart_type}`">
                {{ getChartTypeName(poll.chart_type) }}
              </span>
              <span class="options-count">
                <Icon name="heroicons:list-bullet" class="icon-sm" />
                {{ poll.options?.length || 0 }} 个选项
              </span>
            </div>
          </NuxtLink>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else class="empty-state">
        <Icon name="heroicons:inbox" class="empty-icon" />
        <p>暂无进行中的投票项目</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Poll {
  id: number
  title: string
  description: string
  chart_type: string
  status: string
  ip_vote_limit: number
  created_at: string
  updated_at: string
  options?: Array<{
    id: number
    label: string
    count: number
  }>
}

// 获取投票列表
const { data: polls, pending, error } = await useFetch<Poll[]>('/api/polls')

function getChartTypeName(type: string) {
  const names: Record<string, string> = { 
    pie: '饼图', 
    bar: '柱状图', 
    line: '折线图' 
  }
  return names[type] || type
}

function getChartIcon(type: string) {
  const icons: Record<string, string> = { 
    pie: 'heroicons:chart-pie', 
    bar: 'heroicons:chart-bar', 
    line: 'heroicons:chart-bar-square' 
  }
  return icons[type] || 'heroicons:chart-pie'
}
</script>

<style scoped>
/* ============================================
   Background Layer
   ============================================ */
.bg-layer {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  z-index: 0 !important;
  background-size: cover !important;
  background-position: center !important;
  background-repeat: no-repeat !important;
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom right, rgba(0, 0, 0, 0.6), rgba(88, 28, 135, 0.5), rgba(30, 58, 138, 0.6));
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

.content-layer {
  position: relative;
  z-index: 10;
  min-height: 100vh;
}

/* ============================================
   Page Container
   ============================================ */
.polls-hall {
  min-height: 100vh;
  position: relative;
}

/* ============================================
   Page Header
   ============================================ */
.page-header {
  text-align: center;
  margin-bottom: 3rem;
  padding: 2rem 1rem;
}

.page-title {
  font-size: 2.5rem;
  font-weight: 600;
  color: white;
  margin-bottom: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
}

.title-icon {
  width: 2.5rem;
  height: 2.5rem;
  color: #60a5fa;
}

.page-subtitle {
  font-size: 1.125rem;
  color: rgba(255, 255, 255, 0.9);
  margin: 0 0 1rem 0;
  text-shadow: 0 1px 5px rgba(0, 0, 0, 0.3);
}

.admin-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 0.5rem;
  text-decoration: none;
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.875rem;
  transition: all 0.2s;
  margin-top: 1rem;
}

.admin-link:hover {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  transform: translateY(-1px);
}

.link-icon {
  width: 1rem;
  height: 1rem;
}

/* ============================================
   Polls Container
   ============================================ */
.polls-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 1rem 2rem;
}

.polls-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1.5rem;
}

/* ============================================
   Poll Card
   ============================================ */
.poll-card {
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 1rem;
  padding: 1.5rem;
  text-decoration: none;
  color: inherit;
  transition: all 0.3s ease;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  min-height: 200px;
}

.poll-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  border-color: rgba(59, 130, 246, 0.5);
}

.card-header {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 1rem;
}

.chart-type-icon {
  flex-shrink: 0;
  width: 3rem;
  height: 3rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
  border-radius: 0.75rem;
  color: white;
}

.icon {
  width: 1.5rem;
  height: 1.5rem;
}

.card-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
  flex: 1;
  line-height: 1.4;
}

.card-description {
  font-size: 0.875rem;
  color: #6b7280;
  margin: 0 0 1rem 0;
  line-height: 1.5;
  flex: 1;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #e5e7eb;
  margin-top: auto;
}

.chart-type-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 500;
  color: white;
}

.badge-pie {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
}

.badge-bar {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
}

.badge-line {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
}

.options-count {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.75rem;
  color: #6b7280;
}

.icon-sm {
  width: 0.875rem;
  height: 0.875rem;
}

/* ============================================
   Loading & Error States
   ============================================ */
.loading-state,
.error-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 2rem;
  gap: 1rem;
  color: rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  max-width: 600px;
  margin: 2rem auto;
}

.loading-icon {
  width: 3rem;
  height: 3rem;
  color: #60a5fa;
  animation: spin 1s linear infinite;
}

.error-icon,
.empty-icon {
  width: 3rem;
  height: 3rem;
  color: rgba(255, 255, 255, 0.7);
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* ============================================
   Responsive
   ============================================ */
@media (max-width: 768px) {
  .polls-container {
    padding: 0 0.75rem 1.5rem;
  }
  
  .page-title {
    font-size: 2rem;
    flex-direction: column;
    gap: 0.5rem;
  }
  
  .title-icon {
    width: 2rem;
    height: 2rem;
  }
  
  .polls-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
  
  .poll-card {
    padding: 1.25rem;
  }
}
</style>
