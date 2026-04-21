<template>
  <div class="recommendations-page">
    <HomeHeader />

    <el-main class="main-content">
      <div class="container">
        <div class="page-header">
          <h1>为我推荐</h1>
          <p class="subtitle">基于您的阅读偏好推荐</p>
          <el-button type="primary" icon="Refresh" @click="refreshRecommendations" :loading="refreshing">
            刷新推荐
          </el-button>
        </div>

        <!-- 加载中 -->
        <el-skeleton v-if="loading" :rows="5" animated />

        <!-- 空状态 -->
        <el-empty v-else-if="recommendations.length === 0" description="暂无推荐">
          <template #description>
            <p>多评分和收藏一些图书，系统会为您生成个性化推荐</p>
          </template>
          <template #action>
            <el-button type="primary" @click="router.push('/books')">去浏览图书</el-button>
          </template>
        </el-empty>

        <!-- 推荐列表 -->
        <div v-else>
          <el-row :gutter="20">
            <el-col :xs="12" :sm="8" :md="6" :lg="4" v-for="item in recommendations" :key="item.book_id || item.id">
              <el-card class="book-card" shadow="hover" @click="goToBookDetail(item.book_id || item.id)">
                <div class="book-image">
                  <img :src="item.cover_image || defaultCover" :alt="item.title" class="book-cover" />
                  <div v-if="item.reason" class="reason-badge">
                    <el-tag type="primary" effect="dark" size="small">推荐</el-tag>
                  </div>
                </div>
                <div class="book-info">
                  <h4 class="book-title" :title="item.title">{{ item.title }}</h4>
                  <p class="book-author">{{ item.author }}</p>
                  <div class="book-meta">
                    <div class="rating" v-if="item.average_rating > 0">
                      <el-rate v-model="Math.round(item.average_rating)" disabled :max="5" :show-text="false" />
                      <span class="rating-text">{{ item.average_rating }}</span>
                    </div>
                    <div class="rating" v-else>
                      <span class="no-rating">暂无评分</span>
                    </div>
                  </div>
                  <div v-if="item.reason" class="recommendation-reason">
                    <el-icon><Bulb /></el-icon>
                    <span>{{ item.reason }}</span>
                  </div>
                </div>
              </el-card>
            </el-col>
          </el-row>
        </div>
      </div>
    </el-main>

    <HomeFooter />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Refresh, Bulb } from '@element-plus/icons-vue'
import HomeHeader from '@/components/HomeHeader.vue'
import HomeFooter from '@/components/HomeFooter.vue'
import { getRecommendations, refreshRecommendations as refreshRecs } from '@/api/recommendation'

const router = useRouter()

const defaultCover = 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=book%20cover%20placeholder%20minimalist%20design&image_size=square'

const loading = ref(true)
const refreshing = ref(false)
const recommendations = ref([])

const goToBookDetail = (bookId) => {
  router.push(`/books/${bookId}`)
}

const loadRecommendations = async () => {
  loading.value = true
  try {
    const res = await getRecommendations(12)
    recommendations.value = res
  } catch (error) {
    console.error('加载推荐列表失败:', error)
  } finally {
    loading.value = false
  }
}

const refreshRecommendations = async () => {
  refreshing.value = true
  try {
    const res = await refreshRecs(12)
    recommendations.value = res.recommendations
    ElMessage.success('推荐已更新')
  } catch (error) {
    console.error('刷新推荐失败:', error)
  } finally {
    refreshing.value = false
  }
}

onMounted(() => {
  loadRecommendations()
})
</script>

<style scoped>
.recommendations-page {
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

.page-header {
  margin-bottom: 30px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.page-header h1 {
  margin: 0 0 8px 0;
  font-size: 24px;
  color: #303133;
}

.subtitle {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.book-card {
  cursor: pointer;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.book-image {
  position: relative;
  height: 200px;
  overflow: hidden;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.book-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.reason-badge {
  position: absolute;
  top: 10px;
  left: 10px;
}

.book-info {
  padding: 15px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.book-title {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 8px 0;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-height: 1.4;
  height: 42px;
}

.book-author {
  font-size: 13px;
  color: #606266;
  margin: 0 0 10px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.book-meta {
  display: flex;
  align-items: center;
}

.rating {
  display: flex;
  align-items: center;
  gap: 5px;
}

.rating-text {
  font-size: 13px;
  color: #f59e0b;
  font-weight: 500;
}

.no-rating {
  font-size: 12px;
  color: #909399;
}

.recommendation-reason {
  margin-top: 12px;
  padding: 10px;
  background: #ecf5ff;
  border-radius: 6px;
  font-size: 12px;
  color: #606266;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  line-height: 1.5;
}

.recommendation-reason .el-icon {
  color: #409eff;
  margin-top: 2px;
  flex-shrink: 0;
}
</style>
