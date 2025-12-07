export const useToast = () => {
  const toasts = ref<Array<{
    id: string
    title?: string
    description?: string
    type?: 'success' | 'error' | 'info' | 'warning'
    icon?: string
    duration?: number
  }>>([])

  function add(toast: {
    title?: string
    description?: string
    type?: 'success' | 'error' | 'info' | 'warning'
    icon?: string
    duration?: number
  }) {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9)
    toasts.value.push({
      id,
      duration: 3000,
      ...toast
    })

    // 自动移除
    if (toast.duration !== 0) {
      setTimeout(() => {
        remove(id)
      }, toast.duration || 3000)
    }
  }

  function remove(id: string) {
    const index = toasts.value.findIndex(t => t.id === id)
    if (index > -1) {
      toasts.value.splice(index, 1)
    }
  }

  return {
    toasts,
    add,
    remove
  }
}

