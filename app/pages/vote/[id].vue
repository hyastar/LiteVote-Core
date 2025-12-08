<template>
  <div class="vote-page">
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
          {{ pollInfo?.title || '投票系统' }}
        </h1>
        <p class="page-subtitle">{{ pollInfo?.description || '请选择您喜欢的选项 📊' }}</p>
        <NuxtLink to="/" class="back-link">
          <Icon name="heroicons:arrow-left" class="link-icon" />
          返回投票大厅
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

      <!-- Main Content -->
      <div v-else-if="data?.items && data.items.length > 0" class="vote-container">
        <!-- Chart Section - 白色背景 -->
        <div class="chart-section">
          <h2 class="section-title">
            <Icon name="heroicons:chart-bar" class="section-icon" />
            投票统计
          </h2>
          <div class="chart-wrapper">
            <ClientOnly>
              <v-chart 
                class="chart" 
                :option="chartOption" 
                autoresize
              />
              <template #fallback>
                <div class="chart-fallback">
                  <Icon name="heroicons:arrow-path" class="loading-icon" />
                  <p>加载图表中...</p>
                </div>
              </template>
            </ClientOnly>
          </div>
        </div>

        <!-- Vote Options Section -->
        <div class="vote-options-section">
          <h2 class="section-title">
            <Icon name="heroicons:hand-thumb-up" class="section-icon" />
            投票选项
          </h2>
          <div class="vote-options-list">
            <div
              v-for="(item, index) in data.items"
              :key="item.id"
              class="vote-option-item"
            >
              <!-- 排名徽章 -->
              <div 
                class="rank-badge"
                :class="{
                  'rank-gold': index === 0,
                  'rank-silver': index === 1,
                  'rank-bronze': index === 2
                }"
              >
                {{ index + 1 }}
              </div>

              <!-- 选项信息 -->
              <div class="option-info">
                <span class="option-label">{{ item.label }}</span>
                <div class="option-stats">
                  <span class="option-count">{{ item.count }} 票</span>
                  <span class="option-percentage">({{ getPercentage(item.count) }}%)</span>
                </div>
              </div>

              <!-- 进度条 -->
              <div class="progress-bar">
                <div 
                  class="progress-fill"
                  :style="{ 
                    width: getPercentage(item.count) + '%',
                    background: item.color || 'linear-gradient(90deg, #3b82f6 0%, #8b5cf6 100%)'
                  }"
                ></div>
              </div>

              <!-- 投票按钮 -->
              <button
                class="vote-button"
                @click="handleVote(item.id)"
              >
                <Icon name="heroicons:hand-thumb-up" class="button-icon" />
                投票
              </button>
            </div>
          </div>

          <!-- Footer Stats -->
          <div class="vote-footer">
            <div class="footer-stat">
              <Icon name="heroicons:users" class="stat-icon" />
              <span>总票数: <strong>{{ totalVotes }}</strong></span>
            </div>
            <NuxtLink
              to="/admin"
              class="admin-link"
            >
              <Icon name="heroicons:cog-6-tooth" class="link-icon" />
              管理员入口
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else class="empty-state">
        <Icon name="heroicons:inbox" class="empty-icon" />
        <p>暂无投票项目</p>
      </div>
    </div>

    <!-- Toast Notifications -->
    <Teleport to="body">
      <div class="toast-container">
        <Toast
          v-for="toast in toasts"
          :key="toast.id"
          :title="toast.title"
          :description="toast.description"
          :type="toast.type"
          :icon="toast.icon"
          :duration="toast.duration"
          @close="() => removeToast(toast.id)"
        />
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, watch, provide } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart, BarChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, LegendComponent, GridComponent } from 'echarts/components'
import VChart, { THEME_KEY } from 'vue-echarts'
import Toast from '~/components/ui/Toast.vue'

// 类型定义
interface VoteItem {
  id: number
  label: string
  count: number
  color?: string
}

interface VotesResponse {
  items: VoteItem[]
}

// 注册 ECharts 组件
use([
  CanvasRenderer, 
  PieChart, 
  BarChart,
  TitleComponent, 
  TooltipComponent, 
  LegendComponent,
  GridComponent
])

// 使用自定义主题
provide(THEME_KEY, 'dark')

// 获取路由参数
const route = useRoute()
const pollId = computed(() => {
  const id = route.params.id
  return id ? parseInt(id as string) : null
})

// 获取投票数据
const { data, refresh, pending, error } = await useFetch<VotesResponse>('/api/votes', {
  query: computed(() => ({ poll_id: pollId.value }))
})

// 获取投票主题信息
const { data: pollInfo } = await useFetch(computed(() => `/api/admin/polls/${pollId.value}`)).catch(() => {
  // 如果获取失败，返回 null
  return { data: ref(null) }
})

const { toasts, add: addToast, remove: removeToast } = useToast()

const totalVotes = computed(() => data.value?.items?.reduce((sum, item) => sum + item.count, 0) || 0)

const getPercentage = (count: number) => {
  if (!totalVotes.value) return 0
  return Math.round((count / totalVotes.value) * 100)
}

// ECharts 配置 - 根据投票类型动态生成
const chartOption = computed(() => {
  if (!data.value?.items?.length) {
    return {
      title: {
        text: '暂无数据',
        left: 'center',
        top: 'center',
        textStyle: { color: '#333', fontSize: 18 }
      }
    }
  }

  const chartType = pollInfo.value?.chart_type || 'pie'
  const pollTitle = pollInfo.value?.title || '投票统计'

  // 准备数据，使用自定义颜色
  const chartData = data.value.items.map(item => ({
    value: item.count,
    name: item.label,
    itemStyle: { color: item.color }
  }))

  // 饼图配置
  if (chartType === 'pie') {
    return {
      backgroundColor: '#ffffff',
      title: {
        text: pollTitle,
        left: 'center',
        top: 20,
        textStyle: {
          color: '#333',
          fontSize: 18,
          fontWeight: 'bold'
        }
      },
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        borderColor: 'rgba(255, 255, 255, 0.3)',
        textStyle: { color: '#fff' },
        formatter: '{b}: {c} 票 ({d}%)'
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        top: 'middle',
        textStyle: { color: '#333' },
        itemGap: 15
      },
      series: [
        {
          name: '投票统计',
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['60%', '55%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: true,
            color: '#333',
            formatter: '{b}\n{d}%'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold'
            },
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          },
          data: chartData
        }
      ]
    }
  }

  // 柱状图配置
  if (chartType === 'bar') {
    return {
      backgroundColor: '#ffffff',
      title: {
        text: pollTitle,
        left: 'center',
        top: 20,
        textStyle: {
          color: '#333',
          fontSize: 18,
          fontWeight: 'bold'
        }
      },
      tooltip: {
        trigger: 'axis',
        formatter: '{b}: {c} 票'
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: data.value.items.map(item => item.label),
        axisLabel: {
          color: '#333'
        }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: '#333'
        }
      },
      series: [
        {
          name: '票数',
          type: 'bar',
          data: chartData.map(item => ({
            value: item.value,
            itemStyle: { color: item.itemStyle?.color }
          })),
          label: {
            show: true,
            position: 'top',
            formatter: '{c} 票'
          }
        }
      ]
    }
  }

  // 折线图配置
  if (chartType === 'line') {
    return {
      backgroundColor: '#ffffff',
      title: {
        text: pollTitle,
        left: 'center',
        top: 20,
        textStyle: {
          color: '#333',
          fontSize: 18,
          fontWeight: 'bold'
        }
      },
      tooltip: {
        trigger: 'axis',
        formatter: '{b}: {c} 票'
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: data.value.items.map(item => item.label),
        axisLabel: {
          color: '#333'
        }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: '#333'
        }
      },
      series: [
        {
          name: '票数',
          type: 'line',
          data: chartData.map(item => item.value),
          smooth: true,
          itemStyle: {
            color: chartData[0]?.itemStyle?.color || '#3b82f6'
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: chartData[0]?.itemStyle?.color || '#3b82f6' },
                { offset: 1, color: 'rgba(59, 130, 246, 0.1)' }
              ]
            }
          },
          label: {
            show: true,
            position: 'top',
            formatter: '{c} 票'
          }
        }
      ]
    }
  }

  // 默认返回饼图
  return {}
})

// 监听数据变化，自动刷新图表
watch(() => data.value, () => {
  // 图表会自动响应式更新
}, { deep: true })

const handleVote = async (optionId: number) => {
  try {
    await $fetch('/api/vote', { 
      method: 'POST', 
      body: { 
        poll_id: pollId.value,
        option_id: optionId
      } 
    })
    addToast({
      title: '投票成功！',
      description: '感谢您的参与',
      icon: 'heroicons:check-circle',
      type: 'success'
    })
    refresh()
  } catch (e: any) {
    addToast({
      title: '投票失败',
      description: e.data?.message || '请稍后重试',
      icon: 'heroicons:x-circle',
      type: 'error'
    })
  }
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
.vote-page {
  min-height: 100vh;
  position: relative;
}

/* ============================================
   Page Header
   ============================================ */
.page-header {
  text-align: center;
  margin-bottom: 2rem;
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

.back-link {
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

.back-link:hover {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  transform: translateY(-1px);
}

.link-icon {
  width: 1rem;
  height: 1rem;
}

/* ============================================
   Vote Container
   ============================================ */
.vote-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem 2rem;
}

/* ============================================
   Chart Section - 白色背景
   ============================================ */
.chart-section {
  background: white;
  border-radius: 1rem;
  border: 1px solid rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
  margin-bottom: 2rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
}

.section-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 1.5rem 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
}

.section-icon {
  width: 1.5rem;
  height: 1.5rem;
  color: #3b82f6;
}

.chart-wrapper {
  width: 100%;
  height: 400px;
  position: relative;
  background: white;
  border-radius: 0.5rem;
}

.chart {
  width: 100% !important;
  height: 100% !important;
}

.chart-fallback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 1rem;
  color: #6b7280;
}

/* ============================================
   Vote Options Section
   ============================================ */
.vote-options-section {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.3);
  padding: 2rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
}

.vote-options-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 2rem;
}

.vote-option-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  transition: all 0.3s ease;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
}

.vote-option-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  border-color: #3b82f6;
}

.rank-badge {
  flex-shrink: 0;
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 1.25rem;
  color: white;
  background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.rank-badge.rank-gold {
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
}

.rank-badge.rank-silver {
  background: linear-gradient(135deg, #9ca3af 0%, #6b7280 100%);
}

.rank-badge.rank-bronze {
  background: linear-gradient(135deg, #fb923c 0%, #f97316 100%);
}

.option-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.option-label {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
}

.option-stats {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.875rem;
}

.option-count {
  color: #3b82f6;
  font-weight: 600;
}

.option-percentage {
  color: #6b7280;
  background: #f3f4f6;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
}

.progress-bar {
  flex: 1;
  height: 8px;
  background: #e5e7eb;
  border-radius: 9999px;
  overflow: hidden;
  max-width: 200px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #3b82f6 0%, #8b5cf6 100%);
  border-radius: 9999px;
  transition: width 0.5s ease;
}

.vote-button {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
  color: white;
  border: none;
  border-radius: var(--radius-md);
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
  transition: all var(--transition-base);
  font-family: inherit;
}

.vote-button:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 8px rgba(59, 130, 246, 0.4);
}

.vote-button:active {
  transform: scale(1.02);
}

.button-icon {
  width: 1.25rem;
  height: 1.25rem;
  margin-right: 0.5rem;
}

/* ============================================
   Vote Footer
   ============================================ */
.vote-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 1.5rem;
  border-top: 1px solid #e5e7eb;
  margin-top: 1.5rem;
}

.footer-stat {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #4b5563;
  font-size: 0.875rem;
  
  strong {
    color: #1f2937;
    font-weight: 600;
  }
}

.stat-icon {
  width: 1.25rem;
  height: 1.25rem;
  color: #3b82f6;
}

.admin-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  text-decoration: none;
  color: #4b5563;
  font-size: 0.875rem;
  transition: all 0.2s;
}

.admin-link:hover {
  background: #3b82f6;
  color: white;
  border-color: #3b82f6;
  transform: translateY(-1px);
}

.link-icon {
  width: 1rem;
  height: 1rem;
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
  .vote-container {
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
  
  .chart-section,
  .vote-options-section {
    padding: 1rem;
  }
  
  .chart-wrapper {
    height: 300px;
  }
  
  .vote-option-item {
    flex-wrap: wrap;
    padding: 1rem;
  }
  
  .progress-bar {
    width: 100%;
    max-width: 100%;
    order: 3;
  }
  
  .vote-button {
    width: 100%;
    order: 4;
  }
  
  .vote-footer {
    flex-direction: column;
    gap: 1rem;
    align-items: stretch;
  }
  
  .admin-link {
    justify-content: center;
  }
}

/* ============================================
   Toast Container
   ============================================ */
.toast-container {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 10000;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  pointer-events: none;
}

.toast-container > * {
  pointer-events: auto;
}
</style>

