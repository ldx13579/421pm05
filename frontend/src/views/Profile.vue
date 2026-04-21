<template>
  <div class="profile-page">
    <HomeHeader />

    <el-main class="main-content">
      <div class="container">
        <el-row :gutter="30">
          <!-- 侧边栏 -->
          <el-col :span="6">
            <el-card>
              <div class="profile-sidebar">
                <div class="user-info">
                  <el-avatar :size="80" class="avatar">
                    {{ userStore.user?.nickname?.[0] || userStore.user?.username?.[0] }}
                  </el-avatar>
                  <h3>{{ userStore.user?.nickname || userStore.user?.username }}</h3>
                  <p class="username">@{{ userStore.user?.username }}</p>
                  <p v-if="userStore.user?.bio" class="bio">{{ userStore.user.bio }}</p>
                </div>

                <el-menu
                  :default-active="activeMenu"
                  @select="handleMenuSelect"
                  background-color="#fff"
                  text-color="#606266"
                  active-text-color="#409eff"
                >
                  <el-menu-item index="info">
                    <el-icon><User /></el-icon>
                    <span>个人信息</span>
                  </el-menu-item>
                  <el-menu-item index="security">
                    <el-icon><Lock /></el-icon>
                    <span>账户安全</span>
                  </el-menu-item>
                </el-menu>
              </div>
            </el-card>
          </el-col>

          <!-- 主内容区 -->
          <el-col :span="18">
            <!-- 个人信息表单 -->
            <el-card v-if="activeMenu === 'info'">
              <template #header>
                <div class="card-header">
                  <span>个人信息</span>
                </div>
              </template>

              <el-form
                ref="infoFormRef"
                :model="infoForm"
                :rules="infoRules"
                label-width="100px"
              >
                <el-form-item label="用户名">
                  <el-input v-model="userStore.user?.username" disabled />
                </el-form-item>
                <el-form-item label="邮箱" prop="email">
                  <el-input v-model="infoForm.email" placeholder="请输入邮箱" />
                </el-form-item>
                <el-form-item label="昵称" prop="nickname">
                  <el-input v-model="infoForm.nickname" placeholder="请输入昵称" />
                </el-form-item>
                <el-form-item label="个人简介">
                  <el-input
                    v-model="infoForm.bio"
                    type="textarea"
                    :rows="4"
                    placeholder="介绍一下自己..."
                    maxlength="200"
                    show-word-limit
                  />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" :loading="savingInfo" @click="saveInfo">
                    保存修改
                  </el-button>
                </el-form-item>
              </el-form>
            </el-card>

            <!-- 账户安全表单 -->
            <el-card v-else>
              <template #header>
                <div class="card-header">
                  <span>修改密码</span>
                </div>
              </template>

              <el-form
                ref="passwordFormRef"
                :model="passwordForm"
                :rules="passwordRules"
                label-width="100px"
                style="max-width: 500px"
              >
                <el-form-item label="原密码" prop="oldPassword">
                  <el-input
                    v-model="passwordForm.oldPassword"
                    type="password"
                    placeholder="请输入原密码"
                    show-password
                  />
                </el-form-item>
                <el-form-item label="新密码" prop="newPassword">
                  <el-input
                    v-model="passwordForm.newPassword"
                    type="password"
                    placeholder="请输入新密码（至少6个字符）"
                    show-password
                  />
                </el-form-item>
                <el-form-item label="确认密码" prop="confirmPassword">
                  <el-input
                    v-model="passwordForm.confirmPassword"
                    type="password"
                    placeholder="请再次输入新密码"
                    show-password
                  />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" :loading="changingPassword" @click="changePassword">
                    修改密码
                  </el-button>
                </el-form-item>
              </el-form>
            </el-card>
          </el-col>
        </el-row>
      </div>
    </el-main>

    <HomeFooter />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import HomeHeader from '@/components/HomeHeader.vue'
import HomeFooter from '@/components/HomeFooter.vue'
import { updateProfile, changePassword } from '@/api/user'

const router = useRouter()
const userStore = useUserStore()

const activeMenu = ref('info')

const infoFormRef = ref(null)
const savingInfo = ref(false)
const infoForm = reactive({
  email: '',
  nickname: '',
  bio: ''
})

const infoRules = {
  email: [
    { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }
  ]
}

const passwordFormRef = ref(null)
const changingPassword = ref(false)
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const validateConfirmPassword = (rule, value, callback) => {
  if (value !== passwordForm.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const passwordRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码至少6个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

const handleMenuSelect = (index) => {
  activeMenu.value = index
}

const loadUserInfo = () => {
  if (userStore.user) {
    infoForm.email = userStore.user.email || ''
    infoForm.nickname = userStore.user.nickname || ''
    infoForm.bio = userStore.user.bio || ''
  }
}

const saveInfo = async () => {
  const valid = await infoFormRef.value.validate().catch(() => false)
  if (!valid) return

  savingInfo.value = true
  try {
    await updateProfile({
      email: infoForm.email,
      nickname: infoForm.nickname,
      bio: infoForm.bio
    })

    // 更新store中的用户信息
    await userStore.fetchUserInfo()
    ElMessage.success('个人信息已更新')
  } catch (error) {
    console.error('更新个人信息失败:', error)
  } finally {
    savingInfo.value = false
  }
}

const changePassword = async () => {
  const valid = await passwordFormRef.value.validate().catch(() => false)
  if (!valid) return

  changingPassword.value = true
  try {
    await changePassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    })

    ElMessage.success('密码修改成功')
    passwordForm.oldPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
  } catch (error) {
    console.error('修改密码失败:', error)
  } finally {
    changingPassword.value = false
  }
}

onMounted(() => {
  loadUserInfo()
})
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

.main-content {
  flex: 1;
  padding: 30px 0;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.profile-sidebar {
  text-align: center;
}

.user-info {
  padding: 20px 0;
  border-bottom: 1px solid #e4e7ed;
  margin-bottom: 15px;
}

.avatar {
  background: #409eff;
  font-size: 32px;
}

.user-info h3 {
  margin: 15px 0 5px 0;
  font-size: 18px;
  color: #303133;
}

.username {
  margin: 0 0 10px 0;
  font-size: 14px;
  color: #909399;
}

.bio {
  margin: 0;
  font-size: 13px;
  color: #606266;
  line-height: 1.5;
}

.card-header {
  font-weight: 600;
  font-size: 16px;
}
</style>
