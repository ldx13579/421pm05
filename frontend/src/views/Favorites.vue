<template>
  <div class="favorites-page">
    <HomeHeader />

    <el-main class="main-content">
      <div class="container">
        <div class="page-header">
          <h1>我的收藏</h1>
          <p class="subtitle">共收藏了 {{ pagination.total }} 本图书</p>
        </div>

        <!-- 加载中 -->
        <el-skeleton v-if="loading" :rows="5" animated />

        <!-- 空状态 -->
        <el-empty v-else-if="favorites.length === 0" description="暂无收藏的图书">
          <template #action>
            <el-button type="primary" @click="router.push('/books')">去发现好书</el-button>
          </template>
        </el-empty>

        <!-- 收藏列表 -->
        <div v-else>
          <el-row :gutter="20">
            <el-col :xs="12" :sm="8" :md="6" :lg="4" v-for="item in favorites" :key="item.id">
              <el-card class="book-card" shadow="hover" @click="goToBookDetail(item.book_id)">
                <div class="book-image">
                  <img :src="item.cover_image || defaultCover" :alt="item.title" class="book-cover" />
                  <div class="favorite-icon" @click.stop="removeFavorite(item.book_id)">
                    <el-icon :size="20" color="#f56c6c"><Star fill="#f56c6c" /></el-icon>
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
                </div>
              </el-card>
            </el-col>
          </el-row>

          <!-- 分页 -->
          <div class="pagination-container">
            <el-pagination
              v-model:current-page="pagination.page"
              v-model:page-size="pagination.limit"
              :page-sizes="[12, 24, 36, 48]"
              :total="pagination.total"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="loadFavorites"
              @current-change="loadFavorites"
            />
          </div>
        </div>
      </div>
    </el-main>

    <HomeFooter />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Star } from '@element-plus/icons-vue'
import HomeHeader from '@/components/HomeHeader.vue'
import HomeFooter from '@/components/HomeFooter.vue'
import { getFavorites, removeFavorite } from '@/api/favorite'

const router = useRouter()

const defaultCover = 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=book%20cover%20placeholder%20minimalist%20design&image_size=square'

const loading = ref(true)
const favorites = ref([])

const pagination = reactive({
  page: 1,
  limit: 12,
  total: 0
})

const goToBookDetail = (bookId) => {
  router.push(`/books/${bookId}`)
}

const removeFavorite = async (bookId) => {
  try {
    await ElMessageBox.confirm('确定要取消收藏这本图书吗？', '提示', {
      type: 'warning'
    })

    await removeFavorite(bookId)
    ElMessage.success('已取消收藏')
    loadFavorites()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('取消收藏失败:', error)
    }
  }
}

const loadFavorites = async () => {
  loading.value = true
  try {
    const res = await getFavorites({
      page: pagination.page,
      limit: pagination.limit
    })
    favorites.value = res.favorites
    pagination.total = res.pagination.total
  } catch (error) {
    console.error('加载收藏列表失败:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadFavorites()
})
</script>

<style scoped>
.favorites-page {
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
  margin-bottom: 20px;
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

.favorite-icon {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s;
}

.favorite-icon:hover {
  transform: scale(1.1);
  background: rgba(255, 255, 255, 1);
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
  margin-top: auto;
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

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 30px;
}
</style>
