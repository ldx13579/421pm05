<template>
  <div class="recommendation-stats">
    <div class="page-header">
      <h2>推荐效果数据</h2>
      <p class="subtitle">查看推荐系统的运行效果</p>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :xs="12" :sm="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalRecommendations || 0 }}</div>
              <div class="stat-label">总推荐次数</div>
            </div>
            <div class="stat-icon total">
              <el-icon><TrendCharts /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-info">
              <div class="stat-value">{{ stats.usersWithRecommendations || 0 }}</div>
              <div class="stat-label">获得推荐用户</div>
            </div>
            <div class="stat-icon users">
              <el-icon><User /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 热门推荐图书 -->
    <el-card>
      <template #header>
        <div class="card-header">
          <span>热门推荐图书 TOP 10</span>
        </div>
      </template>

      <el-table :data="stats.topRecommendedBooks || []" v-loading="loading" stripe>
        <el-table-column prop="rank" label="排名" width="80">
          <template #default="{ $index }">
            <span class="rank" :class="'rank-' + ($index + 1)">
              {{ $index + 1 }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="书名" min-width="200" />
        <el-table-column prop="recommendation_count" label="被推荐次数" width="150">
          <template #default="{ row }">
            <el-tag type="primary">{{ row.recommendation_count }}</el-tag>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="!loading && (!stats.topRecommendedBooks?.length === 0" description="暂无数据" :image-size="100" />
    </el-card>

    <!-- 刷新按钮 -->
    <div class="refresh-section">
      <el-button type="primary" :icon="Refresh" :loading="loading" @click="loadStats">
        刷新数据
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { TrendCharts, User, Refresh } from '@element-plus/icons-vue'
import { getRecommendationStats } from '@/api/recommendation'

const loading = ref(false)

const stats = reactive({
  totalRecommendations: 0,
  usersWithRecommendations: 0,
  topRecommendedBooks: []
})

const loadStats = async () => {
  loading.value = true
  try {
    const res = await getRecommendationStats()
    stats.totalRecommendations = res.totalRecommendations || 0
    stats.usersWithRecommendations = res.usersWithRecommendations || 0
    stats.topRecommendedBooks = res.topRecommendedBooks || []
  } catch (error) {
    console.error('加载推荐统计失败:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadStats()
})
</script>

<style scoped>
.recommendation-stats {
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

.stat-icon.total {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.stat-icon.users {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
}

.card-header {
  font-weight: 600;
}

.rank {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: bold;
  color: #606266;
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

.refresh-section {
  margin-top: 20px;
  text-align: center;
}
</style>
