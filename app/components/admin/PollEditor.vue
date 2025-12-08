<template>
  <div class="poll-editor">
    <div class="form-group">
      <label class="form-label">投票标题</label>
      <input
        v-model="form.title"
        type="text"
        class="form-input"
        placeholder="请输入投票标题..."
        autofocus
      />
    </div>

    <div class="form-group">
      <label class="form-label">描述（可选）</label>
      <textarea
        v-model="form.description"
        class="form-textarea"
        placeholder="请输入投票描述..."
        rows="2"
      ></textarea>
    </div>

    <div class="form-grid">
      <div class="form-group">
        <label class="form-label">图表类型</label>
        <select v-model="form.chart_type" class="form-select">
          <option v-for="type in chartTypes" :key="type.value" :value="type.value">
            {{ type.label }}
          </option>
        </select>
      </div>

      <div class="form-group">
        <label class="form-label">状态</label>
        <select v-model="form.status" class="form-select">
          <option v-for="status in statusOptions" :key="status.value" :value="status.value">
            {{ status.label }}
          </option>
        </select>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">单 IP 限制次数</label>
      <input
        v-model.number="form.ip_vote_limit"
        type="number"
        class="form-input"
        placeholder="请输入单 IP 限制次数"
        min="1"
      />
      <p class="form-hint">每个 IP 地址允许投票的最大次数</p>
    </div>

    <div class="form-divider">
      <div class="divider-line"></div>
      <span class="divider-text">投票选项</span>
      <div class="divider-line"></div>
    </div>

    <div class="options-list custom-scrollbar">
      <div
        v-for="(option, index) in form.options"
        :key="index"
        class="option-item"
      >
        <div class="color-picker-wrapper">
          <input
            type="color"
            v-model="option.color"
            class="color-input"
            title="点击修改颜色"
          />
          <div
            class="color-preview"
            :style="{ backgroundColor: option.color }"
          ></div>
        </div>

        <input
          v-model="option.label"
          type="text"
          class="option-input"
          :placeholder="`选项 ${index + 1}`"
        />

        <button
          v-if="form.options.length > 2"
          class="btn-icon btn-danger-icon"
          @click="removeOption(index)"
          title="删除选项"
        >
          <Icon name="heroicons:trash" class="icon-sm" />
        </button>
      </div>
    </div>

    <button class="btn btn-secondary btn-block" @click="addOption">
      <Icon name="heroicons:plus" class="icon-sm" />
      添加选项
    </button>

    <div class="form-actions">
      <button class="btn btn-ghost" @click="$emit('cancel')">取消</button>
      <button class="btn btn-primary" :disabled="saving" @click="save">
        {{ saving ? '保存中...' : '保存' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  poll?: any
}>()

const emit = defineEmits(['save', 'cancel'])

const saving = ref(false)

const chartTypes = [
  { label: '饼图 (Pie)', value: 'pie' },
  { label: '柱状图 (Bar)', value: 'bar' },
  { label: '折线图 (Line)', value: 'line' }
]

const statusOptions = [
  { label: '进行中', value: 'active' },
  { label: '已结束', value: 'closed' }
]

const defaultForm = {
  title: '',
  description: '',
  chart_type: 'pie',
  status: 'active',
  ip_vote_limit: 1,
  options: [
    { label: '', color: '#3b82f6', count: 0 },
    { label: '', color: '#8b5cf6', count: 0 }
  ]
}

const form = ref(JSON.parse(JSON.stringify(defaultForm)))

watch(() => props.poll, (newPoll) => {
  if (newPoll) {
    form.value = JSON.parse(JSON.stringify(newPoll))
    // 确保 ip_vote_limit 存在且为数字
    if (!form.value.ip_vote_limit || isNaN(Number(form.value.ip_vote_limit))) {
      form.value.ip_vote_limit = 1
    } else {
      form.value.ip_vote_limit = Number(form.value.ip_vote_limit)
    }
    if (!form.value.options || form.value.options.length < 2) {
      form.value.options = [
        { label: '', color: '#3b82f6' },
        { label: '', color: '#8b5cf6' }
      ]
    }
  } else {
    form.value = JSON.parse(JSON.stringify(defaultForm))
  }
}, { immediate: true })

function addOption() {
  form.value.options.push({
    label: '',
    color: `#${Math.floor(Math.random()*16777215).toString(16)}`,
    count: 0
  })
}

function removeOption(index: number) {
  form.value.options.splice(index, 1)
}

async function save() {
  console.log('💾 [PollEditor] 开始保存投票')
  console.log('📦 [PollEditor] form 数据:', JSON.stringify(form.value, null, 2))
  
  if (!form.value.title) {
    console.log('❌ [PollEditor] 验证失败：缺少标题')
    alert('请输入投票标题')
    return
  }
  
  if (form.value.options.some((o: any) => !o.label)) {
    console.log('❌ [PollEditor] 验证失败：选项未填写完整')
    alert('请填写所有选项的内容')
    return
  }

  saving.value = true
  try {
    const url = props.poll?.id 
      ? `/api/admin/polls/${props.poll.id}` 
      : '/api/admin/polls'
    
    const method = props.poll?.id ? 'PUT' : 'POST'

    // 确保 ip_vote_limit 是数字类型
    const body = {
      ...form.value,
      ip_vote_limit: Number(form.value.ip_vote_limit) || 1
    }

    console.log('📤 [PollEditor] 准备发送请求:', {
      url,
      method,
      body: JSON.stringify(body, null, 2)
    })

    const response = await $fetch(url, {
      method,
      body
    })

    console.log('✅ [PollEditor] 保存成功，响应:', JSON.stringify(response, null, 2))
    emit('save')
  } catch (error: any) {
    console.error('❌ [PollEditor] 保存失败，完整错误:', {
      message: error.message,
      data: error.data,
      status: error.status,
      statusCode: error.statusCode,
      stack: error.stack,
      error: error
    })
    alert(error.data?.message || '保存失败')
  } finally {
    saving.value = false
    console.log('🏁 [PollEditor] 保存流程结束')
  }
}
</script>

<style scoped>
.poll-editor {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  padding: var(--spacing-md);
}

/* ============================================
   Form Elements
   ============================================ */
.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.form-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--gray-700);
}

.form-input,
.form-textarea,
.form-select {
  width: 100%;
  padding: 0.75rem;
  font-size: 1rem;
  font-family: inherit;
  border: 1px solid var(--gray-300);
  border-radius: var(--radius-md);
  background: white;
  color: var(--gray-900);
  transition: all var(--transition-base);
}

.form-input:focus,
.form-textarea:focus,
.form-select:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-textarea {
  resize: vertical;
  min-height: 80px;
}

.form-select {
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E");
  background-position: right 0.5rem center;
  background-repeat: no-repeat;
  background-size: 1.5em 1.5em;
  padding-right: 2.5rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--spacing-md);
}

.form-hint {
  font-size: 0.75rem;
  color: var(--gray-500);
  margin: 0.25rem 0 0 0;
}

/* ============================================
   Divider
   ============================================ */
.form-divider {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md) 0;
}

.divider-line {
  flex: 1;
  height: 1px;
  background: var(--gray-200);
}

.divider-text {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--gray-500);
  white-space: nowrap;
}

/* ============================================
   Options List
   ============================================ */
.options-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  max-height: 300px;
  overflow-y: auto;
  padding-right: var(--spacing-sm);
}

.option-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.color-picker-wrapper {
  position: relative;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
}

.color-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  z-index: 10;
}

.color-preview {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 1px solid var(--gray-200);
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition-base);
  pointer-events: none;
}

.color-picker-wrapper:hover .color-preview {
  transform: scale(1.1);
}

.option-input {
  flex: 1;
  padding: 0.75rem;
  font-size: 1rem;
  font-family: inherit;
  border: 1px solid var(--gray-300);
  border-radius: var(--radius-md);
  background: white;
  color: var(--gray-900);
  transition: all var(--transition-base);
}

.option-input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.btn-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-base);
  background: transparent;
}

.btn-danger-icon {
  color: var(--error-color);
}

.btn-danger-icon:hover {
  background: #fef2f2;
  color: #dc2626;
}

.icon-sm {
  width: 1rem;
  height: 1rem;
}

.btn-block {
  width: 100%;
}

/* ============================================
   Form Actions
   ============================================ */
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-sm);
  padding-top: var(--spacing-md);
  border-top: 1px solid var(--gray-200);
}

/* ============================================
   Responsive
   ============================================ */
@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column-reverse;
  }

  .form-actions .btn {
    width: 100%;
  }
}
</style>
