<template>
  <div class="home-page">
    <!-- 导航栏 -->
    <el-header class="header">
      <div class="container">
        <div class="logo" @click="router.push('/')">
          <el-icon><Reading /></el-icon>
          <span>图书推荐系统</span>
        </div>
        <div class="search-box">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索图书..."
            @keyup.enter="handleSearch"
            class="search-input"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
            <template #append>
              <el-button @click="handleSearch">搜索</el-button>
            </template>
          </el-input>
        </div>
        <div class="user-actions">
          <template v-if="userStore.isLoggedIn">
            <el-dropdown @command="handleCommand">
              <span class="user-info">
                <el-avatar :size="32" class="avatar">
                  {{ userStore.user?.nickname?.[0] || userStore.user?.username?.[0] }}
                </el-avatar>
                <span class="username">{{ userStore.user?.nickname || userStore.user?.username }}</span>
                <el-icon><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">个人中心</el-dropdown-item>
                  <el-dropdown-item command="favorites">我的收藏</el-dropdown-item>
                  <el-dropdown-item command="comments">我的评论</el-dropdown-item>
                  <el-dropdown-item command="recommendations">为我推荐</el-dropdown-item>
                  <el-dropdown-item v-if="userStore.isAdmin" command="admin">后台管理</el-dropdown-item>
                  <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <template v-else>
            <el-button type="primary" @click="router.push('/login')">登录</el-button>
            <el-button @click="router.push('/register')">注册</el-button>
          </template>
        </div>
      </div>
    </el-header>

    <!-- 主要内容 -->
    <el-main class="main-content">
      <div class="container">
        <!-- 热门推荐 -->
        <section v-if="recommendations.length > 0" class="section">
          <h2 class="section-title">
            <el-icon><Star /></el-icon>
            为你推荐
            <el-tag v-if="!userStore.isLoggedIn" type="info" size="small">登录后获得个性化推荐</el-tag>
          </h2>
          <el-row :gutter="20">
            <el-col :xs="12" :sm="8" :md="6" :lg="4" v-for="book in recommendations" :key="book.id || book.book_id">
              <BookCard :book="book" @click="goToBookDetail(book.id || book.book_id)" />
            </el-col>
          </el-row>
        </section>

        <!-- 热门图书 -->
        <section class="section">
          <h2 class="section-title">
            <el-icon><TrendCharts /></el-icon>
            热门图书
          </h2>
          <el-row :gutter="20">
            <el-col :xs="12" :sm="8" :md="6" :lg="4" v-for="book in popularBooks" :key="book.id">
              <BookCard :book="book" @click="goToBookDetail(book.id)" />
            </el-col>
          </el-row>
        </section>

        <!-- 最新图书 -->
        <section class="section">
          <h2 class="section-title">
            <el-icon><DocumentAdd /></el-icon>
            最新上架
          </h2>
          <el-row :gutter="20">
            <el-col :xs="12" :sm="8" :md="6" :lg="4" v-for="book in latestBooks" :key="book.id">
              <BookCard :book="book" @click="goToBookDetail(book.id)" />
            </el-col>
          </el-row>
        </section>

        <!-- 分类浏览 -->
        <section class="section">
          <h2 class="section-title">
            <el-icon><Grid /></el-icon>
            分类浏览
          </h2>
          <div class="category-grid">
            <div
              v-for="category in categories"
              :key="category.id"
              class="category-item"
              @click="browseByCategory(category.id)"
            >
              <div class="category-icon">
                <el-icon :size="32" :color="getCategoryColor(category.id)">{{ getCategoryIcon(category.id) }}</el-icon>
              </div>
              <div class="category-name">{{ category.name }}</div>
            </div>
          </div>
        </section>
      </div>
    </el-main>

    <!-- 页脚 -->
    <el-footer class="footer">
      <div class="container">
        <p>&copy; 2024 图书推荐系统. All rights reserved.</p>
      </div>
    </el-footer>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store'
import { ElMessageBox, ElMessage } from 'element-plus'
import { 
  Reading, Search, ArrowDown, Star, TrendCharts, 
  DocumentAdd, Grid, Coffee, Notebook, Film, 
  Money, EditPen, QuestionFilled, Cup, Study
} from '@element-plus/icons-vue'
import BookCard from '@/components/BookCard.vue'
import { getPopularBooks, getLatestBooks } from '@/api/book'
import { getCategoryList } from '@/api/category'
import { getRecommendations } from '@/api/recommendation'

const router = useRouter()
const userStore = useUserStore()

const searchKeyword = ref('')
const popularBooks = ref([])
const latestBooks = ref([])
const categories = ref([])
const recommendations = ref([])

const categoryIcons = {
  1: Notebook,
  2: Study,
  3: DocumentAdd,
  4: Money,
  5: EditPen,
  6: QuestionFilled,
  7: Coffee,
  8: Study
}

const categoryColors = {
  1: '#409eff',
  2: '#67c23a',
  3: '#e6a23c',
  4: '#f56c6c',
  5: '#909399',
  6: '#00d4ff',
  7: '#ff6b6b',
  8: '#a855f7'
}

const getCategoryIcon = (id) => {
  return categoryIcons[id] || Grid
}

const getCategoryColor = (id) => {
  return categoryColors[id] || '#409eff'
}

const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push({
      path: '/books',
      query: { keyword: searchKeyword.value.trim() }
    })
  }
}

const goToBookDetail = (bookId) => {
  router.push(`/books/${bookId}`)
}

const browseByCategory = (categoryId) => {
  router.push({
    path: '/books',
    query: { category: categoryId }
  })
}

const handleCommand = (command) => {
  switch (command) {
    case 'profile':
      router.push('/profile')
      break
    case 'favorites':
      router.push('/favorites')
      break
    case 'comments':
      router.push('/my-comments')
      break
    case 'recommendations':
      router.push('/recommendations')
      break
    case 'admin':
      router.push('/admin')
      break
    case 'logout':
      ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        userStore.logout()
        ElMessage.success('已退出登录')
        router.push('/')
      }).catch(() => {})
      break
  }
}

onMounted(async () => {
  try {
    // 获取热门图书
    const popularRes = await getPopularBooks(8)
    popularBooks.value = popularRes

    // 获取最新图书
    const latestRes = await getLatestBooks(8)
    latestBooks.value = latestRes

    // 获取分类
    const categoryRes = await getCategoryList()
    categories.value = categoryRes

    // 如果已登录，获取个性化推荐
    if (userStore.isLoggedIn) {
      try {
        const recRes = await getRecommendations(8)
        recommendations.value = recRes
      } catch (e) {
        // 如果推荐获取失败，使用热门图书
        recommendations.value = popularRes.slice(0, 8)
      }
    } else {
      // 未登录时显示热门图书
      recommendations.value = popularRes.slice(0, 8)
    }
  } catch (error) {
    console.error('加载首页数据失败:', error)
  }
})
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

.header {
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 0;
  height: auto !important;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 15px 20px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 20px;
  font-weight: bold;
  color: #409eff;
  cursor: pointer;
}

.search-box {
  flex: 1;
  max-width: 500px;
  margin: 0 40px;
}

.user-actions {
  display: flex;
  align-items: center;
  gap: 15px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 4px;
  transition: background 0.3s;
}

.user-info:hover {
  background: #f5f5f5;
}

.username {
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.main-content {
  flex: 1;
  padding: 30px 0;
}

.main-content .container {
  flex-direction: column;
  align-items: stretch;
}

.section {
  margin-bottom: 40px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 20px;
  color: #303133;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 20px;
}

.category-item {
  background: #fff;
  border-radius: 12px;
  padding: 25px 15px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.category-item:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.category-icon {
  width: 60px;
  height: 60px;
  margin: 0 auto 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  border-radius: 50%;
}

.category-name {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.footer {
  background: #303133;
  color: #909399;
  text-align: center;
  padding: 30px 0;
}

.footer p {
  margin: 0;
  font-size: 14px;
}
</style>
