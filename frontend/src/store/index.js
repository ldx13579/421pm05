import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getCurrentUser } from '@/api/user'
import { getAdminInfo } from '@/api/admin'

export const useUserStore = defineStore('user', () => {
  // 状态
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))
  const isAdmin = ref(localStorage.getItem('isAdmin') === 'true')

  // 计算属性
  const isLoggedIn = computed(() => !!token.value)
  const userRole = computed(() => user.value?.role || 'user')

  // 方法
  const setToken = (newToken) => {
    token.value = newToken
    localStorage.setItem('token', newToken)
  }

  const setUser = (newUser) => {
    user.value = newUser
    localStorage.setItem('user', JSON.stringify(newUser))
  }

  const setIsAdmin = (value) => {
    isAdmin.value = value
    localStorage.setItem('isAdmin', value.toString())
  }

  const logout = () => {
    token.value = ''
    user.value = null
    isAdmin.value = false
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('isAdmin')
  }

  const fetchUserInfo = async () => {
    try {
      if (isAdmin.value) {
        const res = await getAdminInfo()
        setUser(res)
      } else {
        const res = await getCurrentUser()
        setUser(res)
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
      logout()
    }
  }

  return {
    token,
    user,
    isAdmin,
    isLoggedIn,
    userRole,
    setToken,
    setUser,
    setIsAdmin,
    logout,
    fetchUserInfo
  }
})
