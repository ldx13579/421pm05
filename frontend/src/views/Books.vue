<template>
  <div class="books-page">
    <HomeHeader />

    <el-main class="main-content">
      <div class="container">
        <!-- 筛选区域 -->
        <el-card class="filter-card">
          <el-row :gutter="20" align="middle">
            <el-col :span="16">
              <div class="filter-label">分类：</div>
              <el-radio-group v-model="currentCategory" @change="handleCategoryChange">
                <el-radio-button label="0">全部</el-radio-button>
                <el-radio-button
                  v-for="cat in categories"
                  :key="cat.id"
                  :label="String(cat.id)"
                >
                  {{ cat.name }}
                </el-radio-button>
              </el-radio-group>
            </el-col>
            <el-col :span="8">
              <el-input
                v-model="searchKeyword"
                placeholder="搜索书名或作者..."
                @keyup.enter="handleSearch"
                clearable
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>
            </el-col>
          </el-row>
        </el-card>

        <!-- 排序 -->
        <div class="sort-bar">
          <span class="sort-label">排序：</span>
          <el-radio-group v-model="sortBy" @change="loadBooks">
            <el-radio-button label="created_at">最新上架</el-radio-button>
            <el-radio-button label="average_rating">评分最高</el-radio-button>
            <el-radio-button label="title">名称排序</el-radio-button>
          </el-radio-group>
          <span class="total-count">共 {{ pagination.total }} 本图书</span>
        </div>

        <!-- 图书列表 -->
        <el-row :gutter="20" v-if="books.length > 0">
          <el-col :xs="12" :sm="8" :md="6" :lg="4" v-for="book in books" :key="book.id">
            <BookCard :book="book" @click="goToBookDetail(book.id)" />
          </el-col>
        </el-row>

        <!-- 空状态 -->
        <el-empty v-else description="暂无图书" />

        <!-- 分页 -->
        <div class="pagination-container" v-if="books.length > 0">
          <el-pagination
            v-model:current-page="pagination.page"
            v-model:page-size="pagination.limit"
            :page-sizes="[12, 24, 36, 48]"
            :total="pagination.total"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadBooks"
            @current-change="loadBooks"
          />
        </div>
      </div>
    </el-main>

    <HomeFooter />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Search } from '@element-plus/icons-vue'
import HomeHeader from '@/components/HomeHeader.vue'
import HomeFooter from '@/components/HomeFooter.vue'
import BookCard from '@/components/BookCard.vue'
import { getBookList } from '@/api/book'
import { getCategoryList } from '@/api/category'

const router = useRouter()
const route = useRoute()

const books = ref([])
const categories = ref([])
const currentCategory = ref('0')
const searchKeyword = ref('')
const sortBy = ref('created_at')

const pagination = reactive({
  page: 1,
  limit: 12,
  total: 0
})

const goToBookDetail = (bookId) => {
  router.push(`/books/${bookId}`)
}

const handleCategoryChange = () => {
  pagination.page = 1
  loadBooks()
}

const handleSearch = () => {
  pagination.page = 1
  loadBooks()
}

const loadBooks = async () => {
  try {
    const params = {
      page: pagination.page,
      limit: pagination.limit,
      sortBy: sortBy.value,
      sortOrder: sortBy.value === 'average_rating' ? 'DESC' : 'ASC'
    }

    if (currentCategory.value !== '0') {
      params.category_id = parseInt(currentCategory.value)
    }

    if (searchKeyword.value.trim()) {
      params.keyword = searchKeyword.value.trim()
    }

    const res = await getBookList(params)
    books.value = res.books
    pagination.total = res.pagination.total
  } catch (error) {
    console.error('加载图书列表失败:', error)
  }
}

onMounted(async () => {
  // 加载分类
  try {
    categories.value = await getCategoryList()
  } catch (error) {
    console.error('加载分类失败:', error)
  }

  // 从URL参数获取初始值
  if (route.query.category) {
    currentCategory.value = String(route.query.category)
  }
  if (route.query.keyword) {
    searchKeyword.value = route.query.keyword
  }

  loadBooks()
})
</script>

<style scoped>
.books-page {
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

.filter-card {
  margin-bottom: 20px;
}

.filter-label {
  display: inline-block;
  margin-right: 10px;
  color: #606266;
}

.sort-bar {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  gap: 10px;
}

.sort-label {
  color: #606266;
}

.total-count {
  margin-left: auto;
  color: #909399;
  font-size: 14px;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 30px;
}
</style>
