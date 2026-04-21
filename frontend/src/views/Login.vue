<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-header">
        <el-icon class="logo-icon" :size="48"><Reading /></el-icon>
        <h1>图书推荐系统</h1>
        <p>欢迎回来，请登录您的账户</p>
      </div>

      <el-tabs v-model="activeTab" class="login-tabs">
        <el-tab-pane label="用户登录" name="user">
          <el-form
            ref="userFormRef"
            :model="userForm"
            :rules="userRules"
            class="login-form"
          >
            <el-form-item prop="username">
              <el-input
                v-model="userForm.username"
                placeholder="用户名"
                prefix-icon="User"
                size="large"
              />
            </el-form-item>
            <el-form-item prop="password">
              <el-input
                v-model="userForm.password"
                type="password"
                placeholder="密码"
                prefix-icon="Lock"
                size="large"
                show-password
                @keyup.enter="handleUserLogin"
              />
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                size="large"
                :loading="loading"
                @click="handleUserLogin"
                style="width: 100%"
              >
                登录
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <el-tab-pane label="管理员登录" name="admin">
          <el-form
            ref="adminFormRef"
            :model="adminForm"
            :rules="adminRules"
            class="login-form"
          >
            <el-form-item prop="username">
              <el-input
                v-model="adminForm.username"
                placeholder="管理员用户名"
                prefix-icon="UserFilled"
                size="large"
              />
            </el-form-item>
            <el-form-item prop="password">
              <el-input
                v-model="adminForm.password"
                type="password"
                placeholder="密码"
                prefix-icon="Lock"
                size="large"
                show-password
                @keyup.enter="handleAdminLogin"
              />
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                size="large"
                :loading="loading"
                @click="handleAdminLogin"
                style="width: 100%"
              >
                管理员登录
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>

      <div class="login-footer">
        <p>还没有账户？<router-link to="/register" class="register-link">立即注册</router-link></p>
        <p><router-link to="/" class="home-link">返回首页</router-link></p>
      </div>

      <div class="demo-info" v-if="activeTab === 'admin'">
        <el-alert title="默认管理员账户" type="info" :closable="false" show-icon>
          <template #default>
            <p>用户名: admin</p>
            <p>密码: admin123</p>
          </template>
        </el-alert>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/store'
import { ElMessage } from 'element-plus'
import { Reading, User, Lock, UserFilled } from '@element-plus/icons-vue'
import { login } from '@/api/user'
import { adminLogin } from '@/api/admin'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const activeTab = ref('user')
const loading = ref(false)

const userFormRef = ref(null)
const userForm = reactive({
  username: '',
  password: ''
})

const userRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const adminFormRef = ref(null)
const adminForm = reactive({
  username: '',
  password: ''
})

const adminRules = {
  username: [{ required: true, message: '请输入管理员用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const handleUserLogin = async () => {
  const valid = await userFormRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const res = await login(userForm)
    userStore.setToken(res.token)
    userStore.setUser(res.user)
    userStore.setIsAdmin(false)
    ElMessage.success('登录成功')
    
    const redirect = route.query.redirect || '/'
    router.push(redirect)
  } catch (error) {
    console.error('登录失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAdminLogin = async () => {
  const valid = await adminFormRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const res = await adminLogin(adminForm)
    userStore.setToken(res.token)
    userStore.setUser(res.admin)
    userStore.setIsAdmin(true)
    ElMessage.success('管理员登录成功')
    
    router.push('/admin')
  } catch (error) {
    console.error('管理员登录失败:', error)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-container {
  width: 100%;
  max-width: 420px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  padding: 40px;
}

.login-header {
  text-align: center;
  margin-bottom: 30px;
}

.logo-icon {
  color: #409eff;
  margin-bottom: 10px;
}

.login-header h1 {
  margin: 0 0 8px 0;
  font-size: 24px;
  color: #303133;
}

.login-header p {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.login-tabs {
  margin-bottom: 20px;
}

.login-form {
  margin-top: 20px;
}

.login-footer {
  text-align: center;
  margin-top: 20px;
  color: #909399;
  font-size: 14px;
}

.login-footer p {
  margin: 8px 0;
}

.register-link, .home-link {
  color: #409eff;
  text-decoration: none;
}

.register-link:hover, .home-link:hover {
  text-decoration: underline;
}

.demo-info {
  margin-top: 20px;
}
</style>
