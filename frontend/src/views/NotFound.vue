<template>
  <div class="not-found-page">
    <HomeHeader />
    <el-main class="main-content">
      <div class="container">
        <el-empty description="页面不存在" :image-size="200">
          <template #action>
            <el-button type="primary" @click="router.push('/')">返回首页</el-button>
          </template>
        </el-empty>
      </div>
    </el-main>
    <HomeFooter />
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import HomeHeader from '@/components/HomeHeader.vue'
import HomeFooter from '@/components/HomeFooter.vue'

const router = useRouter()
</script>

<style scoped>
.not-found-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

.main-content {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}
</style>
