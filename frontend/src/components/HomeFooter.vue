<template>
  <el-footer class="footer">
    <div class="container">
      <div class="footer-content">
        <div class="footer-section">
          <div class="logo">
            <el-icon><Reading /></el-icon>
            <span>图书推荐系统</span>
          </div>
          <p class="description">发现好书，享受阅读</p>
        </div>
        <div class="footer-section">
          <h4>快速链接</h4>
          <router-link to="/books">图书列表</router-link>
          <router-link to="/">热门推荐</router-link>
          <router-link v-if="userStore.isLoggedIn" to="/recommendations">为我推荐</router-link>
        </div>
        <div class="footer-section">
          <h4>我的账户</h4>
          <router-link v-if="userStore.isLoggedIn" to="/profile">个人中心</router-link>
          <router-link v-if="userStore.isLoggedIn" to="/favorites">我的收藏</router-link>
          <router-link v-if="!userStore.isLoggedIn" to="/login">登录</router-link>
          <router-link v-if="!userStore.isLoggedIn" to="/register">注册</router-link>
        </div>
      </div>
      <div class="footer-bottom">
        <p>&copy; 2024 图书推荐系统. All rights reserved.</p>
      </div>
    </div>
  </el-footer>
</template>

<script setup>
import { useUserStore } from '@/store'
import { Reading } from '@element-plus/icons-vue'

const userStore = useUserStore()
</script>

<style scoped>
.footer {
  background: #303133;
  color: #909399;
  padding: 0;
  height: auto !important;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 20px 20px;
}

.footer-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 40px;
  margin-bottom: 30px;
}

.footer-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: bold;
  color: #409eff;
  margin-bottom: 10px;
}

.description {
  margin: 0;
  font-size: 13px;
  color: #909399;
}

.footer-section h4 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #e4e7ed;
}

.footer-section a {
  color: #909399;
  text-decoration: none;
  font-size: 13px;
  transition: color 0.3s;
}

.footer-section a:hover {
  color: #409eff;
}

.footer-bottom {
  border-top: 1px solid #444;
  padding-top: 20px;
  text-align: center;
}

.footer-bottom p {
  margin: 0;
  font-size: 13px;
}
</style>
