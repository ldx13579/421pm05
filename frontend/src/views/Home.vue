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
        <section class="section">
          <h2 class="section-title">
            <el-icon><Star /></el-icon>
            为你推荐
            <el-tag v-if="!userStore.isLoggedIn" type="info" size="small">登录后获得个性化推荐</el-tag>
          </h2>
          
          <!-- 骨架屏 -->
          <el-skeleton v-if="loadingPopular" animated :rows="1">
            <template #template>
              <el-row :gutter="20">
                <el-col :xs="12" :sm="8" :md="6" :lg="4" v-for="i in 8" :key="i">
                  <div class="skeleton-card">
                    <el-skeleton-item variant="image" style="height: 200px; margin-bottom: 15px;" />
                    <el-skeleton-item variant="text" style="width: 100%;" />
                    <el-skeleton-item variant="text" style="width: 60%;" />
                  </div>
                </el-col>
              </el-row>
            </template>
          </el-skeleton>

          <el-empty v-else-if="recommendations.length === 0" description="暂无推荐" />

          <el-row v-else :gutter="20">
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

          <!-- 骨架屏 -->
          <el-skeleton v-if="loadingPopularBooks" animated :rows="1">
            <template #template>
              <el-row :gutter="20">
                <el-col :xs="12" :sm="8" :md="6" :lg="4" v-for="i in 8" :key="i">
                  <div class="skeleton-card">
                    <el-skeleton-item variant="image" style="height: 200px; margin-bottom: 15px;" />
                    <el-skeleton-item variant="text" style="width: 100%;" />
                    <el-skeleton-item variant="text" style="width: 60%;" />
                  </div>
                </el-col>
              </el-row>
            </template>
          </el-skeleton>

          <el-empty v-else-if="popularBooks.length === 0" description="暂无数据" />

          <el-row v-else :gutter="20">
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

          <!-- 骨架屏 -->
          <el-skeleton v-if="loadingLatest" animated :rows="1">
            <template #template>
              <el-row :gutter="20">
                <el-col :xs="12" :sm="8" :md="6" :lg="4" v-for="i in 8" :key="i">
                  <div class="skeleton-card">
                    <el-skeleton-item variant="image" style="height: 200px; margin-bottom: 15px;" />
                    <el-skeleton-item variant="text" style="width: 100%;" />
                    <el-skeleton-item variant="text" style="width: 60%;" />
                  </div>
                </el-col>
              </el-row>
            </template>
          </el-skeleton>

          <el-empty v-else-if="latestBooks.length === 0" description="暂无数据" />

          <el-row v-else :gutter="20">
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

          <!-- 骨架屏 -->
          <el-skeleton v-if="loadingCategories" animated :rows="1">
            <template #template>
              <div class="category-grid">
                <div v-for="i in 8" :key="i" class="category-item">
                  <el-skeleton-item variant="circle" style="width: 60px; height: 60px; margin: 0 auto 12px;" />
                  <el-skeleton-item variant="text" style="width: 80px; margin: 0 auto;" />
                </div>
              </div>
            </template>
          </el-skeleton>

          <el-empty v-else-if="categories.length === 0" description="暂无分类" />

          <div v-else class="category-grid">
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
import { ref, computed, watch, onMounted, onActivated } from 'vue'
import { useRouter, useRoute } from 'vue-router'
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
const route = useRoute()
const userStore = useUserStore()

// Loading 状态 - 每个模块独立控制
const loadingPopularBooks = ref(false)
const loadingLatest = ref(false)
const loadingCategories = ref(false)
const loadingPopular = ref(false)

// 数据
const searchKeyword = ref('')
const popularBooks = ref([])
const latestBooks = ref([])
const categories = ref([])
const recommendations = ref([])

// 计算属性 - 响应式获取用户登录状态
const isLoggedIn = computed(() => userStore.isLoggedIn)
const isAdmin = computed(() => userStore.isAdmin)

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

// 清空页面数据 - 退出登录时调用
const clearPageData = () => {
  popularBooks.value = []
  latestBooks.value = []
  categories.value = []
  recommendations.value = []
}

// 加载热门图书 - 独立 try/catch
const loadPopularBooks = async () => {
  loadingPopularBooks.value = true
  try {
    const res = await getPopularBooks(8)
    popularBooks.value = res
  } catch (error) {
    console.error('加载热门图书失败:', error)
    popularBooks.value = []
  } finally {
    loadingPopularBooks.value = false
  }
}

// 加载最新图书 - 独立 try/catch
const loadLatestBooks = async () => {
  loadingLatest.value = true
  try {
    const res = await getLatestBooks(8)
    latestBooks.value = res
  } catch (error) {
    console.error('加载最新图书失败:', error)
    latestBooks.value = []
  } finally {
    loadingLatest.value = false
  }
}

// 加载分类 - 独立 try/catch
const loadCategories = async () => {
  loadingCategories.value = true
  try {
    const res = await getCategoryList()
    categories.value = res
  } catch (error) {
    console.error('加载分类失败:', error)
    categories.value = []
  } finally {
    loadingCategories.value = false
  }
}

// 加载推荐 - 独立 try/catch，依赖登录状态
const loadRecommendations = async () => {
  loadingPopular.value = true
  try {
    if (isLoggedIn.value) {
      // 已登录，尝试获取个性化推荐
      try {
        const res = await getRecommendations(8)
        recommendations.value = res
      } catch (e) {
        // 如果推荐获取失败，使用热门图书作为降级方案
        console.warn('获取个性化推荐失败，使用热门图书替代:', e)
        if (popularBooks.value.length > 0) {
          recommendations.value = popularBooks.value.slice(0, 8)
        } else {
          recommendations.value = []
        }
      }
    } else {
      // 未登录时显示热门图书
      if (popularBooks.value.length > 0) {
        recommendations.value = popularBooks.value.slice(0, 8)
      } else {
        // 确保 hotbooks 先加载
        try {
          const res = await getPopularBooks(8)
          popularBooks.value = res
          recommendations.value = res.slice(0, 8)
        } catch (e) {
          console.error('获取热门图书失败:', e)
          recommendations.value = []
        }
      }
    }
  } catch (error) {
    console.error('加载推荐失败:', error)
    recommendations.value = []
  } finally {
    loadingPopular.value = false
  }
}

// 并行加载所有公开数据（不依赖登录状态的）
const loadPublicData = async () => {
  // 并行加载，互不干扰
  await Promise.allSettled([
    loadPopularBooks(),
    loadLatestBooks(),
    loadCategories()
  ])
}

// 加载所有数据
const loadAllData = async () => {
  // 先加载公开数据
  await loadPublicData()
  // 再加载依赖登录状态的数据（推荐）
  await loadRecommendations()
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
        // 1. 清除 store 状态
        userStore.logout()
        // 2. 清除当前页面数据（确保页面显示未登录状态）
        clearPageData()
        // 3. 显示提示
        ElMessage.success('已退出登录')
        // 4. 刷新页面数据（重新加载未登录状态的数据）
        loadAllData()
      }).catch(() => {})
      break
  }
}

// 监听用户登录状态变化 - 当登录/登出时刷新推荐
watch(isLoggedIn, (newVal, oldVal) => {
  // 只有状态实际变化时才刷新
  if (newVal !== oldVal) {
    // 如果是退出登录，先清空数据
    if (!newVal) {
      clearPageData()
    }
    // 重新加载推荐数据
    loadRecommendations()
  }
}, { immediate: false })

// 使用 activated 钩子 - 确保从缓存恢复时也能刷新（如果使用了 keep-alive）
onActivated(() => {
  // 可以在这里做一些缓存恢复时的刷新逻辑
  // 由于我们使用了 watch 监听 isLoggedIn，一般不需要额外处理
  // 但如果有需要，可以在这里刷新部分数据
})

onMounted(() => {
  loadAllData()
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

/* 骨架屏卡片样式 */
.skeleton-card {
  background: #fff;
  border-radius: 4px;
  padding: 15px;
}
</style>
