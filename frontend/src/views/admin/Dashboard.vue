<template>
  <div class="dashboard">
    <div class="page-header">
      <h2>仪表盘</h2>
      <p class="subtitle">系统数据概览</p>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :xs="12" :sm="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalBooks || 0 }}</div>
              <div class="stat-label">图书总数</div>
            </div>
            <div class="stat-icon books">
              <el-icon><Reading /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalUsers || 0 }}</div>
              <div class="stat-label">用户总数</div>
            </div>
            <div class="stat-icon users">
              <el-icon><User /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalComments || 0 }}</div>
              <div class="stat-label">评论总数</div>
            </div>
            <div class="stat-icon comments">
              <el-icon><ChatDotRound /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-info">
              <div class="stat-value">{{ stats.usersWithRecs || 0 }}</div>
              <div class="stat-label">获得推荐用户</div>
            </div>
            <div class="stat-icon recommendations">
              <el-icon><TrendCharts /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 快捷操作 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-card class="action-card">
          <template #header>
            <div class="card-header">
              <span>快捷操作</span>
            </div>
          </template>
          <el-row :gutter="15">
            <el-col :span="8">
              <div class="action-item" @click="router.push('/admin/books')">
                <el-icon :size="32" color="#409eff"><Reading /></el-icon>
                <span>图书管理</span>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="action-item" @click="router.push('/admin/users')">
                <el-icon :size="32" color="#67c23a"><User /></el-icon>
                <span>用户管理</span>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="action-item" @click="router.push('/admin/comments')">
                <el-icon :size="32" color="#e6a23c"><ChatDotRound /></el-icon>
                <span>评论管理</span>
              </div>
            </el-col>
          </el-row>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card class="action-card">
          <template #header>
            <div class="card-header">
              <span>热门推荐图书</span>
            </div>
          </template>
          <div class="popular-list" v-if="popularBooks.length > 0">
            <div v-for="(book, index) in popularBooks.slice(0, 5)" :key="book.id" class="popular-item">
              <span class="rank" :class="'rank-' + (index + 1)">{{ index + 1 }}</span>
              <span class="title">{{ book.title }}</span>
              <span class="rating">
                <el-rate v-model="Math.round(book.average_rating)" disabled :max="5" :show-text="false" :size="small" />
              </span>
            </div>
          </div>
          <el-empty v-else description="暂无数据" :image-size="100" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Reading, User, ChatDotRound, TrendCharts } from '@element-plus/icons-vue'
import { getBookList, getPopularBooks } from '@/api/book'
import { getUserList } from '@/api/user'
import { getAllComments } from '@/api/comment'
import { getRecommendationStats } from '@/api/recommendation'

const router = useRouter()

const stats = reactive({
  totalBooks: 0,
  totalUsers: 0,
  totalComments: 0,
  usersWithRecs: 0
})

const popularBooks = ref([])

const loadStats = async () => {
  try {
    // 图书总数
    const bookRes = await getBookList({ page: 1, limit: 1 })
    stats.totalBooks = bookRes.pagination?.total || 0

    // 用户总数
    const userRes = await getUserList({ page: 1, limit: 1 })
    stats.totalUsers = userRes.pagination?.total || 0

    // 评论总数
    const commentRes = await getAllComments({ page: 1, limit: 1 })
    stats.totalComments = commentRes.pagination?.total || 0

    // 推荐统计
    try {
      const recRes = await getRecommendationStats()
      stats.usersWithRecs = recRes.usersWithRecommendations || 0
    } catch (e) {
      console.error('获取推荐统计失败:', e)
    }
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

const loadPopularBooks = async () => {
  try {
    popularBooks.value = await getPopularBooks(5)
  } catch (error) {
    console.error('加载热门图书失败:', error)
  }
}

onMounted(() => {
  loadStats()
  loadPopularBooks()
})
</script>

<style scoped>
.dashboard {
  min-height: 100%;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0 0 5px 0;
  font-size: 20px;
  color: #303133;
}

.page-header .subtitle {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  border-radius: 8px;
}

.stat-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon .el-icon {
  font-size: 28px;
  color: #fff;
}

.stat-icon.books {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.stat-icon.users {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
}

.stat-icon.comments {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.stat-icon.recommendations {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.card-header {
  font-weight: 600;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 20px;
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.3s;
}

.action-item:hover {
  background: #f5f7fa;
}

.popular-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.popular-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 6px;
  transition: background 0.3s;
}

.popular-item:hover {
  background: #f5f7fa;
}

.rank {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  color: #909399;
  background: #e4e7ed;
}

.rank.rank-1 {
  background: #f59e0b;
  color: #fff;
}

.rank.rank-2 {
  background: #9ca3af;
  color: #fff;
}

.rank.rank-3 {
  background: #d97706;
  color: #fff;
}

.popular-item .title {
  flex: 1;
  font-size: 14px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
